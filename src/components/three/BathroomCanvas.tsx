'use client';

import React from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { RoomScene } from './RoomScene';
import { SceneRig } from './SceneRig';
import { getAmbiancePresetById } from '@/data/ambiances';
import { CameraPreset, SceneConfig, SurfaceId, TileProduct } from '@/types/scene';

interface BathroomCanvasProps {
  scene: SceneConfig;
  selectedSurface: SurfaceId;
  onSelectSurface: (surfaceId: SurfaceId) => void;
  cameraPreset: CameraPreset;
  cameraTrigger: number;
  customTiles?: TileProduct[];
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
}

export function BathroomCanvas({
  scene,
  selectedSurface,
  onSelectSurface,
  cameraPreset,
  cameraTrigger,
  customTiles,
  onCanvasReady,
}: BathroomCanvasProps) {
  const bgHex = scene.lighting.ambianceId
    ? getAmbiancePresetById(scene.lighting.ambianceId).backgroundHex
    : '#16171a';

  return (
    <div className="relative h-full w-full" style={{ backgroundColor: bgHex }}>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [2.6, 2.25, 2.75], fov: 46, near: 0.1, far: 50 }}
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        onCreated={({ gl }) => {
          onCanvasReady?.(gl.domElement);
        }}
      >
        <color attach="background" args={[bgHex]} />
        <SceneRig
          cameraPreset={cameraPreset}
          cameraTrigger={cameraTrigger}
          lighting={scene.lighting}
        />
        <RoomScene
          scene={scene}
          selectedSurface={selectedSurface}
          onSelectSurface={onSelectSurface}
          customTiles={customTiles}
        />
      </Canvas>
    </div>
  );
}
