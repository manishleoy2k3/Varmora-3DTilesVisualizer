'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { buildWalkthroughSequence, WalkthroughKeyframe } from '../walkthrough/WalkthroughSequence';
import { resolvePlayerCollision } from './RoomCollision';

export interface WalkthroughControllerProps {
  roomTemplateId: string;
  enabled: boolean;
  isPlaying: boolean;
  durationSeconds: number;
  restartTrigger: number;
  showPathPreview: boolean;
  onProgressUpdate?: (progress: number, shot: WalkthroughKeyframe) => void;
  onComplete?: () => void;
}

export function WalkthroughController({
  roomTemplateId,
  enabled,
  isPlaying,
  durationSeconds,
  restartTrigger,
  showPathPreview,
  onProgressUpdate,
  onComplete,
}: WalkthroughControllerProps) {
  const { camera } = useThree();
  const progressRef = useRef(0);
  const lastReportedShotRef = useRef(-1);
  const completedRef = useRef(false);

  const keyframes = useMemo(
    () => buildWalkthroughSequence(roomTemplateId),
    [roomTemplateId]
  );

  const { posCurve, lookCurve, pathPoints } = useMemo(() => {
    const posPts = keyframes.map((k) => new THREE.Vector3(...k.position));
    const lookPts = keyframes.map((k) => new THREE.Vector3(...k.lookAt));
    const pCurve = new THREE.CatmullRomCurve3(posPts, false, 'catmullrom', 0.5);
    const lCurve = new THREE.CatmullRomCurve3(lookPts, false, 'catmullrom', 0.5);
    const sampled = pCurve.getPoints(96).map((p) => [p.x, p.y - 0.35, p.z] as [number, number, number]);
    return { posCurve: pCurve, lookCurve: lCurve, pathPoints: sampled };
  }, [keyframes]);

  const tempPos = useRef(new THREE.Vector3());
  const tempLook = useRef(new THREE.Vector3());
  const smoothLook = useRef(new THREE.Vector3());

  // Reset to start of walkthrough when enabled, room changes, or restartTrigger increments
  useEffect(() => {
    if (!enabled) return;
    progressRef.current = 0;
    completedRef.current = false;
    lastReportedShotRef.current = -1;

    const first = keyframes[0];
    camera.position.set(...first.position);
    smoothLook.current.set(...first.lookAt);
    camera.lookAt(smoothLook.current);

    const persp = camera as THREE.PerspectiveCamera;
    persp.fov = first.fov ?? 68;
    persp.updateProjectionMatrix();

    onProgressUpdate?.(0, first);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, roomTemplateId, restartTrigger, keyframes]);

  useFrame((_, rawDelta) => {
    if (!enabled) return;
    const dt = Math.min(rawDelta, 0.1);

    if (isPlaying && !completedRef.current) {
      progressRef.current = Math.min(1, progressRef.current + dt / Math.max(5, durationSeconds));
      if (progressRef.current >= 1) {
        completedRef.current = true;
        onComplete?.();
      }
    }

    // Smooth cubic ease-in-out at start and end of full walkthrough
    const u = progressRef.current;
    const eased = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    const t = THREE.MathUtils.clamp(eased, 0, 1);

    posCurve.getPointAt(t, tempPos.current);
    lookCurve.getPointAt(t, tempLook.current);

    // Ensure spline curve never clips into walls/furniture
    const safePos = resolvePlayerCollision(
      [tempPos.current.x, tempPos.current.y, tempPos.current.z],
      roomTemplateId,
      0.24
    );

    const posLerp = 1 - Math.exp(-10 * dt);
    camera.position.lerp(tempPos.current.set(safePos[0], safePos[1], safePos[2]), posLerp);
    smoothLook.current.lerp(tempLook.current, 1 - Math.exp(-8 * dt));
    camera.lookAt(smoothLook.current);

    // Interpolate FOV smoothly across shots
    const shotIdx = Math.min(
      keyframes.length - 1,
      Math.floor(t * keyframes.length)
    );
    const activeShot = keyframes[shotIdx];
    const persp = camera as THREE.PerspectiveCamera;
    const targetFov = activeShot.fov ?? 68;
    if (Math.abs(persp.fov - targetFov) > 0.1) {
      persp.fov = THREE.MathUtils.lerp(persp.fov, targetFov, 1 - Math.exp(-4 * dt));
      persp.updateProjectionMatrix();
    }

    if (isPlaying || lastReportedShotRef.current !== shotIdx) {
      lastReportedShotRef.current = shotIdx;
      onProgressUpdate?.(u, activeShot);
    }
  });

  if (!enabled || !showPathPreview) return null;

  return (
    <group>
      <Line points={pathPoints} color="#f59e0b" lineWidth={2} dashed dashSize={0.18} gapSize={0.1} />
      {keyframes.map((kf) => (
        <mesh key={kf.shotNumber} position={[kf.position[0], kf.position[1] - 0.35, kf.position[2]]}>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshBasicMaterial color="#fbbf24" />
        </mesh>
      ))}
    </group>
  );
}
