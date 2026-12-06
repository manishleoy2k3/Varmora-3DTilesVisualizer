'use client';

import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { ThreeEvent } from '@react-three/fiber';
import { getVariantOption } from '@/data/assets';
import { VARMORA_TILES } from '@/data/tiles';
import { AssetModel } from '@/components/three/AssetModel';
import { generateTileTextures } from '@/lib/three/tileTextureGenerator';
import { calculateUvTransform } from '@/lib/three/uvAndMaterial';
import { PlacedAsset } from '@/types/asset';
import { TileProduct } from '@/types/scene';
import {
  computePolygonBounds,
  computeWallGeometry,
  getEffectiveFloorPolygon,
  splitWallWithOpenings,
} from '../roomGeometry';
import {
  CustomDesignConfig,
  CustomOpening,
  CustomSurfaceConfig,
  CustomWall,
  Point2D,
} from '../types';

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
  geometry?: THREE.BufferGeometry;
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
  geometry,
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
      config.bookmatchMode ?? 'quad'
    );
  }, [tile, config.dimensionsMm, config.arrangement, config.grout, config.bookmatchMode]);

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
      geometry={geometry}
      receiveShadow
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {!geometry && <planeGeometry args={[widthM, heightM]} />}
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

function buildNormalizedPolygonGeometry(polygon: Point2D[]): {
  geometry: THREE.ShapeGeometry;
  widthM: number;
  depthM: number;
} {
  const bounds = computePolygonBounds(polygon);
  const shape = new THREE.Shape();
  polygon.forEach((pt, idx) => {
    // Shape is in XY, rotated -PI/2 around X so shape Y maps to -Z
    const sx = pt.x;
    const sy = -pt.y;
    if (idx === 0) shape.moveTo(sx, sy);
    else shape.lineTo(sx, sy);
  });
  shape.closePath();

  const geom = new THREE.ShapeGeometry(shape);
  const pos = geom.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uvs[i * 2] = (x - bounds.minX) / bounds.widthM;
    uvs[i * 2 + 1] = (y + bounds.maxY) / bounds.depthM;
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.computeVertexNormals();

  return { geometry: geom, widthM: bounds.widthM, depthM: bounds.depthM };
}

function OpeningMesh({ opening, wallLengthM }: { opening: CustomOpening; wallLengthM: number }) {
  const localX = opening.offsetAlongWallM - wallLengthM / 2;
  const isDoorLike =
    opening.type === 'door' ||
    opening.type === 'single_door' ||
    opening.type === 'double_door' ||
    opening.type === 'sliding_door' ||
    opening.type === 'open_archway';

  const centerY = isDoorLike
    ? opening.heightM / 2
    : opening.sillHeightM + opening.heightM / 2;

  if (opening.type === 'open_archway') {
    return (
      <group position={[localX, centerY, 0]}>
        <mesh position={[-opening.widthM / 2 + 0.02, 0, 0]}>
          <boxGeometry args={[0.04, opening.heightM, 0.16]} />
          <meshStandardMaterial color="#e4e4e7" roughness={0.6} />
        </mesh>
        <mesh position={[opening.widthM / 2 - 0.02, 0, 0]}>
          <boxGeometry args={[0.04, opening.heightM, 0.16]} />
          <meshStandardMaterial color="#e4e4e7" roughness={0.6} />
        </mesh>
        <mesh position={[0, opening.heightM / 2 - 0.02, 0]}>
          <boxGeometry args={[opening.widthM, 0.04, 0.16]} />
          <meshStandardMaterial color="#e4e4e7" roughness={0.6} />
        </mesh>
      </group>
    );
  }

  if (opening.type === 'glass_partition') {
    return (
      <group position={[localX, centerY, 0]}>
        <mesh>
          <boxGeometry args={[opening.widthM, opening.heightM, 0.014]} />
          <meshPhysicalMaterial
            color="#d8eef8"
            transparent
            opacity={0.28}
            roughness={0.05}
            metalness={0.1}
            reflectivity={0.95}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[-opening.widthM / 2 + 0.015, 0, 0]}>
          <boxGeometry args={[0.03, opening.heightM, 0.035]} />
          <meshStandardMaterial color="#27272a" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[opening.widthM / 2 - 0.015, 0, 0]}>
          <boxGeometry args={[0.03, opening.heightM, 0.035]} />
          <meshStandardMaterial color="#27272a" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>
    );
  }

  if (opening.type === 'sliding_door') {
    const panelW = opening.widthM * 0.52;
    return (
      <group position={[localX, centerY, 0]}>
        {/* Top track */}
        <mesh position={[0, opening.heightM / 2 - 0.025, 0]}>
          <boxGeometry args={[opening.widthM, 0.05, 0.16]} />
          <meshStandardMaterial color="#27272a" metalness={0.75} roughness={0.3} />
        </mesh>
        {/* Left & Right sliding glass panels */}
        <mesh position={[-panelW / 2 + 0.03, 0, -0.02]}>
          <boxGeometry args={[panelW, opening.heightM - 0.06, 0.02]} />
          <meshPhysicalMaterial color="#cfe8f7" transparent opacity={0.35} roughness={0.08} depthWrite={false} />
        </mesh>
        <mesh position={[panelW / 2 - 0.03, 0, 0.02]}>
          <boxGeometry args={[panelW, opening.heightM - 0.06, 0.02]} />
          <meshPhysicalMaterial color="#cfe8f7" transparent opacity={0.35} roughness={0.08} depthWrite={false} />
        </mesh>
      </group>
    );
  }

  if (opening.type === 'double_door') {
    const leafW = (opening.widthM - 0.1) / 2;
    return (
      <group position={[localX, centerY, 0]}>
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
        <group position={[-opening.widthM / 2 + 0.05, 0, 0.03]} rotation={[0, 0.22, 0]}>
          <mesh position={[leafW / 2, 0, 0]} castShadow>
            <boxGeometry args={[leafW, opening.heightM - 0.05, 0.04]} />
            <meshStandardMaterial color="#5c4030" roughness={0.55} />
          </mesh>
        </group>
        <group position={[opening.widthM / 2 - 0.05, 0, 0.03]} rotation={[0, -0.22, 0]}>
          <mesh position={[-leafW / 2, 0, 0]} castShadow>
            <boxGeometry args={[leafW, opening.heightM - 0.05, 0.04]} />
            <meshStandardMaterial color="#5c4030" roughness={0.55} />
          </mesh>
        </group>
      </group>
    );
  }

  if (opening.type === 'door' || opening.type === 'single_door') {
    return (
      <group position={[localX, centerY, 0]}>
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
        <group position={[-opening.widthM / 2 + 0.05, 0, 0.04]} rotation={[0, 0.28, 0]}>
          <mesh position={[(opening.widthM - 0.1) / 2, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[opening.widthM - 0.1, opening.heightM - 0.05, 0.04]} />
            <meshStandardMaterial color="#5c4030" roughness={0.55} />
          </mesh>
          <mesh position={[opening.widthM - 0.18, -0.05, 0.035]}>
            <boxGeometry args={[0.12, 0.025, 0.04]} />
            <meshStandardMaterial color="#c9a45c" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>
      </group>
    );
  }

  // Standard Window & Floor-to-Ceiling Window
  return (
    <group position={[localX, centerY, 0]}>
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
      {opening.type === 'floor_to_ceiling_window' && (
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.04, opening.heightM, 0.12]} />
          <meshStandardMaterial color="#27272a" metalness={0.6} roughness={0.35} />
        </mesh>
      )}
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

  return (
    <group position={[midX, 0, midY]} rotation={[0, -angleRad, 0]}>
      {segments.map((seg) => (
        <group key={seg.id} position={[seg.localCenterX, seg.centerY, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[seg.widthM, seg.heightM, wall.thicknessM]} />
            <meshStandardMaterial color="#d8d5cf" roughness={0.85} />
          </mesh>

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

function KitchenProceduralAsset({
  item,
  onSelect,
}: {
  item: CustomDesignConfig['furniture'][number];
  onSelect?: (instanceId: string) => void;
}) {
  const wood = getVariantOption(item.variants.wood)?.colorHex ?? '#5c4033';
  const stone = getVariantOption(item.variants.stone)?.colorHex ?? '#f3f0ea';
  const metal = getVariantOption(item.variants.metal)?.colorHex ?? '#c0c4cc';

  const pos: [number, number, number] = [item.x, item.y ?? 0, item.z];
  const rotY = (item.rotationYDeg * Math.PI) / 180;
  const s = item.scale;

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect?.(item.instanceId);
  };

  if (item.assetId === 'kitchen-base-counter') {
    return (
      <group position={pos} rotation={[0, rotY, 0]} scale={[s, s, s]} onClick={handleClick}>
        {/* Cabinet body */}
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 0.84, 0.62]} />
          <meshStandardMaterial color={wood} roughness={0.52} metalness={0.05} />
        </mesh>
        {/* Toe kick */}
        <mesh position={[0, 0.04, 0.02]}>
          <boxGeometry args={[2.46, 0.08, 0.56]} />
          <meshStandardMaterial color="#1f2328" roughness={0.7} />
        </mesh>
        {/* Stone countertop */}
        <mesh position={[0, 0.86, 0.01]} castShadow receiveShadow>
          <boxGeometry args={[2.54, 0.04, 0.66]} />
          <meshPhysicalMaterial color={stone} roughness={0.14} clearcoat={0.6} />
        </mesh>
        {/* Brass/Black handles */}
        {[-0.85, -0.35, 0.25, 0.85].map((hx, idx) => (
          <mesh key={idx} position={[hx, 0.62, 0.32]}>
            <boxGeometry args={[0.14, 0.015, 0.02]} />
            <meshStandardMaterial color={metal} metalness={0.85} roughness={0.25} />
          </mesh>
        ))}
      </group>
    );
  }

  if (item.assetId === 'kitchen-upper-cabinets') {
    return (
      <group position={pos} rotation={[0, rotY, 0]} scale={[s, s, s]} onClick={handleClick}>
        <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.45, 0.7, 0.34]} />
          <meshStandardMaterial color={wood} roughness={0.48} metalness={0.05} />
        </mesh>
        <mesh position={[0, 0.01, 0]}>
          <boxGeometry args={[2.4, 0.015, 0.28]} />
          <meshStandardMaterial color="#fff3d6" emissive="#ffe3a3" emissiveIntensity={1.1} />
        </mesh>
      </group>
    );
  }

  if (item.assetId === 'kitchen-cooktop-hood') {
    return (
      <group position={pos} rotation={[0, rotY, 0]} scale={[s, s, s]} onClick={handleClick}>
        {/* Glass induction cooktop */}
        <mesh position={[0, 0.015, 0]}>
          <boxGeometry args={[0.72, 0.02, 0.48]} />
          <meshPhysicalMaterial color="#16181c" roughness={0.08} clearcoat={0.9} />
        </mesh>
        {/* Range hood */}
        <mesh position={[0, 0.72, -0.05]} castShadow>
          <boxGeometry args={[0.76, 0.08, 0.46]} />
          <meshStandardMaterial color={metal} metalness={0.8} roughness={0.28} />
        </mesh>
        <mesh position={[0, 1.08, -0.14]} castShadow>
          <boxGeometry args={[0.28, 0.68, 0.24]} />
          <meshStandardMaterial color={metal} metalness={0.8} roughness={0.28} />
        </mesh>
      </group>
    );
  }

  if (item.assetId === 'kitchen-refrigerator') {
    return (
      <group position={pos} rotation={[0, rotY, 0]} scale={[s, s, s]} onClick={handleClick}>
        <mesh position={[0, 0.98, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.82, 1.96, 0.68]} />
          <meshStandardMaterial color="#2a2d34" metalness={0.75} roughness={0.28} />
        </mesh>
        {/* Vertical handles */}
        {[-0.04, 0.04].map((hx, idx) => (
          <mesh key={idx} position={[hx, 1.15, 0.36]}>
            <boxGeometry args={[0.02, 0.72, 0.03]} />
            <meshStandardMaterial color={metal} metalness={0.9} roughness={0.2} />
          </mesh>
        ))}
      </group>
    );
  }

  // kitchen-island
  return (
    <group position={pos} rotation={[0, rotY, 0]} scale={[s, s, s]} onClick={handleClick}>
      <mesh position={[0, 0.43, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.46, 0.86, 0.68]} />
        <meshStandardMaterial color={wood} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.88, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.56, 0.045, 0.78]} />
        <meshPhysicalMaterial color={stone} roughness={0.12} clearcoat={0.7} />
      </mesh>
    </group>
  );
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
  const floorPolygon = useMemo(() => getEffectiveFloorPolygon(design), [design]);

  const { geometry: polyGeometry, widthM: polyW, depthM: polyD } = useMemo(
    () => buildNormalizedPolygonGeometry(floorPolygon),
    [floorPolygon]
  );

  useEffect(() => {
    return () => {
      polyGeometry.dispose();
    };
  }, [polyGeometry]);

  return (
    <group>
      {/* Polygon Tiled Floor */}
      <CustomTiledPanel
        surfaceKey="floor"
        position={[0, 0, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        widthM={polyW}
        heightM={polyD}
        config={design.floorSurface}
        isSelected={selectedSurfaceKey === 'floor'}
        onSelect={onSelectSurface}
        customTiles={customTiles}
        geometry={polyGeometry}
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
      <mesh position={[0, H, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={polyGeometry}>
        <meshStandardMaterial color="#f2f0ec" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>

      {/* Recessed Ceiling Downlights */}
      {[
        [-W * 0.25, H - 0.01, -D * 0.25],
        [W * 0.25, H - 0.01, -D * 0.25],
        [-W * 0.25, H - 0.01, D * 0.25],
        [W * 0.25, H - 0.01, D * 0.25],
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
      {design.furniture
        .filter((item) => item.visible !== false)
        .map((item) => {
          if (item.assetId.startsWith('kitchen-')) {
            return (
              <KitchenProceduralAsset
                key={item.instanceId}
                item={item}
                onSelect={onSelectFurniture}
              />
            );
          }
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
