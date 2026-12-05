'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { RoomScene } from './RoomScene';
import { RoomLighting } from './SceneRig';
import { renderCubemapToEquirectangular } from '@/lib/three/panoramaGenerator';
import { SceneConfig, TileProduct } from '@/types/scene';

interface RoomPanoramaCaptureProps {
  scene: SceneConfig;
  width: number;
  height: number;
  cameraPosition: [number, number, number];
  customTiles?: TileProduct[];
  onProgress?: (progress: number) => void;
  onComplete: (dataUrl: string) => void;
  onError: (error: string) => void;
}

function CaptureRig({
  width,
  height,
  cameraPosition,
  onProgress,
  onComplete,
  onError,
}: Omit<RoomPanoramaCaptureProps, 'scene'>) {
  const { gl, scene: threeScene } = useThree();
  const frameCountRef = useRef(0);
  const doneRef = useRef(false);

  useEffect(() => {
    onProgress?.(25);
  }, [onProgress]);

  useFrame(() => {
    if (doneRef.current) return;
    frameCountRef.current += 1;

    // Wait 3 frames so Environment lightformers and procedural PBR textures are uploaded to GPU
    if (frameCountRef.current === 2) {
      onProgress?.(60);
    }
    if (frameCountRef.current < 4) return;

    doneRef.current = true;
    onProgress?.(85);

    try {
      const dataUrl = renderCubemapToEquirectangular(gl, threeScene, {
        width,
        height,
        cameraPosition,
      });
      onProgress?.(100);
      onComplete(dataUrl);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Panorama rendering failed');
    }
  });

  return null;
}

export function RoomPanoramaCapture({
  scene,
  width,
  height,
  cameraPosition,
  customTiles,
  onProgress,
  onComplete,
  onError,
}: RoomPanoramaCaptureProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed -left-[9999px] -top-[9999px] h-[4px] w-[4px] opacity-0"
    >
      <Canvas
        shadows
        dpr={1}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
      >
        <color attach="background" args={['#16171a']} />
        <RoomLighting lighting={scene.lighting} />
        <RoomScene scene={scene} selectedSurface={null} customTiles={customTiles} />
        <CaptureRig
          width={width}
          height={height}
          cameraPosition={cameraPosition}
          onProgress={onProgress}
          onComplete={onComplete}
          onError={onError}
        />
      </Canvas>
    </div>
  );
}
