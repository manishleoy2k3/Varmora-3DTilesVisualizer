import { describe, expect, it } from 'vitest';
import { ROOM_TEMPLATES } from '@/data/rooms';
import {
  HUMAN_EYE_HEIGHT_M,
  PLAYER_RADIUS_M,
  getRoomObstacles,
  getRoomViewpoints,
  getValidSpawnPoint,
  resolvePlayerCollision,
} from '../camera/RoomCollision';
import { buildWalkthroughSequence } from '../walkthrough/WalkthroughSequence';

describe('First-Person Room Collision & Navigation', () => {
  it('spawns inside every room template at human eye height', () => {
    for (const room of ROOM_TEMPLATES) {
      const [x, y, z] = getValidSpawnPoint(room.id);
      const halfW = room.dimensionsM.width / 2;
      const halfD = room.dimensionsM.depth / 2;

      expect(y).toBeCloseTo(HUMAN_EYE_HEIGHT_M, 2);
      expect(x).toBeGreaterThanOrEqual(-halfW + PLAYER_RADIUS_M - 1e-5);
      expect(x).toBeLessThanOrEqual(halfW - PLAYER_RADIUS_M + 1e-5);
      expect(z).toBeGreaterThanOrEqual(-halfD + PLAYER_RADIUS_M - 1e-5);
      expect(z).toBeLessThanOrEqual(halfD - PLAYER_RADIUS_M + 1e-5);
    }
  });

  it('prevents walking through walls and ceiling', () => {
    const [x1, y1, z1] = resolvePlayerCollision([50, 10, -50], 'modern-luxury-bathroom');
    expect(x1).toBeLessThanOrEqual(1.8 - PLAYER_RADIUS_M + 1e-5);
    expect(z1).toBeGreaterThanOrEqual(-1.5 + PLAYER_RADIUS_M - 1e-5);
    expect(y1).toBeLessThan(2.8);
  });

  it('prevents walking through vanity and shower glass obstacles', () => {
    const obstacles = getRoomObstacles('modern-luxury-bathroom');
    const vanity = obstacles.find((o) => o.id === 'vanity')!;
    expect(vanity).toBeDefined();

    // Attempt to walk directly into center of vanity
    const [rx, , rz] = resolvePlayerCollision([0.45, HUMAN_EYE_HEIGHT_M, -1.22], 'modern-luxury-bathroom');
    const insideVanity =
      rx > vanity.minX && rx < vanity.maxX && rz > vanity.minZ && rz < vanity.maxZ;
    expect(insideVanity).toBe(false);
  });

  it('provides valid collision-free viewpoints for 360° mode', () => {
    const viewpoints = getRoomViewpoints('modern-luxury-bathroom');
    expect(viewpoints.length).toBeGreaterThanOrEqual(5);
    for (const vp of viewpoints) {
      const resolved = resolvePlayerCollision(vp.position, 'modern-luxury-bathroom');
      expect(resolved[0]).toBeCloseTo(vp.position[0], 3);
      expect(resolved[2]).toBeCloseTo(vp.position[2], 3);
    }
  });
});

describe('Cinematic Walkthrough Sequence', () => {
  it('builds 8-shot spline sequence inside room bounds', () => {
    const shots = buildWalkthroughSequence('modern-luxury-bathroom');
    expect(shots).toHaveLength(8);
    expect(shots[0].title).toBe('Room Introduction');
    expect(shots[1].title).toBe('Floor Reveal');
    expect(shots[6].title).toBe('Ceiling & Lighting');
    expect(shots[7].title).toBe('Final Wide Shot');

    for (const shot of shots) {
      expect(Math.abs(shot.position[0])).toBeLessThan(1.8);
      expect(Math.abs(shot.position[2])).toBeLessThan(1.5);
      expect(shot.position[1]).toBeGreaterThan(0.9);
      expect(shot.position[1]).toBeLessThan(2.8);
    }
  });
});
