import { describe, expect, it } from 'vitest';
import { VARMORA_TILES } from '@/data/tiles';
import { applyStyleToDesign, autoFurnishRoom } from '../autoFurnish';
import { createCustomRoomDesign } from '../roomGeometry';
import { getStylesForRoomType } from '../styles';

describe('Automatic Room Furnishing & Style Presets', () => {
  it('provides valid Varmora tile IDs for every room style', () => {
    const validTileIds = new Set(VARMORA_TILES.map((t) => t.id));
    for (const roomType of ['bathroom', 'bedroom', 'living', 'kitchen'] as const) {
      const styles = getStylesForRoomType(roomType);
      expect(styles.length).toBeGreaterThanOrEqual(3);
      for (const s of styles) {
        expect(validTileIds.has(s.floorTileId)).toBe(true);
        expect(validTileIds.has(s.mainWallTileId)).toBe(true);
        expect(validTileIds.has(s.featureWallTileId)).toBe(true);
      }
    }
  });

  it('auto-furnishes a 3.6m x 3.0m x 2.8m Royal Marble bathroom with fittings & no wall overflow', () => {
    const base = createCustomRoomDesign('bathroom', 3.6, 3.0, 2.8);
    const styled = applyStyleToDesign(base, 'bath-royal-marble');

    expect(styled.styleId).toBe('bath-royal-marble');
    expect(styled.floorSurface.tileId).toBe('vrm-calacatta-oro');
    expect(styled.openings.length).toBeGreaterThanOrEqual(1);
    expect(styled.furniture.length).toBeGreaterThanOrEqual(8);

    const labels = styled.furniture.map((f) => f.label.toLowerCase());
    expect(labels.some((l) => l.includes('shower'))).toBe(true);
    expect(labels.some((l) => l.includes('vanity'))).toBe(true);
    expect(labels.some((l) => l.includes('commode'))).toBe(true);
    expect(labels.some((l) => l.includes('mirror'))).toBe(true);

    for (const item of styled.furniture) {
      expect(Math.abs(item.x)).toBeLessThanOrEqual(1.8);
      expect(Math.abs(item.z)).toBeLessThanOrEqual(1.5);
    }
  });

  it('intelligently omits oversized items in compact rooms', () => {
    const compactBath = createCustomRoomDesign('bathroom', 2.2, 2.0, 2.6);
    const items = autoFurnishRoom(compactBath, 'bath-minimalist-luxury');
    expect(items.some((i) => i.label.toLowerCase().includes('bathtub'))).toBe(false);
    expect(items.some((i) => i.label.toLowerCase().includes('commode'))).toBe(true);
  });

  it('auto-furnishes bedroom, living room, and kitchen with appropriate items', () => {
    const bed = applyStyleToDesign(
      createCustomRoomDesign('bedroom', 4.5, 4.0, 3.0),
      'bed-presidential-suite'
    );
    expect(bed.furniture.some((f) => f.label.toLowerCase().includes('bed'))).toBe(true);
    expect(bed.furniture.some((f) => f.label.toLowerCase().includes('wardrobe'))).toBe(true);

    const living = applyStyleToDesign(
      createCustomRoomDesign('living', 6.0, 4.5, 3.1),
      'living-contemporary-luxury'
    );
    expect(living.furniture.some((f) => f.label.toLowerCase().includes('sofa'))).toBe(true);
    expect(living.furniture.some((f) => f.label.toLowerCase().includes('tv console'))).toBe(true);

    const kitchen = applyStyleToDesign(
      createCustomRoomDesign('kitchen', 4.0, 3.4, 2.9),
      'kitchen-modern-culinary'
    );
    expect(kitchen.furniture.some((f) => f.assetId === 'kitchen-base-counter')).toBe(true);
    expect(kitchen.furniture.some((f) => f.assetId === 'kitchen-refrigerator')).toBe(true);
    expect(kitchen.furniture.some((f) => f.assetId === 'kitchen-island')).toBe(true);
  });
});
