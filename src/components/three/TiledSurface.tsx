'use client';

import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { ThreeEvent } from '@react-three/fiber';
import { VARMORA_TILES } from '@/data/tiles';
import { generateTileTextures } from '@/lib/three/tileTextureGenerator';
import { calculateUvTransform } from '@/lib/three/uvAndMaterial';
import { SurfaceConfig, SurfaceId, TileProduct } from '@/types/scene';

interface TiledSurfaceProps {
  surfaceId: SurfaceId;
  position: [number, number, number];
  rotation: [number, number, number];
  widthM: number;
  heightM: number;
  config: SurfaceConfig;
  isSelected: boolean;
  onSelect?: (surfaceId: SurfaceId) => void;
  customTiles?: TileProduct[];
}

export function TiledSurface({
  surfaceId,
  position,
  rotation,
  widthM,
  heightM,
  config,
  isSelected,
  onSelect,
  customTiles,
}: TiledSurfaceProps) {
  const [hovered, setHovered] = useState(false);

  const tile = useMemo(() => {
    const pool = customTiles && customTiles.length > 0 ? [...customTiles, ...VARMORA_TILES] : VARMORA_TILES;
    return pool.find((t) => t.id === config.tileId) ?? VARMORA_TILES[0];
  }, [config.tileId, customTiles]);

  // Generate PBR textures when tile, dimensions, arrangement, or grout changes
  const textures = useMemo(() => {
    return generateTileTextures(
      tile,
      config.dimensionsMm,
      config.arrangement,
      config.grout,
      config.bookmatchMode ?? 'quad'
    );
  }, [
    tile,
    config.dimensionsMm,
    config.arrangement,
    config.grout,
    config.bookmatchMode,
  ]);

  // Dispose old GPU textures when replaced or unmounted
  useEffect(() => {
    return () => {
      textures.dispose();
    };
  }, [textures]);

  // Apply real-world UV repeat, offset, and rotation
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

  // Cursor feedback on hover
  useEffect(() => {
    if (hovered) {
      document.body.style.cursor = 'pointer';
    }
    return () => {
      if (hovered) {
        document.body.style.cursor = 'auto';
      }
    };
  }, [hovered]);

  const borderGeometry = useMemo(() => {
    const plane = new THREE.PlaneGeometry(widthM - 0.02, heightM - 0.02);
    const edges = new THREE.EdgesGeometry(plane);
    plane.dispose();
    return edges;
  }, [widthM, heightM]);

  useEffect(() => {
    return () => {
      borderGeometry.dispose();
    };
  }, [borderGeometry]);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!onSelect) return;
    e.stopPropagation();
    onSelect(surfaceId);
  };

  return (
    <group position={position} rotation={rotation}>
      <mesh
        receiveShadow
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
        }}
      >
        <planeGeometry args={[widthM, heightM]} />
        <meshPhysicalMaterial
          map={textures.map}
          bumpMap={textures.bumpMap}
          bumpScale={0.012 * config.material.normalScale}
          roughnessMap={textures.roughnessMap}
          roughness={config.material.roughness}
          metalness={config.material.metalness}
          clearcoat={config.material.clearcoat}
          clearcoatRoughness={Math.max(0.04, config.material.roughness * 0.6)}
          envMapIntensity={0.85}
          side={THREE.FrontSide}
        />
      </mesh>

      {/* Architectural selection / hover border */}
      {(isSelected || hovered) && (
        <lineSegments position={[0, 0, 0.004]} geometry={borderGeometry}>
          <lineBasicMaterial
            color={isSelected ? '#d4a359' : '#ffffff'}
            transparent
            opacity={isSelected ? 0.95 : 0.45}
          />
        </lineSegments>
      )}
    </group>
  );
}
