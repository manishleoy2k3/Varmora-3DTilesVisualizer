'use client';

import React from 'react';
import * as THREE from 'three';
import { TiledSurface } from './TiledSurface';
import { SceneConfig, SurfaceId, TileProduct } from '@/types/scene';

interface BathroomRoomProps {
  scene: SceneConfig;
  selectedSurface: SurfaceId | null;
  onSelectSurface?: (surfaceId: SurfaceId) => void;
  customTiles?: TileProduct[];
}

export function BathroomRoom({
  scene,
  selectedSurface,
  onSelectSurface,
  customTiles,
}: BathroomRoomProps) {
  const W = 3.6;
  const D = 3.0;
  const H = 2.8;

  return (
    <group>
      {/* ==================== TILED SURFACES ==================== */}
      <TiledSurface
        surfaceId="floor"
        position={[0, 0, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        widthM={W}
        heightM={D}
        config={scene.surfaces.floor}
        isSelected={selectedSurface === 'floor'}
        onSelect={onSelectSurface}
        customTiles={customTiles}
      />

      <TiledSurface
        surfaceId="back_wall"
        position={[0, H / 2, -D / 2]}
        rotation={[0, 0, 0]}
        widthM={W}
        heightM={H}
        config={scene.surfaces.back_wall}
        isSelected={selectedSurface === 'back_wall'}
        onSelect={onSelectSurface}
        customTiles={customTiles}
      />

      {/* Dedicated Shower Wet-Zone Feature Wall */}
      <TiledSurface
        surfaceId="shower_wall"
        position={[-1.05, H / 2, -D / 2 + 0.005]}
        rotation={[0, 0, 0]}
        widthM={1.5}
        heightM={H}
        config={scene.surfaces.shower_wall}
        isSelected={selectedSurface === 'shower_wall'}
        onSelect={onSelectSurface}
        customTiles={customTiles}
      />

      <TiledSurface
        surfaceId="left_wall"
        position={[-W / 2, H / 2, 0]}
        rotation={[0, Math.PI / 2, 0]}
        widthM={D}
        heightM={H}
        config={scene.surfaces.left_wall}
        isSelected={selectedSurface === 'left_wall'}
        onSelect={onSelectSurface}
        customTiles={customTiles}
      />

      <TiledSurface
        surfaceId="right_wall"
        position={[W / 2, H / 2, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        widthM={D}
        heightM={H}
        config={scene.surfaces.right_wall}
        isSelected={selectedSurface === 'right_wall'}
        onSelect={onSelectSurface}
        customTiles={customTiles}
      />

      <TiledSurface
        surfaceId="front_wall"
        position={[0, H / 2, D / 2]}
        rotation={[0, Math.PI, 0]}
        widthM={W}
        heightM={H}
        config={scene.surfaces.front_wall}
        isSelected={selectedSurface === 'front_wall'}
        onSelect={onSelectSurface}
        customTiles={customTiles}
      />

      {/* Architectural Ceiling (FrontSide facing down, transparent from top-down view) */}
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial color="#f2f0ec" roughness={0.9} side={THREE.FrontSide} />
      </mesh>

      {/* Recessed Ceiling Spotlights */}
      {[
        [-1.0, H - 0.01, -0.8],
        [0.6, H - 0.01, -0.8],
        [-0.9, H - 0.01, 0.7],
        [0.8, H - 0.01, 0.7],
      ].map(([lx, ly, lz], idx) => (
        <mesh key={idx} position={[lx, ly, lz]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.04, 0.065, 24]} />
          <meshStandardMaterial color="#27272a" metalness={0.6} roughness={0.3} />
        </mesh>
      ))}

      {/* ==================== LEFT WALL: ARCHITECTURAL WINDOW ==================== */}
      <group position={[-W / 2 + 0.025, 1.65, 0.45]}>
        {/* Outer matte-black aluminum frame */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.05, 1.15, 1.1]} />
          <meshStandardMaterial color="#232528" metalness={0.5} roughness={0.35} />
        </mesh>
        {/* Frosted daylight glass */}
        <mesh position={[0.012, 0, 0]}>
          <boxGeometry args={[0.02, 1.03, 0.98]} />
          <meshPhysicalMaterial
            color="#e7f2fa"
            emissive="#d9ecff"
            emissiveIntensity={0.45}
            roughness={0.25}
            metalness={0.05}
          />
        </mesh>
        {/* Horizontal mullion */}
        <mesh position={[0.022, 0, 0]}>
          <boxGeometry args={[0.02, 0.03, 0.98]} />
          <meshStandardMaterial color="#232528" metalness={0.5} roughness={0.35} />
        </mesh>
        {/* Stone window sill */}
        <mesh position={[0.05, -0.59, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 0.03, 1.18]} />
          <meshStandardMaterial color="#e8e4dc" roughness={0.4} />
        </mesh>
      </group>

      {/* ==================== RIGHT WALL: ARCHITECTURAL DOOR ==================== */}
      <group position={[W / 2 - 0.025, 1.05, 0.75]}>
        {/* Door frame */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.06, 2.12, 0.92]} />
          <meshStandardMaterial color="#2b2623" roughness={0.5} />
        </mesh>
        {/* Walnut architectural door leaf */}
        <mesh position={[-0.015, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.04, 2.04, 0.82]} />
          <meshStandardMaterial color="#5c4636" roughness={0.55} />
        </mesh>
        {/* Brushed brass lever handle */}
        <mesh position={[-0.055, -0.05, -0.32]} castShadow>
          <boxGeometry args={[0.04, 0.025, 0.13]} />
          <meshStandardMaterial color="#c8a464" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[-0.04, -0.05, -0.37]}>
          <boxGeometry args={[0.015, 0.055, 0.055]} />
          <meshStandardMaterial color="#c8a464" metalness={0.85} roughness={0.22} />
        </mesh>
      </group>

      {/* ==================== WALK-IN SHOWER ENCLOSURE ==================== */}
      <group position={[-1.05, 0, -0.95]}>
        {/* Frameless tempered glass partition */}
        <mesh position={[0.75, 1.1, 0]} castShadow>
          <boxGeometry args={[0.016, 2.2, 1.1]} />
          <meshPhysicalMaterial
            color="#dff2f5"
            transparent
            opacity={0.24}
            roughness={0.05}
            metalness={0.05}
            reflectivity={0.9}
            depthWrite={false}
          />
        </mesh>
        {/* Matte-black wall channel & top stabilizer bar */}
        <mesh position={[0.75, 1.1, -0.54]}>
          <boxGeometry args={[0.028, 2.2, 0.025]} />
          <meshStandardMaterial color="#1f2022" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0.25, 2.16, 0.52]}>
          <boxGeometry args={[1.02, 0.02, 0.02]} />
          <meshStandardMaterial color="#1f2022" metalness={0.6} roughness={0.35} />
        </mesh>

        {/* Overhead rainfall shower arm & head */}
        <mesh position={[0, 2.15, -0.34]} castShadow>
          <boxGeometry args={[0.025, 0.025, 0.42]} />
          <meshStandardMaterial color="#1f2022" metalness={0.75} roughness={0.25} />
        </mesh>
        <mesh position={[0, 2.12, -0.15]} castShadow>
          <boxGeometry args={[0.28, 0.018, 0.28]} />
          <meshStandardMaterial color="#1f2022" metalness={0.8} roughness={0.22} />
        </mesh>
        {/* Thermostatic mixer */}
        <mesh position={[0, 1.15, -0.51]} castShadow>
          <boxGeometry args={[0.26, 0.07, 0.05]} />
          <meshStandardMaterial color="#1f2022" metalness={0.75} roughness={0.25} />
        </mesh>

        {/* Linear stainless floor drain */}
        <mesh position={[0, 0.005, -0.36]}>
          <boxGeometry args={[0.85, 0.008, 0.07]} />
          <meshStandardMaterial color="#a6abb0" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>

      {/* ==================== FLOATING VANITY & SINK ==================== */}
      <group position={[0.45, 0.58, -D / 2 + 0.28]}>
        {/* Walnut cabinet */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.15, 0.46, 0.5]} />
          <meshStandardMaterial color="#6e533e" roughness={0.6} />
        </mesh>
        {/* Drawer seam */}
        <mesh position={[0, 0, 0.252]}>
          <boxGeometry args={[1.12, 0.008, 0.005]} />
          <meshStandardMaterial color="#2a2018" roughness={0.8} />
        </mesh>
        {/* Matte-black drawer pulls */}
        <mesh position={[0, 0.11, 0.265]}>
          <boxGeometry args={[0.22, 0.014, 0.02]} />
          <meshStandardMaterial color="#1e1f22" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0, -0.11, 0.265]}>
          <boxGeometry args={[0.22, 0.014, 0.02]} />
          <meshStandardMaterial color="#1e1f22" metalness={0.6} roughness={0.35} />
        </mesh>
        {/* Quartz countertop */}
        <mesh position={[0, 0.245, 0.01]} castShadow receiveShadow>
          <boxGeometry args={[1.18, 0.035, 0.53]} />
          <meshStandardMaterial color="#f5f3ee" roughness={0.2} metalness={0.02} />
        </mesh>
        {/* Ceramic vessel sink */}
        <mesh position={[0, 0.33, 0.03]} castShadow receiveShadow>
          <cylinderGeometry args={[0.21, 0.16, 0.14, 32]} />
          <meshPhysicalMaterial color="#ffffff" roughness={0.12} clearcoat={0.8} />
        </mesh>
        <mesh position={[0, 0.34, 0.03]}>
          <cylinderGeometry args={[0.18, 0.14, 0.13, 32]} />
          <meshStandardMaterial color="#e8e8e8" roughness={0.2} />
        </mesh>
        {/* Brushed brass faucet */}
        <mesh position={[0, 0.39, -0.17]} castShadow>
          <cylinderGeometry args={[0.016, 0.02, 0.26, 16]} />
          <meshStandardMaterial color="#c8a464" metalness={0.88} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.49, -0.09]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.012, 0.012, 0.16, 16]} />
          <meshStandardMaterial color="#c8a464" metalness={0.88} roughness={0.2} />
        </mesh>
      </group>

      {/* ==================== BACKLIT LED MIRROR ==================== */}
      <group position={[0.45, 1.62, -D / 2 + 0.028]}>
        {/* Warm LED halo backing */}
        <mesh position={[0, 0, -0.01]}>
          <cylinderGeometry args={[0.46, 0.46, 0.015, 48]} />
          <meshStandardMaterial
            color="#ffe5b4"
            emissive="#ffd699"
            emissiveIntensity={1.2}
          />
        </mesh>
        {/* Mirror glass */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.43, 0.43, 0.018, 48]} />
          <meshPhysicalMaterial
            color="#e2e8f0"
            metalness={0.95}
            roughness={0.04}
            clearcoat={1}
          />
        </mesh>
      </group>

      {/* ==================== WALL-HUNG CERAMIC TOILET ==================== */}
      <group position={[1.38, 0.38, -D / 2 + 0.32]}>
        {/* Ceramic bowl */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.37, 0.32, 0.52]} />
          <meshPhysicalMaterial color="#fafaf9" roughness={0.12} clearcoat={0.75} />
        </mesh>
        {/* Rounded front */}
        <mesh position={[0, 0, 0.14]} castShadow receiveShadow>
          <cylinderGeometry args={[0.185, 0.15, 0.32, 24]} />
          <meshPhysicalMaterial color="#fafaf9" roughness={0.12} clearcoat={0.75} />
        </mesh>
        {/* Seat lid */}
        <mesh position={[0, 0.17, 0.02]} castShadow>
          <boxGeometry args={[0.35, 0.03, 0.46]} />
          <meshPhysicalMaterial color="#ffffff" roughness={0.15} clearcoat={0.6} />
        </mesh>
        {/* Wall dual-flush plate */}
        <mesh position={[0, 0.62, -0.295]}>
          <boxGeometry args={[0.24, 0.15, 0.018]} />
          <meshStandardMaterial color="#d4d4d8" metalness={0.85} roughness={0.2} />
        </mesh>
      </group>

      {/* ==================== HEATED TOWEL RAIL ==================== */}
      <group position={[W / 2 - 0.06, 1.25, -0.75]}>
        {[0.25, 0.08, -0.09, -0.26].map((ry, i) => (
          <mesh key={i} position={[0, ry, 0]} castShadow>
            <boxGeometry args={[0.025, 0.022, 0.56]} />
            <meshStandardMaterial color="#27272a" metalness={0.75} roughness={0.28} />
          </mesh>
        ))}
        {/* Folded linen towel */}
        <mesh position={[0.005, 0.01, 0]} castShadow>
          <boxGeometry args={[0.055, 0.32, 0.34]} />
          <meshStandardMaterial color="#ded8ce" roughness={0.92} />
        </mesh>
      </group>
    </group>
  );
}
