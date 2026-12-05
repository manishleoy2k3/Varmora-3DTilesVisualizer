'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { RoomViewpoint, getRoomViewpoints } from './RoomCollision';

export interface Immersive360CameraControllerProps {
  roomTemplateId: string;
  enabled: boolean;
  activeViewpointId: string;
  fov: number;
  onFovChange: (fov: number) => void;
  resetTrigger: number;
  gyroEnabled: boolean;
}

const MAX_PITCH_RAD = THREE.MathUtils.degToRad(85);
const MIN_FOV = 35;
const MAX_FOV = 100;

export function Immersive360CameraController({
  roomTemplateId,
  enabled,
  activeViewpointId,
  fov,
  onFovChange,
  resetTrigger,
  gyroEnabled,
}: Immersive360CameraControllerProps) {
  const { camera, gl } = useThree();

  const yawRef = useRef(0);
  const pitchRef = useRef(0);
  const targetYawRef = useRef(0);
  const targetPitchRef = useRef(0);
  const velYawRef = useRef(0);
  const velPitchRef = useRef(0);

  const isDraggingRef = useRef(false);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const prevPinchDistRef = useRef<number | null>(null);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);

  // Smooth viewpoint position transition
  const desiredPosRef = useRef(new THREE.Vector3(0.15, 1.65, 0.35));
  const transitioningPosRef = useRef(false);
  const gyroQuatRef = useRef(new THREE.Quaternion());
  const gyroReadyRef = useRef(false);

  const applyViewpointOrientation = (vp: RoomViewpoint, snapPosition: boolean) => {
    desiredPosRef.current.set(...vp.position);
    if (snapPosition) {
      camera.position.set(...vp.position);
      transitioningPosRef.current = false;
    } else {
      transitioningPosRef.current = true;
    }

    const dir = new THREE.Vector3(...vp.lookAt).sub(new THREE.Vector3(...vp.position)).normalize();
    const yaw = Math.atan2(-dir.x, -dir.z);
    const pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -1, 1));
    targetYawRef.current = yaw;
    targetPitchRef.current = THREE.MathUtils.clamp(pitch, -MAX_PITCH_RAD, MAX_PITCH_RAD);
    if (snapPosition) {
      yawRef.current = yaw;
      pitchRef.current = targetPitchRef.current;
    }
    velYawRef.current = 0;
    velPitchRef.current = 0;
  };

  // Initialize or transition when viewpoint / room / reset changes
  const prevRoomRef = useRef<string | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const viewpoints = getRoomViewpoints(roomTemplateId);
    const vp = viewpoints.find((v) => v.id === activeViewpointId) ?? viewpoints[0];
    const snap = prevRoomRef.current !== roomTemplateId;
    prevRoomRef.current = roomTemplateId;
    camera.rotation.order = 'YXZ';
    applyViewpointOrientation(vp, snap);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomTemplateId, activeViewpointId, resetTrigger, enabled]);

  // Sync FOV
  useEffect(() => {
    if (!enabled) return;
    const persp = camera as THREE.PerspectiveCamera;
    const clamped = THREE.MathUtils.clamp(fov, MIN_FOV, MAX_FOV);
    if (Math.abs(persp.fov - clamped) > 0.05) {
      persp.fov = clamped;
      persp.updateProjectionMatrix();
    }
  }, [fov, enabled, camera]);

  // Pointer drag, pinch zoom, wheel zoom
  useEffect(() => {
    if (!enabled) return;
    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try {
        dom.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      if (pointersRef.current.size === 1) {
        isDraggingRef.current = true;
        lastPointerRef.current = { x: e.clientX, y: e.clientY };
        velYawRef.current = 0;
        velPitchRef.current = 0;
        prevPinchDistRef.current = null;
      } else if (pointersRef.current.size === 2) {
        const pts = Array.from(pointersRef.current.values());
        prevPinchDistRef.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        isDraggingRef.current = false;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pointersRef.current.has(e.pointerId)) return;
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointersRef.current.size === 2) {
        const pts = Array.from(pointersRef.current.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (prevPinchDistRef.current !== null) {
          const delta = prevPinchDistRef.current - dist;
          const persp = camera as THREE.PerspectiveCamera;
          onFovChange(Math.round(THREE.MathUtils.clamp(persp.fov + delta * 0.12, MIN_FOV, MAX_FOV)));
        }
        prevPinchDistRef.current = dist;
        return;
      }

      if (pointersRef.current.size === 1 && lastPointerRef.current) {
        const dx = e.clientX - lastPointerRef.current.x;
        const dy = e.clientY - lastPointerRef.current.y;
        lastPointerRef.current = { x: e.clientX, y: e.clientY };

        const persp = camera as THREE.PerspectiveCamera;
        const sens = (persp.fov / 75) * 0.0042;
        const dYaw = dx * sens;
        const dPitch = dy * sens;

        targetYawRef.current += dYaw;
        targetPitchRef.current = THREE.MathUtils.clamp(
          targetPitchRef.current + dPitch,
          -MAX_PITCH_RAD,
          MAX_PITCH_RAD
        );
        velYawRef.current = dYaw * 0.65;
        velPitchRef.current = dPitch * 0.65;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      pointersRef.current.delete(e.pointerId);
      if (pointersRef.current.size < 2) prevPinchDistRef.current = null;
      if (pointersRef.current.size === 1) {
        const rem = Array.from(pointersRef.current.values())[0];
        lastPointerRef.current = { x: rem.x, y: rem.y };
        isDraggingRef.current = true;
      } else {
        isDraggingRef.current = false;
        lastPointerRef.current = null;
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const persp = camera as THREE.PerspectiveCamera;
      onFovChange(Math.round(THREE.MathUtils.clamp(persp.fov + e.deltaY * 0.04, MIN_FOV, MAX_FOV)));
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
    };
  }, [enabled, gl, camera, onFovChange]);

  // DeviceOrientation for mobile gyroscope
  useEffect(() => {
    if (!enabled || !gyroEnabled) {
      gyroReadyRef.current = false;
      return;
    }
    const zee = new THREE.Vector3(0, 0, 1);
    const euler = new THREE.Euler();
    const q0 = new THREE.Quaternion();
    const q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5));

    const onOrientation = (event: DeviceOrientationEvent) => {
      if (event.alpha === null || event.beta === null || event.gamma === null) return;
      const alpha = THREE.MathUtils.degToRad(event.alpha);
      const beta = THREE.MathUtils.degToRad(event.beta);
      const gamma = THREE.MathUtils.degToRad(event.gamma);
      const screenAngle = THREE.MathUtils.degToRad(window.screen?.orientation?.angle ?? 0);

      euler.set(beta, alpha, -gamma, 'YXZ');
      gyroQuatRef.current.setFromEuler(euler);
      gyroQuatRef.current.multiply(q1);
      gyroQuatRef.current.multiply(q0.setFromAxisAngle(zee, -screenAngle));
      gyroReadyRef.current = true;
    };

    window.addEventListener('deviceorientation', onOrientation);
    return () => {
      window.removeEventListener('deviceorientation', onOrientation);
      gyroReadyRef.current = false;
    };
  }, [enabled, gyroEnabled]);

  useFrame((_, rawDelta) => {
    if (!enabled) return;
    const dt = Math.min(rawDelta, 0.1);

    // Smoothly animate camera position between viewpoints
    if (transitioningPosRef.current) {
      camera.position.lerp(desiredPosRef.current, 1 - Math.exp(-6 * dt));
      if (camera.position.distanceTo(desiredPosRef.current) < 0.01) {
        camera.position.copy(desiredPosRef.current);
        transitioningPosRef.current = false;
      }
    }

    if (gyroEnabled && gyroReadyRef.current) {
      camera.quaternion.slerp(gyroQuatRef.current, 1 - Math.exp(-14 * dt));
      return;
    }

    // Apply inertia when not dragging
    if (!isDraggingRef.current) {
      if (Math.abs(velYawRef.current) > 1e-4 || Math.abs(velPitchRef.current) > 1e-4) {
        targetYawRef.current += velYawRef.current;
        targetPitchRef.current = THREE.MathUtils.clamp(
          targetPitchRef.current + velPitchRef.current,
          -MAX_PITCH_RAD,
          MAX_PITCH_RAD
        );
        const damp = Math.exp(-7 * dt);
        velYawRef.current *= damp;
        velPitchRef.current *= damp;
      }
    }

    const smooth = 1 - Math.exp(-18 * dt);
    yawRef.current = THREE.MathUtils.lerp(yawRef.current, targetYawRef.current, smooth);
    pitchRef.current = THREE.MathUtils.lerp(pitchRef.current, targetPitchRef.current, smooth);

    camera.rotation.order = 'YXZ';
    camera.rotation.y = yawRef.current;
    camera.rotation.x = pitchRef.current;
    camera.rotation.z = 0;
  });

  return null;
}
