import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ASSET_LIBRARY } from '@/data/assets';
import { getFurnitureForTemplate } from '@/data/bedroomLivingTemplates';
import { ROOM_TEMPLATES } from '@/data/rooms';
import { validateAssetMetadata, validateGlbBuffer } from '@/lib/assets/assetStore';

describe('Luxury Asset Library & Room Templates', () => {
  it('provides at least 6 bathrooms, 6 bedrooms, and 4 living room templates', () => {
    const baths = ROOM_TEMPLATES.filter((r) => r.category === 'bathroom');
    const beds = ROOM_TEMPLATES.filter((r) => r.category === 'bedroom');
    const livings = ROOM_TEMPLATES.filter((r) => r.category === 'living');
    expect(baths.length).toBeGreaterThanOrEqual(6);
    expect(beds.length).toBeGreaterThanOrEqual(6);
    expect(livings.length).toBeGreaterThanOrEqual(4);
  });

  it('has valid binary GLB files on disk for every active asset in ASSET_LIBRARY', () => {
    expect(ASSET_LIBRARY.length).toBeGreaterThanOrEqual(40);
    for (const asset of ASSET_LIBRARY) {
      const val = validateAssetMetadata(asset, true);
      expect(val.valid).toBe(true);

      const relPath = asset.assetUrl.replace(/^\//, '');
      const absPath = path.resolve(process.cwd(), 'public', relPath);
      expect(fs.existsSync(absPath)).toBe(true);

      const buf = fs.readFileSync(absPath);
      const glbCheck = validateGlbBuffer(
        buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
      );
      expect(glbCheck.valid).toBe(true);
    }
  });

  it('populates complete pre-designed furniture for every bathroom, bedroom, and living template', () => {
    for (const room of ROOM_TEMPLATES) {
      if (
        room.category === 'bathroom' ||
        room.category === 'bedroom' ||
        room.category === 'living'
      ) {
        const furniture = getFurnitureForTemplate(room.id);
        expect(furniture.length).toBeGreaterThanOrEqual(8);
        for (const item of furniture) {
          expect(ASSET_LIBRARY.some((a) => a.assetId === item.assetId)).toBe(true);
        }
      }
    }
  });
});
