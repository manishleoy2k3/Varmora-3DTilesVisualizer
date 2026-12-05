'use client';

import React from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { BathroomRoom } from './BathroomRoom';
import { SceneRig } from './SceneRig';
import { CameraPreset, SceneConfig, SurfaceId } from '@/types/scene';

interface BathroomCanvasProps {
  scene: SceneConfig;
  selectedSurface: SurfaceId;
  onSelectSurface: (surfaceId: SurfaceId) => void;
  cameraPreset: CameraPreset;
  cameraTrigger: number;
}

export function BathroomCanvas({
  scene,
  selectedSurface,
  onSelectSurface,
  cameraPreset,
  cameraTrigger,
}: BathroomCanvasProps) {
  return (
    <div className="relative h-full w-full bg-[#16171a]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [2.6, 2.25, 2.75], fov: 46, near: 0.1, far: 50 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
      >
        <color attach="background" args={['#16171a']} />
        <SceneRig
          cameraPreset={cameraPreset}
          cameraTrigger={cameraTrigger}
          lighting={scene.lighting}
        />
        <BathroomRoom
          scene={scene}
          selectedSurface={selectedSurface}
          onSelectSurface={onSelectSurface}
        />
      </Canvas>
    </div>
  );
}
