'use client';

import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { ThreeEvent } from '@react-three/fiber';
import { VARMORA_TILES } from '@/data/tiles';
import { AssetModel } from '@/components/three/AssetModel';
import { generateTileTextures } from '@/lib/three/tileTextureGenerator';
import { calculateUvTransform } from '@/lib/three/uvAndMaterial';
import { PlacedAsset } from '@/types/asset';
import { TileProduct } from '@/types/scene';
import { computeWallGeometry, splitWallWithOpenings } from '../roomGeometry';
import { CustomDesignConfig, CustomOpening, CustomSurfaceConfig, CustomWall } from '../types';

interface TiledPanelProps {
  surfaceKey: string;
  position: [number, number, number];
  rotation: [number, number, number];
  widthM: number;
  heightM: number;
  config: CustomSurfaceConfig;
  isSelected: boolean;
  onSelect?: (surfaceKey: string) => void;
  customTiles?: TileProduct[];
}

function CustomTiledPanel({
  surfaceKey,
  position,
  rotation,
  widthM,
  heightM,
  config,
  isSelected,
  onSelect,
  customTiles,
}: TiledPanelProps) {
  const [hovered, setHovered] = useState(false);

  const tile = useMemo(() => {
    const pool =
      customTiles && customTiles.length > 0 ? [...customTiles, ...VARMORA_TILES] : VARMORA_TILES;
    return pool.find((t) => t.id === config.tileId) ?? VARMORA_TILES[0];
  }, [config.tileId, customTiles]);

  const textures = useMemo(() => {
    return generateTileTextures(
      tile,
      config.dimensionsMm,
      config.arrangement,
      config.grout,
      'quad'
    );
  }, [tile, config.dimensionsMm, config.arrangement, config.grout]);

  useEffect(() => {
    return () => {
      textures.dispose();
    };
  }, [textures]);

  useEffect(() => {
    const uv = calculateUvTransform(
      widthM,
      heightM,
      config.dimensionsMm,
      config.rotationDeg,
      config.arrangement,
      config.offsetX ?? 0,
      config.offsetY ?? 0
    );

    const applyUv = (tex: THREE.Texture) => {
      tex.repeat.set(uv.repeatX, uv.repeatY);
      tex.offset.set(uv.offsetX, uv.offsetY);
      tex.center.set(0.5, 0.5);
      tex.rotation = uv.rotationRad;
      tex.needsUpdate = true;
    };

    applyUv(textures.map);
    applyUv(textures.bumpMap);
    applyUv(textures.roughnessMap);
  }, [
    textures,
    widthM,
    heightM,
    config.dimensionsMm,
    config.rotationDeg,
    config.arrangement,
    config.offsetX,
    config.offsetY,
  ]);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect?.(surfaceKey);
  };

  return (
    <mesh
      position={position}
      rotation={rotation}
      receiveShadow
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <planeGeometry args={[widthM, heightM]} />
      <meshPhysicalMaterial
        map={textures.map}
        bumpMap={textures.bumpMap}
        bumpScale={0.004 * (config.material.normalScale ?? 0.35)}
        roughnessMap={textures.roughnessMap}
        roughness={config.material.roughness}
        metalness={config.material.metalness}
        clearcoat={config.material.clearcoat}
        clearcoatRoughness={0.12}
        emissive={isSelected ? '#d4a359' : hovered ? '#ffffff' : '#000000'}
        emissiveIntensity={isSelected ? 0.14 : hovered ? 0.05 : 0}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function OpeningMesh({ opening, wallLengthM }: { opening: CustomOpening; wallLengthM: number }) {
  const localX = opening.offsetAlongWallM - wallLengthM / 2;
  const centerY =
    opening.type === 'door'
      ? opening.heightM / 2
      : opening.sillHeightM + opening.heightM / 2;

  if (opening.type === 'door') {
    return (
      <group position={[localX, centerY, 0]}>
        {/* Door Frame */}
        <mesh position={[-opening.widthM / 2 + 0.025, 0, 0]} castShadow>
          <boxGeometry args={[0.05, opening.heightM, 0.16]} />
          <meshStandardMaterial color="#3b2b20" roughness={0.65} />
        </mesh>
        <mesh position={[opening.widthM / 2 - 0.025, 0, 0]} castShadow>
          <boxGeometry args={[0.05, opening.heightM, 0.16]} />
          <meshStandardMaterial color="#3b2b20" roughness={0.65} />
        </mesh>
        <mesh position={[0, opening.heightM / 2 - 0.025, 0]} castShadow>
          <boxGeometry args={[opening.widthM, 0.05, 0.16]} />
          <meshStandardMaterial color="#3b2b20" roughness={0.65} />
        </mesh>
        {/* Door Leaf (slightly ajar for architectural depth) */}
        <group position={[-opening.widthM / 2 + 0.05, 0, 0.04]} rotation={[0, 0.28, 0]}>
          <mesh position={[(opening.widthM - 0.1) / 2, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[opening.widthM - 0.1, opening.heightM - 0.05, 0.04]} />
            <meshStandardMaterial color="#5c4030" roughness={0.55} />
          </mesh>
          {/* Brass Handle */}
          <mesh position={[opening.widthM - 0.18, -0.05, 0.035]}>
            <boxGeometry args={[0.12, 0.025, 0.04]} />
            <meshStandardMaterial color="#c9a45c" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>
      </group>
    );
  }

  return (
    <group position={[localX, centerY, 0]}>
      {/* Window Aluminum Frame */}
      <mesh position={[-opening.widthM / 2 + 0.025, 0, 0]}>
        <boxGeometry args={[0.05, opening.heightM, 0.16]} />
        <meshStandardMaterial color="#27272a" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[opening.widthM / 2 - 0.025, 0, 0]}>
        <boxGeometry args={[0.05, opening.heightM, 0.16]} />
        <meshStandardMaterial color="#27272a" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, opening.heightM / 2 - 0.025, 0]}>
        <boxGeometry args={[opening.widthM, 0.05, 0.16]} />
        <meshStandardMaterial color="#27272a" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, -opening.heightM / 2 + 0.025, 0]}>
        <boxGeometry args={[opening.widthM, 0.05, 0.16]} />
        <meshStandardMaterial color="#27272a" metalness={0.6} roughness={0.35} />
      </mesh>
      {/* Translucent Glass Pane */}
      <mesh>
        <boxGeometry args={[opening.widthM - 0.08, opening.heightM - 0.08, 0.015]} />
        <meshPhysicalMaterial
          color="#cfe8f7"
          transparent
          opacity={0.32}
          roughness={0.08}
          metalness={0.1}
          reflectivity={0.95}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function CustomWall3D({
  wall,
  openings,
  selectedSurfaceKey,
  onSelectSurface,
  customTiles,
}: {
  wall: CustomWall;
  openings: CustomOpening[];
  selectedSurfaceKey: string | null;
  onSelectSurface?: (surfaceKey: string) => void;
  customTiles?: TileProduct[];
}) {
  const { lengthM, angleRad, midX, midY } = computeWallGeometry(wall);
  const segments = useMemo(() => splitWallWithOpenings(wall, openings), [wall, openings]);
  const wallOpenings = useMemo(
    () => openings.filter((o) => o.wallId === wall.id),
    [openings, wall.id]
  );

  // Rotate around Y by -angleRad so +X local aligns with (x1,y1)->(x2,y2) in XZ plane
  return (
    <group position={[midX, 0, midY]} rotation={[0, -angleRad, 0]}>
      {segments.map((seg) => (
        <group key={seg.id} position={[seg.localCenterX, seg.centerY, 0]}>
          {/* Structural Wall Core */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[seg.widthM, seg.heightM, wall.thicknessM]} />
            <meshStandardMaterial color="#d8d5cf" roughness={0.85} />
          </mesh>

          {/* Interior Tiled Face (+Z local) */}
          <CustomTiledPanel
            surfaceKey={wall.id}
            position={[0, 0, wall.thicknessM / 2 + 0.002]}
            rotation={[0, 0, 0]}
            widthM={seg.widthM}
            heightM={seg.heightM}
            config={wall.surfaceConfig}
            isSelected={selectedSurfaceKey === wall.id}
            onSelect={onSelectSurface}
            customTiles={customTiles}
          />

          {/* Partition Back Tiled Face (-Z local) */}
          {wall.isPartition && (
            <CustomTiledPanel
              surfaceKey={wall.id}
              position={[0, 0, -wall.thicknessM / 2 - 0.002]}
              rotation={[0, Math.PI, 0]}
              widthM={seg.widthM}
              heightM={seg.heightM}
              config={wall.surfaceConfig}
              isSelected={selectedSurfaceKey === wall.id}
              onSelect={onSelectSurface}
              customTiles={customTiles}
            />
          )}
        </group>
      ))}

      {wallOpenings.map((op) => (
        <OpeningMesh key={op.id} opening={op} wallLengthM={lengthM} />
      ))}
    </group>
  );
}

interface Custom3DSceneProps {
  design: CustomDesignConfig;
  selectedSurfaceKey: string | null;
  onSelectSurface?: (surfaceKey: string) => void;
  selectedFurnitureId?: string | null;
  onSelectFurniture?: (instanceId: string) => void;
  customTiles?: TileProduct[];
}

export function Custom3DScene({
  design,
  selectedSurfaceKey,
  onSelectSurface,
  selectedFurnitureId,
  onSelectFurniture,
  customTiles,
}: Custom3DSceneProps) {
  const { widthM: W, depthM: D, heightM: H } = design;

  return (
    <group>
      {/* Tiled Floor */}
      <CustomTiledPanel
        surfaceKey="floor"
        position={[0, 0, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        widthM={W}
        heightM={D}
        config={design.floorSurface}
        isSelected={selectedSurfaceKey === 'floor'}
        onSelect={onSelectSurface}
        customTiles={customTiles}
      />

      {/* Walls & Partitions with Doors/Windows */}
      {design.walls.map((wall) => (
        <CustomWall3D
          key={wall.id}
          wall={wall}
          openings={design.openings}
          selectedSurfaceKey={selectedSurfaceKey}
          onSelectSurface={onSelectSurface}
          customTiles={customTiles}
        />
      ))}

      {/* Architectural Ceiling */}
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial color="#f2f0ec" roughness={0.9} side={THREE.FrontSide} />
      </mesh>

      {/* Recessed Ceiling Downlights */}
      {[
        [-W * 0.26, H - 0.01, -D * 0.26],
        [W * 0.26, H - 0.01, -D * 0.26],
        [-W * 0.26, H - 0.01, D * 0.26],
        [W * 0.26, H - 0.01, D * 0.26],
      ].map(([lx, ly, lz], idx) => (
        <mesh key={idx} position={[lx, ly, lz]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.075, 24]} />
          <meshStandardMaterial
            color="#fff7e6"
            emissive="#ffe7ba"
            emissiveIntensity={1.5}
          />
        </mesh>
      ))}

      {/* Placed Furniture & Sanitaryware GLB Models */}
      {design.furniture.map((item) => {
        const placed: PlacedAsset = {
          instanceId: item.instanceId,
          assetId: item.assetId,
          label: item.label,
          position: [item.x, item.y ?? 0, item.z],
          rotation: [0, (item.rotationYDeg * Math.PI) / 180, 0],
          scale: [item.scale, item.scale, item.scale],
          variants: item.variants,
        };
        return (
          <AssetModel
            key={item.instanceId}
            item={placed}
            isSelected={selectedFurnitureId === item.instanceId}
            onSelect={onSelectFurniture}
          />
        );
      })}
    </group>
  );
}
