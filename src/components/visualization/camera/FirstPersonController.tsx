'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import {
  HUMAN_EYE_HEIGHT_M,
  getValidSpawnPoint,
  resolvePlayerCollision,
} from './RoomCollision';

export interface MobileNavigationInput {
  /** Joystick horizontal strafe (-1 left .. +1 right) */
  moveX: number;
  /** Joystick vertical forward/back (-1 back .. +1 forward) */
  moveY: number;
  /** Accumulated touch-drag yaw delta in pixels */
  lookDeltaX: number;
  /** Accumulated touch-drag pitch delta in pixels */
  lookDeltaY: number;
  /** Accumulated pinch FOV delta */
  fovDelta: number;
}

export interface FirstPersonControllerProps {
  roomTemplateId: string;
  enabled: boolean;
  fov: number;
  onFovChange?: (fov: number) => void;
  isPointerLocked: boolean;
  onPointerLockChange: (locked: boolean) => void;
  /** Increment to trigger a pointer lock request from an external button */
  lockRequestTrigger: number;
  /** Increment to exit pointer lock from an external button */
  unlockRequestTrigger: number;
  /** Increment to reset camera back to valid room spawn point */
  resetTrigger: number;
  /** Optional target world XZ position from tap-to-move */
  tapMoveTarget?: [number, number, number] | null;
  onTapMoveComplete?: () => void;
  /** Shared ref for mobile joystick / touch-drag / pinch */
  mobileInputRef: React.MutableRefObject<MobileNavigationInput>;
  /** Whether mobile gyroscope orientation is active */
  gyroEnabled: boolean;
  /** Optional callback for live HUD telemetry (position & heading) */
  onCameraUpdate?: (pos: [number, number, number], yawDeg: number, pitchDeg: number) => void;
}

const WALK_SPEED_MPS = 1.35;
const SLOW_WALK_SPEED_MPS = 0.65;
const MOUSE_SENSITIVITY = 0.0022;
const DRAG_SENSITIVITY = 0.0042;
const TOUCH_LOOK_SENSITIVITY = 0.0048;
const MAX_PITCH_RAD = THREE.MathUtils.degToRad(82);

export function FirstPersonController({
  roomTemplateId,
  enabled,
  fov,
  onFovChange,
  onPointerLockChange,
  lockRequestTrigger,
  unlockRequestTrigger,
  resetTrigger,
  tapMoveTarget,
  onTapMoveComplete,
  mobileInputRef,
  gyroEnabled,
  onCameraUpdate,
}: FirstPersonControllerProps) {
  const { camera, gl } = useThree();

  // Orientation state (YXZ Euler: yaw around world Y, pitch around local X)
  const targetYawRef = useRef(0);
  const targetPitchRef = useRef(THREE.MathUtils.degToRad(-4));
  const currentYawRef = useRef(0);
  const currentPitchRef = useRef(THREE.MathUtils.degToRad(-4));

  // Movement & velocity state
  const velocityRef = useRef(new THREE.Vector3());
  const keysRef = useRef<Set<string>>(new Set());
  const isDraggingRef = useRef(false);
  const lastDragPosRef = useRef<{ x: number; y: number } | null>(null);
  const isLockedRef = useRef(false);
  const initializedRoomRef = useRef<string | null>(null);

  // Gyroscope state
  const gyroQuatRef = useRef(new THREE.Quaternion());
  const gyroReadyRef = useRef(false);

  // Reusable vectors (zero GC in useFrame)
  const forwardVec = useRef(new THREE.Vector3());
  const rightVec = useRef(new THREE.Vector3());
  const desiredVel = useRef(new THREE.Vector3());
  const eulerRef = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));

  // Spawn camera inside room on mount or room template / reset change
  useEffect(() => {
    if (!enabled) return;
    const spawn = getValidSpawnPoint(roomTemplateId);
    camera.position.set(spawn[0], spawn[1], spawn[2]);
    camera.rotation.order = 'YXZ';

    // Face toward the back feature wall (-Z)
    targetYawRef.current = 0;
    targetPitchRef.current = THREE.MathUtils.degToRad(-4);
    currentYawRef.current = 0;
    currentPitchRef.current = THREE.MathUtils.degToRad(-4);
    velocityRef.current.set(0, 0, 0);
    initializedRoomRef.current = roomTemplateId;
  }, [roomTemplateId, resetTrigger, enabled, camera]);

  // Sync FOV changes
  useEffect(() => {
    if (!enabled) return;
    const persp = camera as THREE.PerspectiveCamera;
    const clamped = THREE.MathUtils.clamp(fov, 55, 90);
    if (Math.abs(persp.fov - clamped) > 0.05) {
      persp.fov = clamped;
      persp.updateProjectionMatrix();
    }
  }, [fov, enabled, camera]);

  // Handle external pointer lock request
  useEffect(() => {
    if (!enabled || lockRequestTrigger === 0) return;
    const dom = gl.domElement;
    if (document.pointerLockElement !== dom && typeof dom.requestPointerLock === 'function') {
      try {
        const res = dom.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {
            // Pointer lock may be blocked in embedded/sandboxed iframes; drag fallback remains active
          });
        }
      } catch {
        // Fallback click-and-drag remains active
      }
    }
  }, [lockRequestTrigger, enabled, gl]);

  // Handle external pointer unlock request
  useEffect(() => {
    if (unlockRequestTrigger === 0) return;
    if (document.pointerLockElement === gl.domElement && typeof document.exitPointerLock === 'function') {
      document.exitPointerLock();
    }
  }, [unlockRequestTrigger, gl]);

  // Pointer Lock + Click-and-Drag Fallback + Wheel FOV Zoom + Keyboard Listeners
  useEffect(() => {
    if (!enabled) return;
    const dom = gl.domElement;

    const handlePointerLockChange = () => {
      const locked = document.pointerLockElement === dom;
      isLockedRef.current = locked;
      onPointerLockChange(locked);
    };

    const handlePointerLockError = () => {
      isLockedRef.current = false;
      onPointerLockChange(false);
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (isLockedRef.current) {
        // Move mouse left (movementX < 0) -> look left (yaw increases)
        targetYawRef.current -= e.movementX * MOUSE_SENSITIVITY;
        // Move mouse up (movementY < 0) -> look up (pitch increases)
        targetPitchRef.current = THREE.MathUtils.clamp(
          targetPitchRef.current - e.movementY * MOUSE_SENSITIVITY,
          -MAX_PITCH_RAD,
          MAX_PITCH_RAD
        );
      } else if (isDraggingRef.current && lastDragPosRef.current) {
        const dx = e.clientX - lastDragPosRef.current.x;
        const dy = e.clientY - lastDragPosRef.current.y;
        lastDragPosRef.current = { x: e.clientX, y: e.clientY };

        targetYawRef.current -= dx * DRAG_SENSITIVITY;
        targetPitchRef.current = THREE.MathUtils.clamp(
          targetPitchRef.current - dy * DRAG_SENSITIVITY,
          -MAX_PITCH_RAD,
          MAX_PITCH_RAD
        );
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      isDraggingRef.current = true;
      lastDragPosRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
      lastDragPosRef.current = null;
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!onFovChange) return;
      const persp = camera as THREE.PerspectiveCamera;
      const nextFov = THREE.MathUtils.clamp(persp.fov + e.deltaY * 0.03, 55, 90);
      onFovChange(Math.round(nextFov));
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const code = e.code;
      keysRef.current.add(code);
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const handleBlur = () => {
      keysRef.current.clear();
      isDraggingRef.current = false;
      lastDragPosRef.current = null;
    };

    document.addEventListener('pointerlockchange', handlePointerLockChange);
    document.addEventListener('pointerlockerror', handlePointerLockError);
    dom.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    dom.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
      document.removeEventListener('pointerlockerror', handlePointerLockError);
      dom.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      dom.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      if (document.pointerLockElement === dom && typeof document.exitPointerLock === 'function') {
        document.exitPointerLock();
      }
    };
  }, [enabled, gl, camera, onFovChange, onPointerLockChange]);

  // DeviceOrientation listener for mobile gyroscope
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
      const screenAngle = THREE.MathUtils.degToRad(
        window.screen?.orientation?.angle ?? 0
      );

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

    // 1. Consume mobile touch-drag look & pinch FOV deltas
    const mobile = mobileInputRef.current;
    if (mobile.lookDeltaX !== 0 || mobile.lookDeltaY !== 0) {
      targetYawRef.current -= mobile.lookDeltaX * TOUCH_LOOK_SENSITIVITY;
      targetPitchRef.current = THREE.MathUtils.clamp(
        targetPitchRef.current - mobile.lookDeltaY * TOUCH_LOOK_SENSITIVITY,
        -MAX_PITCH_RAD,
        MAX_PITCH_RAD
      );
      mobile.lookDeltaX = 0;
      mobile.lookDeltaY = 0;
    }
    if (mobile.fovDelta !== 0 && onFovChange) {
      const persp = camera as THREE.PerspectiveCamera;
      const nextFov = THREE.MathUtils.clamp(persp.fov + mobile.fovDelta, 55, 90);
      onFovChange(Math.round(nextFov));
      mobile.fovDelta = 0;
    }

    // 2. Smoothly damp camera orientation
    if (gyroEnabled && gyroReadyRef.current) {
      camera.quaternion.slerp(gyroQuatRef.current, 1 - Math.exp(-14 * dt));
      eulerRef.current.setFromQuaternion(camera.quaternion, 'YXZ');
      currentYawRef.current = eulerRef.current.y;
      currentPitchRef.current = eulerRef.current.x;
    } else {
      const lookSmooth = 1 - Math.exp(-22 * dt);
      currentYawRef.current = THREE.MathUtils.lerp(
        currentYawRef.current,
        targetYawRef.current,
        lookSmooth
      );
      currentPitchRef.current = THREE.MathUtils.lerp(
        currentPitchRef.current,
        targetPitchRef.current,
        lookSmooth
      );
      camera.rotation.order = 'YXZ';
      camera.rotation.y = currentYawRef.current;
      camera.rotation.x = currentPitchRef.current;
      camera.rotation.z = 0;
    }

    // 3. Compute horizontal movement direction from camera yaw (never flies into ceiling)
    const keys = keysRef.current;
    let inputForward = 0;
    let inputRight = 0;

    if (keys.has('KeyW') || keys.has('ArrowUp')) inputForward += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) inputForward -= 1;
    if (keys.has('KeyD') || keys.has('KeyE') || keys.has('ArrowRight')) inputRight += 1;
    if (keys.has('KeyA') || keys.has('KeyQ') || keys.has('ArrowLeft')) inputRight -= 1;

    // Combine with mobile joystick
    inputForward += mobile.moveY;
    inputRight += mobile.moveX;

    // Clamp combined input magnitude to 1
    const inputLen = Math.hypot(inputForward, inputRight);
    if (inputLen > 1) {
      inputForward /= inputLen;
      inputRight /= inputLen;
    }

    const yaw = currentYawRef.current;
    forwardVec.current.set(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
    rightVec.current.set(Math.cos(yaw), 0, -Math.sin(yaw)).normalize();

    const isSlow = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const speed = isSlow ? SLOW_WALK_SPEED_MPS : WALK_SPEED_MPS;

    if (inputLen > 0.01) {
      desiredVel.current
        .set(0, 0, 0)
        .addScaledVector(forwardVec.current, inputForward * speed)
        .addScaledVector(rightVec.current, inputRight * speed);
    } else if (tapMoveTarget) {
      // Smoothly walk toward tap-to-move floor target
      const dx = tapMoveTarget[0] - camera.position.x;
      const dz = tapMoveTarget[2] - camera.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.12) {
        desiredVel.current.set(0, 0, 0);
        onTapMoveComplete?.();
      } else {
        desiredVel.current.set((dx / dist) * speed, 0, (dz / dist) * speed);
      }
    } else {
      desiredVel.current.set(0, 0, 0);
    }

    // Smooth acceleration & deceleration damping
    const accelSmooth = 1 - Math.exp(-10 * dt);
    velocityRef.current.lerp(desiredVel.current, accelSmooth);

    if (velocityRef.current.lengthSq() > 1e-6) {
      const nextX = camera.position.x + velocityRef.current.x * dt;
      const nextZ = camera.position.z + velocityRef.current.z * dt;
      const resolved = resolvePlayerCollision(
        [nextX, HUMAN_EYE_HEIGHT_M, nextZ],
        roomTemplateId
      );
      camera.position.set(resolved[0], resolved[1], resolved[2]);
    } else {
      camera.position.y = HUMAN_EYE_HEIGHT_M;
    }

    if (onCameraUpdate) {
      onCameraUpdate(
        [camera.position.x, camera.position.y, camera.position.z],
        THREE.MathUtils.radToDeg(currentYawRef.current),
        THREE.MathUtils.radToDeg(currentPitchRef.current)
      );
    }
  });

  return null;
}
