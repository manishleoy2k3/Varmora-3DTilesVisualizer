import { getAssetById } from '@/data/assets';
import { computePolygonBounds, getEffectiveFloorPolygon, snapToGrid } from './roomGeometry';
import { CustomDesignConfig } from './types';

export interface PlacementResult {
  x: number;
  z: number;
  snappedToWall: boolean;
  hasCollision: boolean;
}

/**
 * Clamps a fixture inside the room bounds, snaps wall-mounted/plumbing items
 * flush to nearby perimeter walls, and detects AABB overlap with other fixtures.
 */
export function resolveFixturePlacement(
  targetX: number,
  targetZ: number,
  assetId: string,
  scale: number,
  design: CustomDesignConfig,
  excludeInstanceId?: string
): PlacementResult {
  const meta = getAssetById(assetId);
  const halfW = ((meta?.width ?? 0.6) * scale) / 2;
  const halfD = ((meta?.depth ?? 0.6) * scale) / 2;
  const bounds = computePolygonBounds(getEffectiveFloorPolygon(design));

  let x = snapToGrid(targetX, 0.05);
  let z = snapToGrid(targetZ, 0.05);
  let snappedToWall = false;

  // Clamp inside room walls with small margin
  const minX = bounds.minX + halfW + 0.04;
  const maxX = bounds.maxX - halfW - 0.04;
  const minZ = bounds.minY + halfD + 0.04;
  const maxZ = bounds.maxY - halfD - 0.04;

  x = Math.max(minX, Math.min(maxX, x));
  z = Math.max(minZ, Math.min(maxZ, z));

  // Snap plumbing / wall-hugging items if within 0.25m of a perimeter wall
  const shouldSnap =
    meta?.plumbingConstrained ||
    meta?.subCategory === 'commode' ||
    meta?.subCategory === 'vanity' ||
    meta?.subCategory === 'wardrobe' ||
    meta?.subCategory === 'tv_console';

  if (shouldSnap) {
    const snapDist = 0.22;
    if (Math.abs(x - minX) < snapDist) {
      x = minX;
      snappedToWall = true;
    } else if (Math.abs(maxX - x) < snapDist) {
      x = maxX;
      snappedToWall = true;
    }
    if (Math.abs(z - minZ) < snapDist) {
      z = minZ;
      snappedToWall = true;
    } else if (Math.abs(maxZ - z) < snapDist) {
      z = maxZ;
      snappedToWall = true;
    }
  }

  // Check AABB collision with other placed fixtures
  let hasCollision = false;
  for (const other of design.furniture) {
    if (other.instanceId === excludeInstanceId) continue;
    const otherMeta = getAssetById(other.assetId);
    const oHalfW = ((otherMeta?.width ?? 0.6) * other.scale) / 2;
    const oHalfD = ((otherMeta?.depth ?? 0.6) * other.scale) / 2;

    const overlapX = Math.abs(x - other.x) < halfW + oHalfW - 0.04;
    const overlapZ = Math.abs(z - other.z) < halfD + oHalfD - 0.04;
    if (overlapX && overlapZ) {
      hasCollision = true;
      break;
    }
  }

  return {
    x: Number(x.toFixed(2)),
    z: Number(z.toFixed(2)),
    snappedToWall,
    hasCollision,
  };
}
