'use client';

import React, { Suspense, useMemo } from 'react';
import * as THREE from 'three';
import { ThreeEvent } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { getVariantOption } from '@/data/assets';
import { getManagedAssetById } from '@/lib/assets/assetStore';
import { PlacedAsset } from '@/types/asset';

interface AssetModelProps {
  item: PlacedAsset;
  isSelected?: boolean;
  onSelect?: (instanceId: string) => void;
}

function applyVariantToMaterial(
  mat: THREE.Material,
  variantIds: PlacedAsset['variants']
): THREE.Material {
  const slotName = mat.name;
  let targetVariantId: string | undefined;

  if (slotName === 'metal_primary') targetVariantId = variantIds.metal;
  else if (slotName === 'wood_cabinet') targetVariantId = variantIds.wood;
  else if (slotName === 'ceramic_body') targetVariantId = variantIds.ceramic;
  else if (slotName === 'stone_counter') targetVariantId = variantIds.stone;

  const variant = getVariantOption(targetVariantId);
  if (!variant) {
    if (slotName === 'glass_clear' && mat instanceof THREE.MeshPhysicalMaterial) {
      const cloned = mat.clone();
      cloned.depthWrite = false;
      cloned.transparent = true;
      cloned.opacity = 0.24;
      cloned.reflectivity = 0.92;
      return cloned;
    }
    return mat;
  }

  const cloned = mat.clone();
  if (
    cloned instanceof THREE.MeshStandardMaterial ||
    cloned instanceof THREE.MeshPhysicalMaterial
  ) {
    cloned.color.set(variant.colorHex);
    cloned.metalness = variant.metalness;
    cloned.roughness = variant.roughness;
    if (
      variant.clearcoat !== undefined &&
      cloned instanceof THREE.MeshPhysicalMaterial
    ) {
      cloned.clearcoat = variant.clearcoat;
    }
    cloned.needsUpdate = true;
  }
  return cloned;
}

function LoadedAssetMesh({ item, isSelected, onSelect }: AssetModelProps) {
  const meta = getManagedAssetById(item.assetId);
  const assetUrl = meta?.assetUrl ?? '/assets/models/bathroom/bath-tub-oval-freestanding.glb';
  const gltf = useGLTF(assetUrl);

  const clonedScene = useMemo(() => {
    const root = gltf.scene.clone(true);
    const matCache = new Map<string, THREE.Material>();

    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const origMat = obj.material;
        const isGlass =
          !Array.isArray(origMat) && origMat?.name === 'glass_clear';
        obj.castShadow = !isGlass;
        obj.receiveShadow = !isGlass;

        if (Array.isArray(origMat)) {
          obj.material = origMat.map((m) => {
            const key = `${m.uuid}:${JSON.stringify(item.variants)}`;
            let next = matCache.get(key);
            if (!next) {
              next = applyVariantToMaterial(m, item.variants);
              matCache.set(key, next);
            }
            return next;
          });
        } else if (origMat) {
          const key = `${origMat.uuid}:${JSON.stringify(item.variants)}`;
          let next = matCache.get(key);
          if (!next) {
            next = applyVariantToMaterial(origMat, item.variants);
            matCache.set(key, next);
          }
          obj.material = next;
        }
      }
    });
    return root;
  }, [gltf.scene, item.variants]);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!onSelect) return;
    e.stopPropagation();
    onSelect(item.instanceId);
  };

  return (
    <group
      position={item.position}
      rotation={item.rotation}
      scale={item.scale}
      onClick={handleClick}
    >
      <primitive object={clonedScene} />
      {isSelected && meta && (
        <mesh position={[0, Math.max(0.02, meta.height / 2), 0]}>
          <boxGeometry args={[meta.width + 0.06, meta.height + 0.04, meta.depth + 0.06]} />
          <meshBasicMaterial color="#f59e0b" wireframe transparent opacity={0.45} />
        </mesh>
      )}
    </group>
  );
}

export function AssetModel(props: AssetModelProps) {
  return (
    <Suspense fallback={null}>
      <LoadedAssetMesh {...props} />
    </Suspense>
  );
}
