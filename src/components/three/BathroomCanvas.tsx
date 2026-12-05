'use client';

import React from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { RoomScene } from './RoomScene';
import { getAmbiancePresetById } from '@/data/ambiances';
import {
  CameraManager,
  CameraManagerProps,
} from '@/components/visualization/camera/CameraManager';
import { SceneConfig, SurfaceId, TileProduct, ViewMode } from '@/types/scene';

export interface BathroomCanvasProps
  extends Omit<CameraManagerProps, 'roomTemplateId' | 'lighting'> {
  scene: SceneConfig;
  viewMode: ViewMode;
  selectedSurface: SurfaceId | null;
  onSelectSurface: (surfaceId: SurfaceId) => void;
  selectedAssetInstanceId?: string | null;
  onSelectAsset?: (instanceId: string) => void;
  customTiles?: TileProduct[];
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
}

export function BathroomCanvas({
  scene,
  viewMode,
  selectedSurface,
  onSelectSurface,
  selectedAssetInstanceId,
  onSelectAsset,
  customTiles,
  onCanvasReady,
  ...cameraProps
}: BathroomCanvasProps) {
  const bgHex = scene.lighting.ambianceId
    ? getAmbiancePresetById(scene.lighting.ambianceId).backgroundHex
    : '#16171a';

  return (
    <div
      className="relative h-full w-full select-none"
      style={{ backgroundColor: bgHex, touchAction: 'none' }}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0.25, 1.65, 0.35], fov: 70, near: 0.08, far: 50 }}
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
        <CameraManager
          viewMode={viewMode}
          roomTemplateId={scene.roomTemplateId}
          lighting={scene.lighting}
          {...cameraProps}
        />
        <RoomScene
          scene={scene}
          selectedSurface={viewMode === 'explore' ? selectedSurface : null}
          onSelectSurface={viewMode === 'explore' ? onSelectSurface : undefined}
          selectedAssetInstanceId={viewMode === 'explore' ? selectedAssetInstanceId : null}
          onSelectAsset={viewMode === 'explore' ? onSelectAsset : undefined}
          customTiles={customTiles}
        />
      </Canvas>
    </div>
  );
}
