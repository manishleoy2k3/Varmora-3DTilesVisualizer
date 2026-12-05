'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { getAmbiancePresetById } from '@/data/ambiances';
import { RoomLighting } from '@/components/three/SceneRig';
import { TileProduct } from '@/types/scene';
import { buildCustomWalkthroughShots } from '../roomGeometry';
import { CustomDesignConfig, CustomViewMode } from '../types';
import { Custom3DScene } from './Custom3DScene';

function CustomFirstPersonRig({
  widthM,
  depthM,
  heightM,
}: {
  widthM: number;
  depthM: number;
  heightM: number;
}) {
  const { camera, gl } = useThree();
  const keysRef = useRef<Record<string, boolean>>({});
  const yawRef = useRef(0);
  const pitchRef = useRef(-0.08);
  const draggingRef = useRef(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const eyeY = Math.min(1.65, heightM - 0.35);
    camera.position.set(0, eyeY, Math.max(0.2, depthM * 0.28));
    camera.rotation.order = 'YXZ';
    yawRef.current = 0;
    pitchRef.current = -0.06;
  }, [camera, depthM, heightM]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    const dom = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      draggingRef.current = true;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const dx = e.clientX - lastMouseRef.current.x;
      const dy = e.clientY - lastMouseRef.current.y;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
      yawRef.current -= dx * 0.004;
      pitchRef.current = THREE.MathUtils.clamp(pitchRef.current - dy * 0.004, -1.2, 1.2);
    };
    const onPointerUp = () => {
      draggingRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [gl]);

  useFrame((_, delta) => {
    camera.rotation.y = yawRef.current;
    camera.rotation.x = pitchRef.current;

    const speed = 2.2 * Math.min(delta, 0.05);
    const forward = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, yawRef.current, 0));
    const right = new THREE.Vector3(1, 0, 0).applyEuler(new THREE.Euler(0, yawRef.current, 0));

    const k = keysRef.current;
    if (k.KeyW || k.ArrowUp) camera.position.addScaledVector(forward, speed);
    if (k.KeyS || k.ArrowDown) camera.position.addScaledVector(forward, -speed);
    if (k.KeyD || k.ArrowRight) camera.position.addScaledVector(right, speed);
    if (k.KeyA || k.ArrowLeft) camera.position.addScaledVector(right, -speed);

    const halfW = Math.max(0.4, widthM / 2 - 0.3);
    const halfD = Math.max(0.4, depthM / 2 - 0.3);
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -halfW, halfW);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -halfD, halfD);
  });

  return null;
}

function CustomWalkthroughRig({
  design,
  playing,
  durationSec,
}: {
  design: CustomDesignConfig;
  playing: boolean;
  durationSec: number;
}) {
  const { camera } = useThree();
  const shots = useMemo(() => buildCustomWalkthroughShots(design), [design]);
  const elapsedRef = useRef(0);
  const lookVec = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    elapsedRef.current = 0;
  }, [playing, durationSec, design.id]);

  useFrame((_, delta) => {
    if (shots.length < 2) return;
    if (playing) {
      elapsedRef.current = (elapsedRef.current + Math.min(delta, 0.05)) % durationSec;
    }
    const tNorm = elapsedRef.current / Math.max(1, durationSec);
    const totalSegs = shots.length - 1;
    const scaled = tNorm * totalSegs;
    const idx = Math.min(totalSegs - 1, Math.floor(scaled));
    const alpha = scaled - idx;
    const s0 = shots[idx];
    const s1 = shots[idx + 1];

    camera.position.set(
      THREE.MathUtils.lerp(s0.position[0], s1.position[0], alpha),
      THREE.MathUtils.lerp(s0.position[1], s1.position[1], alpha),
      THREE.MathUtils.lerp(s0.position[2], s1.position[2], alpha)
    );
    lookVec.set(
      THREE.MathUtils.lerp(s0.lookAt[0], s1.lookAt[0], alpha),
      THREE.MathUtils.lerp(s0.lookAt[1], s1.lookAt[1], alpha),
      THREE.MathUtils.lerp(s0.lookAt[2], s1.lookAt[2], alpha)
    );
    camera.lookAt(lookVec);
  });

  return null;
}

interface Custom3DCanvasProps {
  design: CustomDesignConfig;
  viewMode: CustomViewMode;
  walkthroughPlaying: boolean;
  walkthroughDurationSec: number;
  selectedSurfaceKey: string | null;
  onSelectSurface: (surfaceKey: string) => void;
  selectedFurnitureId: string | null;
  onSelectFurniture: (instanceId: string) => void;
  customTiles?: TileProduct[];
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
}

export function Custom3DCanvas({
  design,
  viewMode,
  walkthroughPlaying,
  walkthroughDurationSec,
  selectedSurfaceKey,
  onSelectSurface,
  selectedFurnitureId,
  onSelectFurniture,
  customTiles,
  onCanvasReady,
}: Custom3DCanvasProps) {
  const bgHex = design.lighting.ambianceId
    ? getAmbiancePresetById(design.lighting.ambianceId).backgroundHex
    : '#16171a';

  return (
    <div
      className="relative h-full w-full select-none"
      style={{ backgroundColor: bgHex, touchAction: 'none' }}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{
          position: [design.widthM * 0.42, Math.min(1.85, design.heightM - 0.35), design.depthM * 0.42],
          fov: 68,
          near: 0.08,
          far: 60,
        }}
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
        <RoomLighting lighting={design.lighting} />

        {viewMode === 'orbit' && (
          <OrbitControls
            makeDefault
            target={[0, 1.05, 0]}
            enableDamping
            dampingFactor={0.08}
            minDistance={0.5}
            maxDistance={Math.max(design.widthM, design.depthM) * 2.4}
            maxPolarAngle={Math.PI * 0.49}
          />
        )}

        {viewMode === 'first_person' && (
          <CustomFirstPersonRig
            widthM={design.widthM}
            depthM={design.depthM}
            heightM={design.heightM}
          />
        )}

        {viewMode === 'walkthrough' && (
          <CustomWalkthroughRig
            design={design}
            playing={walkthroughPlaying}
            durationSec={walkthroughDurationSec}
          />
        )}

        <Custom3DScene
          design={design}
          selectedSurfaceKey={viewMode === 'orbit' ? selectedSurfaceKey : null}
          onSelectSurface={viewMode === 'orbit' ? onSelectSurface : undefined}
          selectedFurnitureId={selectedFurnitureId}
          onSelectFurniture={onSelectFurniture}
          customTiles={customTiles}
        />
      </Canvas>

      {/* Camera mode hint */}
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-white/10 bg-black/70 px-3 py-1.5 text-[11px] text-zinc-300 backdrop-blur-md">
        {viewMode === 'orbit' && '360° Orbit: Drag to rotate • Scroll to zoom • Click floor or any wall to tile'}
        {viewMode === 'first_person' && 'First-Person: Drag to look around • WASD / Arrow keys to walk'}
        {viewMode === 'walkthrough' && 'Cinematic Walkthrough: Smooth multi-angle architectural camera'}
      </div>
    </div>
  );
}
