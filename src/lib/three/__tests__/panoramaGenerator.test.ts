import { describe, expect, it } from 'vitest';
import { createDefaultBathroomScene } from '@/data/tiles';
import {
  buildBathroomHotspots,
  getRoomCameraPosition,
} from '../panoramaGenerator';

describe('Panorama generator helpers', () => {
  it('returns standing eye-level camera position for bathroom template', () => {
    const pos = getRoomCameraPosition('modern-master-bathroom');
    expect(pos).toEqual([0.25, 1.55, 0.35]);
  });

  it('builds spherical hotspots for bathroom surfaces with valid lon/lat bounds', () => {
    const scene = createDefaultBathroomScene();
    const camPos = getRoomCameraPosition(scene.roomTemplateId);
    const hotspots = buildBathroomHotspots(scene, camPos);

    expect(hotspots.length).toBeGreaterThanOrEqual(5);
    for (const h of hotspots) {
      expect(h.lon).toBeGreaterThanOrEqual(-180);
      expect(h.lon).toBeLessThanOrEqual(180);
      expect(h.lat).toBeGreaterThanOrEqual(-80);
      expect(h.lat).toBeLessThanOrEqual(80);
      expect(h.productCode).toBeTruthy();
    }
  });
});
