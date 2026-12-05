import { describe, expect, it } from 'vitest';
import { AMBIANCE_PRESETS } from '@/data/ambiances';
import { ROOM_TEMPLATES } from '@/data/rooms';
import {
  BATHROOM_SURFACES,
  createDefaultBathroomScene,
  getFinishMaterialDefaults,
  VARMORA_TILES,
} from '@/data/tiles';
import {
  calculateTileCuttingSummary,
  calculateUvTransform,
  convertMmToUnit,
  convertUnitToMm,
  deserializeSceneConfig,
  isTileCompatibleWithSurface,
  serializeSceneConfig,
} from '@/lib/three/uvAndMaterial';

describe('UV scaling and rotation', () => {
  it('computes exact real-world repeat counts for 600x1200mm on a 3.6m x 3.0m floor', () => {
    const uv = calculateUvTransform(3.6, 3.0, { width: 600, height: 1200 }, 0, 'straight');
    expect(uv.repeatX).toBe(6);
    expect(uv.repeatY).toBe(2.5);
    expect(uv.rotationRad).toBe(0);
  });

  it('swaps effective tile dimensions when rotated 90 or 270 degrees', () => {
    const uv90 = calculateUvTransform(3.6, 3.0, { width: 600, height: 1200 }, 90, 'straight');
    expect(uv90.repeatX).toBe(3);
    expect(uv90.repeatY).toBe(5);
    expect(uv90.rotationRad).toBeCloseTo(Math.PI / 2);

    const uv270 = calculateUvTransform(3.6, 3.0, { width: 600, height: 1200 }, 270, 'straight');
    expect(uv270.repeatX).toBe(3);
    expect(uv270.repeatY).toBe(5);
  });

  it('accounts for 2x2 grid factor in brick/staggered and 45deg in diagonal', () => {
    const brick = calculateUvTransform(3.6, 3.0, { width: 600, height: 600 }, 0, 'brick');
    expect(brick.repeatX).toBe(3);
    expect(brick.repeatY).toBe(2.5);

    const diag = calculateUvTransform(3.6, 3.0, { width: 600, height: 600 }, 0, 'diagonal');
    expect(diag.rotationRad).toBeCloseTo(Math.PI / 4);
  });
});

describe('Tile compatibility and material defaults', () => {
  it('checks floor vs wall application compatibility', () => {
    const floorSurface = BATHROOM_SURFACES.find((s) => s.id === 'floor')!;
    const wallSurface = BATHROOM_SURFACES.find((s) => s.id === 'back_wall')!;
    const floorOnlyTile = VARMORA_TILES.find((t) => t.application === 'floor')!;
    const wallOnlyTile = VARMORA_TILES.find((t) => t.application === 'wall')!;
    const bothTile = VARMORA_TILES.find((t) => t.application === 'both')!;

    expect(isTileCompatibleWithSurface(floorOnlyTile, floorSurface)).toBe(true);
    expect(isTileCompatibleWithSurface(floorOnlyTile, wallSurface)).toBe(false);
    expect(isTileCompatibleWithSurface(wallOnlyTile, wallSurface)).toBe(true);
    expect(isTileCompatibleWithSurface(wallOnlyTile, floorSurface)).toBe(false);
    expect(isTileCompatibleWithSurface(bothTile, floorSurface)).toBe(true);
    expect(isTileCompatibleWithSurface(bothTile, wallSurface)).toBe(true);
  });

  it('returns distinct roughness and clearcoat for glossy vs super_matt', () => {
    const highGloss = getFinishMaterialDefaults('high_gloss');
    const superMatt = getFinishMaterialDefaults('super_matt');
    expect(highGloss.roughness).toBeLessThan(0.15);
    expect(highGloss.clearcoat).toBeGreaterThan(0.8);
    expect(superMatt.roughness).toBeGreaterThan(0.75);
    expect(superMatt.clearcoat).toBe(0);
  });
});

describe('Scene serialization and restoration', () => {
  it('round-trips canonical scene JSON accurately', () => {
    const scene = createDefaultBathroomScene();
    scene.surfaces.floor.tileId = 'vrm-venetian-terrazzo';
    scene.surfaces.floor.rotationDeg = 90;
    scene.surfaces.floor.grout.thicknessMm = 4;

    const json = serializeSceneConfig(scene);
    const restored = deserializeSceneConfig(json);

    expect(restored).not.toBeNull();
    expect(restored?.surfaces.floor.tileId).toBe('vrm-venetian-terrazzo');
    expect(restored?.surfaces.floor.rotationDeg).toBe(90);
    expect(restored?.surfaces.floor.grout.thicknessMm).toBe(4);
  });

  it('returns null for malformed scene payloads', () => {
    expect(deserializeSceneConfig('not-json')).toBeNull();
    expect(deserializeSceneConfig(JSON.stringify({ foo: 'bar' }))).toBeNull();
  });
});

describe('Unit conversion, chevron UV, cutting simulation & room/ambiance presets', () => {
  it('converts between mm, cm, inches, and feet accurately', () => {
    expect(convertUnitToMm(60, 'cm')).toBe(600);
    expect(convertUnitToMm(24, 'in')).toBe(610);
    expect(convertUnitToMm(2, 'ft')).toBe(610);
    expect(convertMmToUnit(1200, 'cm')).toBe(120);
    expect(convertMmToUnit(609.6, 'ft')).toBe(2);
  });

  it('computes chevron UV grid factor and cutting summary', () => {
    const chevron = calculateUvTransform(4.0, 3.0, { width: 500, height: 500 }, 0, 'chevron');
    expect(chevron.repeatX).toBe(4);
    expect(chevron.repeatY).toBe(3);

    const cut = calculateTileCuttingSummary(3.6, 3.0, { width: 600, height: 600 }, 0, 0);
    expect(cut.fullColumns).toBe(6);
    expect(cut.fullRows).toBe(5);
    expect(cut.totalTilesRequired).toBe(30);
    expect(cut.cutPiecesCount).toBe(0);

    const cutWithRem = calculateTileCuttingSummary(3.8, 3.0, { width: 600, height: 600 }, 0, 0);
    expect(cutWithRem.fullColumns).toBe(6);
    expect(cutWithRem.edgeCutWidthMm).toBe(200);
    expect(cutWithRem.cutPiecesCount).toBe(5);
  });

  it('provides 6 distinct 3D room templates and 6 ambiance presets', () => {
    expect(ROOM_TEMPLATES.length).toBeGreaterThanOrEqual(6);
    expect(AMBIANCE_PRESETS.length).toBeGreaterThanOrEqual(6);
  });
});
