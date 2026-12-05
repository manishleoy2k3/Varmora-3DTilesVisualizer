'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { getAmbiancePresetById } from '@/data/ambiances';
import { CameraPreset, LightingConfig } from '@/types/scene';

interface SceneRigProps {
  cameraPreset: CameraPreset;
  cameraTrigger: number;
  lighting: LightingConfig;
}

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { pos: [2.6, 2.25, 2.75], target: [-0.15, 0.95, -0.35] },
  front: { pos: [0.0, 1.45, 2.55], target: [0.0, 1.25, -1.2] },
  top: { pos: [0.0, 5.2, 0.05], target: [0.0, 0.0, 0.0] },
  closeup_floor: { pos: [0.95, 0.72, 1.35], target: [-0.2, 0.02, -0.15] },
  closeup_wall: { pos: [-0.35, 1.45, 0.65], target: [-0.75, 1.45, -1.45] },
};

const LIGHTING_PROFILES = {
  daylight: {
    ambientColor: '#f8fafc',
    ambientIntensity: 0.55,
    keyColor: '#fffbf2',
    keyIntensity: 1.65,
    fillColor: '#dbeafe',
    fillIntensity: 0.65,
    mirrorColor: '#ffe4b5',
    mirrorIntensity: 0.45,
  },
  warm: {
    ambientColor: '#fef3c7',
    ambientIntensity: 0.45,
    keyColor: '#ffedd5',
    keyIntensity: 1.45,
    fillColor: '#fde68a',
    fillIntensity: 0.55,
    mirrorColor: '#fbbf24',
    mirrorIntensity: 0.9,
  },
  cool: {
    ambientColor: '#eff6ff',
    ambientIntensity: 0.55,
    keyColor: '#f0f9ff',
    keyIntensity: 1.55,
    fillColor: '#bfdbfe',
    fillIntensity: 0.75,
    mirrorColor: '#e0f2fe',
    mirrorIntensity: 0.4,
  },
  evening: {
    ambientColor: '#1e293b',
    ambientIntensity: 0.35,
    keyColor: '#fed7aa',
    keyIntensity: 0.85,
    fillColor: '#475569',
    fillIntensity: 0.35,
    mirrorColor: '#f59e0b',
    mirrorIntensity: 1.4,
  },
};

export function RoomLighting({ lighting }: { lighting: LightingConfig }) {
  const ambiance = lighting.ambianceId ? getAmbiancePresetById(lighting.ambianceId) : null;
  const profile = LIGHTING_PROFILES[ambiance ? ambiance.lightingPreset : lighting.preset];
  const mult = lighting.intensity;
  const envMult = lighting.envIntensity ?? 1.0;
  const warmth = lighting.warmth ?? 0.5;
  const baseKey = new THREE.Color(ambiance ? ambiance.colorTempHex : profile.keyColor);
  if (warmth !== 0.5) {
    const warmTint = new THREE.Color(warmth > 0.5 ? '#ffcf91' : '#dbeafe');
    baseKey.lerp(warmTint, Math.abs(warmth - 0.5) * 0.7);
  }
  const keyColor = `#${baseKey.getHexString()}`;
  const ambientColor = ambiance ? ambiance.ambientHex : profile.ambientColor;
  const sunPosition: [number, number, number] = ambiance ? ambiance.sunPosition : [-2.2, 3.4, 1.8];

  return (
    <>
      {/* Procedural Studio Environment Reflections (zero external HDR fetch) */}
      <Environment resolution={256}>
        <group rotation={[-Math.PI / 3, 0, 0]}>
          <Lightformer
            form="rect"
            intensity={2.2 * mult * envMult}
            color={keyColor}
            scale={[6, 4, 1]}
            position={[0, 4, -2]}
          />
          <Lightformer
            form="rect"
            intensity={1.4 * mult * envMult}
            color={profile.fillColor}
            scale={[4, 3, 1]}
            position={[-4, 1.5, 1]}
            rotation={[0, Math.PI / 2, 0]}
          />
          <Lightformer
            form="ring"
            intensity={1.1 * mult * envMult}
            color={profile.mirrorColor}
            scale={[2, 2, 1]}
            position={[0.5, 1.6, -2]}
          />
        </group>
      </Environment>

      <ambientLight color={ambientColor} intensity={profile.ambientIntensity * mult} />

      {/* Main Window / Overhead Key Light */}
      <directionalLight
        position={sunPosition}
        color={keyColor}
        intensity={profile.keyIntensity * mult}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={10}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={3}
        shadow-camera-bottom={-3}
        shadow-bias={-0.0005}
      />

      {/* Soft Architectural Fill */}
      <pointLight
        position={[1.5, 2.4, 1.2]}
        color={profile.fillColor}
        intensity={profile.fillIntensity * mult}
        distance={8}
      />

      {/* Vanity Mirror Warm Accent */}
      <pointLight
        position={[0.45, 1.65, -1.1]}
        color={profile.mirrorColor}
        intensity={profile.mirrorIntensity * mult}
        distance={3.5}
      />
    </>
  );
}

export function SceneRig({
  cameraPreset,
  cameraTrigger,
  lighting,
}: SceneRigProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();

  const animatingRef = useRef(false);
  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.pos));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.target));

  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraPreset];
    desiredPos.current.set(...preset.pos);
    desiredTarget.current.set(...preset.target);
    animatingRef.current = true;
  }, [cameraPreset, cameraTrigger]);

  useFrame((_, delta) => {
    if (!animatingRef.current || !controlsRef.current) return;
    const t = Math.min(1, delta * 5.5);
    camera.position.lerp(desiredPos.current, t);
    controlsRef.current.target.lerp(desiredTarget.current, t);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.015 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.015
    ) {
      animatingRef.current = false;
    }
  });

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.07}
        minDistance={0.8}
        maxDistance={7.5}
        maxPolarAngle={Math.PI / 2 - 0.03}
        onStart={() => {
          animatingRef.current = false;
        }}
      />

      <RoomLighting lighting={lighting} />
    </>
  );
}
