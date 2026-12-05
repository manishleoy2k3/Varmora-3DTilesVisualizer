import {
  DimensionUnit,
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
  offsetX: number;
  offsetY: number;
}

export interface TileCuttingSummary {
  surfaceAreaSqM: number;
  surfaceAreaSqFt: number;
  effectiveTileWidthMm: number;
  effectiveTileHeightMm: number;
  fullColumns: number;
  fullRows: number;
  totalTilesRequired: number;
  cutPiecesCount: number;
  edgeCutWidthMm: number;
  edgeCutHeightMm: number;
  estimatedWastePct: number;
}

const UNIT_TO_MM: Record<DimensionUnit, number> = {
  mm: 1,
  cm: 10,
  in: 25.4,
  ft: 304.8,
};

export function convertUnitToMm(value: number, unit: DimensionUnit): number {
  if (!Number.isFinite(value) || value <= 0) return 50;
  return Math.round(value * UNIT_TO_MM[unit]);
}

export function convertMmToUnit(mm: number, unit: DimensionUnit): number {
  const converted = mm / UNIT_TO_MM[unit];
  return unit === 'mm' ? Math.round(converted) : Number(converted.toFixed(2));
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
  arrangement: TileArrangement,
  offsetX = 0,
  offsetY = 0
): UvTransform {
  const safeWidthM = Math.max(0.05, dimensionsMm.width / 1000);
  const safeHeightM = Math.max(0.05, dimensionsMm.height / 1000);

  // Diagonal rotates 45deg on top of user's 0/90/180/270 step
  const baseRad = (rotationDeg * Math.PI) / 180;
  const arrangementRad = arrangement === 'diagonal' ? Math.PI / 4 : 0;
  const rotationRad = baseRad + arrangementRad;

  // Our procedural tile canvas renders a 2x2 tile grid for staggered/brick/bookmatch/chevron
  // or a 4x4 grid for herringbone so seamlessness is preserved.
  const gridFactor =
    arrangement === 'herringbone'
      ? 4
      : arrangement === 'brick' ||
          arrangement === 'staggered' ||
          arrangement === 'bookmatch' ||
          arrangement === 'chevron'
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
    offsetX: Number((offsetX || 0).toFixed(4)),
    offsetY: Number((offsetY || 0).toFixed(4)),
  };
}

/**
 * Computes visual tile cutting & edge-piece layout metrics for a surface.
 * Note: Visual simulation only — not a replacement for contractor fabrication measurements.
 */
export function calculateTileCuttingSummary(
  surfaceWidthM: number,
  surfaceHeightM: number,
  dimensionsMm: TileDimensionsMm,
  rotationDeg: TileRotationDeg,
  groutThicknessMm = 2
): TileCuttingSummary {
  const isQuarterTurn = rotationDeg === 90 || rotationDeg === 270;
  const effW = Math.max(50, isQuarterTurn ? dimensionsMm.height : dimensionsMm.width);
  const effH = Math.max(50, isQuarterTurn ? dimensionsMm.width : dimensionsMm.height);

  const surfaceWMm = surfaceWidthM * 1000;
  const surfaceHMm = surfaceHeightM * 1000;
  const pitchW = effW + Math.max(0, groutThicknessMm);
  const pitchH = effH + Math.max(0, groutThicknessMm);

  const exactCols = surfaceWMm / pitchW;
  const exactRows = surfaceHMm / pitchH;
  const fullColumns = Math.floor(exactCols);
  const fullRows = Math.floor(exactRows);

  const remW = surfaceWMm - fullColumns * pitchW;
  const remH = surfaceHMm - fullRows * pitchH;
  const hasCutCol = remW > 1;
  const hasCutRow = remH > 1;

  const totalCols = fullColumns + (hasCutCol ? 1 : 0);
  const totalRows = fullRows + (hasCutRow ? 1 : 0);
  const totalTilesRequired = totalCols * totalRows;
  const fullTiles = fullColumns * fullRows;
  const cutPiecesCount = Math.max(0, totalTilesRequired - fullTiles);

  const surfaceAreaSqM = Number((surfaceWidthM * surfaceHeightM).toFixed(2));
  const surfaceAreaSqFt = Number((surfaceAreaSqM * 10.7639).toFixed(1));
  const tileAreaSqM = (effW / 1000) * (effH / 1000);
  const orderedAreaSqM = totalTilesRequired * tileAreaSqM;
  const wastePct =
    orderedAreaSqM > 0
      ? Math.max(0, Math.round(((orderedAreaSqM - surfaceAreaSqM) / orderedAreaSqM) * 100))
      : 0;

  return {
    surfaceAreaSqM,
    surfaceAreaSqFt,
    effectiveTileWidthMm: effW,
    effectiveTileHeightMm: effH,
    fullColumns,
    fullRows,
    totalTilesRequired,
    cutPiecesCount,
    edgeCutWidthMm: hasCutCol ? Math.round(remW) : 0,
    edgeCutHeightMm: hasCutRow ? Math.round(remH) : 0,
    estimatedWastePct: wastePct,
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
