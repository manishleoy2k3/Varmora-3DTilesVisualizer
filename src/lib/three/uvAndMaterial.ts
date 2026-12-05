import {
  SceneConfig,
  SurfaceConfig,
  SurfaceDefinition,
  TileArrangement,
  TileDimensionsMm,
  TileProduct,
  TileRotationDeg,
} from '@/types/scene';

export interface UvTransform {
  repeatX: number;
  repeatY: number;
  rotationRad: number;
}

/**
 * Computes real-world UV repeat counts for a tile on a physical surface.
 * Ensures accurate tile proportions without stretching.
 */
export function calculateUvTransform(
  surfaceWidthM: number,
  surfaceHeightM: number,
  dimensionsMm: TileDimensionsMm,
  rotationDeg: TileRotationDeg,
  arrangement: TileArrangement
): UvTransform {
  const safeWidthM = Math.max(0.05, dimensionsMm.width / 1000);
  const safeHeightM = Math.max(0.05, dimensionsMm.height / 1000);

  // Diagonal rotates 45deg on top of user's 0/90/180/270 step
  const baseRad = (rotationDeg * Math.PI) / 180;
  const arrangementRad = arrangement === 'diagonal' ? Math.PI / 4 : 0;
  const rotationRad = baseRad + arrangementRad;

  // Our procedural tile canvas renders a 2x2 tile grid for staggered/brick/bookmatch
  // or a 4x4 grid for herringbone so seamlessness is preserved.
  const gridFactor =
    arrangement === 'herringbone'
      ? 4
      : arrangement === 'brick' || arrangement === 'staggered' || arrangement === 'bookmatch'
        ? 2
        : 1;

  // When rotated 90 or 270 degrees, swap tile width & height relative to surface axes
  const isQuarterTurn = rotationDeg === 90 || rotationDeg === 270;
  const effectiveTileWM = isQuarterTurn ? safeHeightM : safeWidthM;
  const effectiveTileHM = isQuarterTurn ? safeWidthM : safeHeightM;

  const repeatX = surfaceWidthM / (effectiveTileWM * gridFactor);
  const repeatY = surfaceHeightM / (effectiveTileHM * gridFactor);

  return {
    repeatX: Number(repeatX.toFixed(4)),
    repeatY: Number(repeatY.toFixed(4)),
    rotationRad,
  };
}

export function isTileCompatibleWithSurface(
  tile: TileProduct,
  surface: SurfaceDefinition
): boolean {
  if (tile.application === 'both') return true;
  return tile.application === surface.compatibleApplication;
}

export function serializeSceneConfig(scene: SceneConfig): string {
  return JSON.stringify({
    ...scene,
    updatedAt: new Date().toISOString(),
  });
}

export function deserializeSceneConfig(raw: string): SceneConfig | null {
  try {
    const parsed = JSON.parse(raw) as Partial<SceneConfig>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.surfaces ||
      !parsed.lighting ||
      !parsed.roomTemplateId
    ) {
      return null;
    }
    const requiredSurfaces = [
      'floor',
      'back_wall',
      'left_wall',
      'right_wall',
      'front_wall',
      'shower_wall',
    ] as const;

    for (const key of requiredSurfaces) {
      const s = parsed.surfaces[key] as Partial<SurfaceConfig> | undefined;
      if (!s || !s.tileId || !s.dimensionsMm || !s.grout) {
        return null;
      }
    }

    return parsed as SceneConfig;
  } catch {
    return null;
  }
}
