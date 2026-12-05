'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { getBathroomFurnitureForTemplate } from '@/data/bathroomTemplates';
import { getEffectiveRoomDimensions, getRoomTemplateById } from '@/data/rooms';
import { SceneConfig, SurfaceId, TileProduct } from '@/types/scene';
import { AssetModel } from './AssetModel';
import { TiledSurface } from './TiledSurface';

interface BathroomRoomProps {
  scene: SceneConfig;
  selectedSurface: SurfaceId | null;
  onSelectSurface?: (surfaceId: SurfaceId) => void;
  selectedAssetInstanceId?: string | null;
  onSelectAsset?: (instanceId: string) => void;
  customTiles?: TileProduct[];
}

export function BathroomRoom({
  scene,
  selectedSurface,
  onSelectSurface,
  selectedAssetInstanceId,
  onSelectAsset,
  customTiles,
}: BathroomRoomProps) {
  const template = getRoomTemplateById(scene.roomTemplateId);
  const { width: W, depth: D, height: H } = getEffectiveRoomDimensions(scene);

  const featureSurface = template.surfaces.find((s) => s.id === 'shower_wall');
  const showerWallW = Math.min(featureSurface?.widthM ?? 1.5, W * 0.42);
  const showerWallX = -W / 2 + showerWallW / 2;

  const furniture = useMemo(() => {
    if (scene.furniture && scene.furniture.length > 0) {
      return scene.furniture;
    }
    return getBathroomFurnitureForTemplate(scene.roomTemplateId);
  }, [scene.furniture, scene.roomTemplateId]);

  const coveW = W - 0.55;
  const coveD = D - 0.55;

  return (
    <group>
      {/* ==================== TILED SURFACES (VARMORA HERO) ==================== */}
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
        position={[showerWallX, H / 2, -D / 2 + 0.005]}
        rotation={[0, 0, 0]}
        widthM={showerWallW}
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

      {/* ==================== ARCHITECTURAL COFFERED CEILING & COVE LIGHTING ==================== */}
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial color="#f2efe9" roughness={0.88} side={THREE.FrontSide} />
      </mesh>

      {/* Perimeter recessed soffit */}
      <mesh position={[0, H - 0.06, -D / 2 + 0.14]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W, 0.28]} />
        <meshStandardMaterial color="#ebe7e0" roughness={0.85} side={THREE.FrontSide} />
      </mesh>
      <mesh position={[0, H - 0.06, D / 2 - 0.14]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W, 0.28]} />
        <meshStandardMaterial color="#ebe7e0" roughness={0.85} side={THREE.FrontSide} />
      </mesh>

      {/* Warm LED Cove Strips around coffer */}
      <mesh position={[0, H - 0.035, -coveD / 2]}>
        <boxGeometry args={[coveW, 0.015, 0.02]} />
        <meshStandardMaterial color="#ffe4b5" emissive="#ffd18c" emissiveIntensity={1.6} />
      </mesh>
      <mesh position={[0, H - 0.035, coveD / 2]}>
        <boxGeometry args={[coveW, 0.015, 0.02]} />
        <meshStandardMaterial color="#ffe4b5" emissive="#ffd18c" emissiveIntensity={1.4} />
      </mesh>
      <mesh position={[-coveW / 2, H - 0.035, 0]}>
        <boxGeometry args={[0.02, 0.015, coveD]} />
        <meshStandardMaterial color="#ffe4b5" emissive="#ffd18c" emissiveIntensity={1.4} />
      </mesh>
      <mesh position={[coveW / 2, H - 0.035, 0]}>
        <boxGeometry args={[0.02, 0.015, coveD]} />
        <meshStandardMaterial color="#ffe4b5" emissive="#ffd18c" emissiveIntensity={1.4} />
      </mesh>

      {/* Recessed Architectural Ceiling Spotlights */}
      {[
        [-W * 0.28, H - 0.01, -D * 0.28],
        [0, H - 0.01, -D * 0.28],
        [W * 0.28, H - 0.01, -D * 0.28],
        [-W * 0.28, H - 0.01, D * 0.22],
        [0, H - 0.01, D * 0.22],
        [W * 0.28, H - 0.01, D * 0.22],
      ].map(([lx, ly, lz], idx) => (
        <group key={idx} position={[lx, ly, lz]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.038, 0.062, 24]} />
            <meshStandardMaterial color="#232528" metalness={0.7} roughness={0.28} />
          </mesh>
          <mesh position={[0, -0.002, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.036, 24]} />
            <meshStandardMaterial color="#fff3dc" emissive="#ffe2b0" emissiveIntensity={1.8} />
          </mesh>
        </group>
      ))}

      {/* ==================== LEFT WALL: ARCHITECTURAL WINDOW ==================== */}
      <group position={[-W / 2 + 0.025, 1.72, 0.35]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.05, 1.18, 1.24]} />
          <meshStandardMaterial color="#202225" metalness={0.6} roughness={0.32} />
        </mesh>
        <mesh position={[0.012, 0, 0]}>
          <boxGeometry args={[0.02, 1.06, 1.12]} />
          <meshPhysicalMaterial
            color="#e8f3fc"
            emissive="#dceeff"
            emissiveIntensity={0.45}
            roughness={0.2}
            metalness={0.05}
          />
        </mesh>
        <mesh position={[0.022, 0, 0]}>
          <boxGeometry args={[0.02, 0.028, 1.12]} />
          <meshStandardMaterial color="#202225" metalness={0.6} roughness={0.32} />
        </mesh>
        <mesh position={[0.05, -0.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 0.03, 1.32]} />
          <meshStandardMaterial color="#ede9e0" roughness={0.35} />
        </mesh>
      </group>

      {/* ==================== RIGHT WALL: ARCHITECTURAL DOOR ==================== */}
      <group position={[W / 2 - 0.025, 1.06, D * 0.24]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.06, 2.14, 0.94]} />
          <meshStandardMaterial color="#262220" roughness={0.45} />
        </mesh>
        <mesh position={[-0.015, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.04, 2.06, 0.84]} />
          <meshStandardMaterial color="#4a3628" roughness={0.5} />
        </mesh>
        <mesh position={[-0.055, -0.05, -0.32]} castShadow>
          <boxGeometry args={[0.04, 0.024, 0.13]} />
          <meshStandardMaterial color="#c8a464" metalness={0.88} roughness={0.2} />
        </mesh>
        <mesh position={[-0.04, -0.05, -0.37]}>
          <boxGeometry args={[0.015, 0.055, 0.055]} />
          <meshStandardMaterial color="#c8a464" metalness={0.88} roughness={0.2} />
        </mesh>
      </group>

      {/* ==================== LUXURY GLB SANITARYWARE & FURNITURE ==================== */}
      {furniture.map((item) => (
        <AssetModel
          key={item.instanceId}
          item={item}
          isSelected={selectedAssetInstanceId === item.instanceId}
          onSelect={onSelectAsset}
        />
      ))}
    </group>
  );
}
