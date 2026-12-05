'use client';

import React from 'react';
import { RoomLighting } from '@/components/three/SceneRig';
import { LightingConfig, ViewMode } from '@/types/scene';
import {
  FirstPersonController,
  MobileNavigationInput,
} from './FirstPersonController';
import { Immersive360CameraController } from './Immersive360CameraController';
import { WalkthroughController } from './WalkthroughController';
import { WalkthroughKeyframe } from '../walkthrough/WalkthroughSequence';

export interface CameraManagerProps {
  viewMode: ViewMode;
  roomTemplateId: string;
  lighting: LightingConfig;

  // Mode 1: First-Person Explore
  exploreFov: number;
  onExploreFovChange: (fov: number) => void;
  isPointerLocked: boolean;
  onPointerLockChange: (locked: boolean) => void;
  lockRequestTrigger: number;
  unlockRequestTrigger: number;
  exploreResetTrigger: number;
  tapMoveTarget: [number, number, number] | null;
  onTapMoveComplete: () => void;
  mobileInputRef: React.MutableRefObject<MobileNavigationInput>;
  gyroEnabled: boolean;
  onCameraUpdate?: (pos: [number, number, number], yawDeg: number, pitchDeg: number) => void;

  // Mode 2: Immersive 360° Live Camera
  activeViewpointId: string;
  fov360: number;
  onFov360Change: (fov: number) => void;
  reset360Trigger: number;

  // Mode 3: Cinematic Walkthrough
  walkthroughPlaying: boolean;
  walkthroughDuration: number;
  walkthroughRestartTrigger: number;
  showWalkthroughPath: boolean;
  onWalkthroughProgress?: (progress: number, shot: WalkthroughKeyframe) => void;
  onWalkthroughComplete?: () => void;
}

export function CameraManager({
  viewMode,
  roomTemplateId,
  lighting,
  exploreFov,
  onExploreFovChange,
  isPointerLocked,
  onPointerLockChange,
  lockRequestTrigger,
  unlockRequestTrigger,
  exploreResetTrigger,
  tapMoveTarget,
  onTapMoveComplete,
  mobileInputRef,
  gyroEnabled,
  onCameraUpdate,
  activeViewpointId,
  fov360,
  onFov360Change,
  reset360Trigger,
  walkthroughPlaying,
  walkthroughDuration,
  walkthroughRestartTrigger,
  showWalkthroughPath,
  onWalkthroughProgress,
  onWalkthroughComplete,
}: CameraManagerProps) {
  return (
    <>
      <RoomLighting lighting={lighting} />

      {viewMode === 'explore' && (
        <FirstPersonController
          roomTemplateId={roomTemplateId}
          enabled
          fov={exploreFov}
          onFovChange={onExploreFovChange}
          isPointerLocked={isPointerLocked}
          onPointerLockChange={onPointerLockChange}
          lockRequestTrigger={lockRequestTrigger}
          unlockRequestTrigger={unlockRequestTrigger}
          resetTrigger={exploreResetTrigger}
          tapMoveTarget={tapMoveTarget}
          onTapMoveComplete={onTapMoveComplete}
          mobileInputRef={mobileInputRef}
          gyroEnabled={gyroEnabled}
          onCameraUpdate={onCameraUpdate}
        />
      )}

      {viewMode === '360' && (
        <Immersive360CameraController
          roomTemplateId={roomTemplateId}
          enabled
          activeViewpointId={activeViewpointId}
          fov={fov360}
          onFovChange={onFov360Change}
          resetTrigger={reset360Trigger}
          gyroEnabled={gyroEnabled}
        />
      )}

      {viewMode === 'walkthrough' && (
        <WalkthroughController
          roomTemplateId={roomTemplateId}
          enabled
          isPlaying={walkthroughPlaying}
          durationSeconds={walkthroughDuration}
          restartTrigger={walkthroughRestartTrigger}
          showPathPreview={showWalkthroughPath}
          onProgressUpdate={onWalkthroughProgress}
          onComplete={onWalkthroughComplete}
        />
      )}
    </>
  );
}
