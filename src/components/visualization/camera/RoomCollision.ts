import { getRoomTemplateById } from '@/data/rooms';

export interface AABB2D {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface RoomViewpoint {
  id: string;
  label: string;
  position: [number, number, number];
  lookAt: [number, number, number];
}

export const HUMAN_EYE_HEIGHT_M = 1.65;
export const PLAYER_RADIUS_M = 0.28;

/**
 * Returns solid 2D floor-footprint obstacles (in world meters) for each room template
 * so first-person navigation and walkthroughs never clip through fixtures or furniture.
 */
export function getRoomObstacles(roomTemplateId: string): AABB2D[] {
  const template = getRoomTemplateById(roomTemplateId);
  const W = template.dimensionsM.width;
  const D = template.dimensionsM.depth;

  switch (roomTemplateId) {
    case 'royal-marble-spa':
    case 'contemporary-luxury-bathroom':
    case 'italian-stone-luxury':
    case 'dark-royal-bathroom':
    case 'presidential-suite-bathroom': {
      const halfW = W / 2;
      const halfD = D / 2;
      return [
        // Frameless glass partition
        { id: 'shower_glass', minX: -halfW + 1.34, maxX: -halfW + 1.42, minZ: -halfD, maxZ: -halfD + 1.15 },
        // Freestanding bathtub along left wall
        { id: 'bathtub', minX: -halfW + 0.15, maxX: -halfW + 1.12, minZ: -0.52, maxZ: 1.24 },
        // Double floating vanity
        { id: 'vanity', minX: -0.62, maxX: 1.22, minZ: -halfD, maxZ: -halfD + 0.56 },
        // Wall-hung commode
        { id: 'commode', minX: halfW - 0.74, maxX: halfW - 0.22, minZ: -halfD, maxZ: -halfD + 0.58 },
        // Teak spa bench
        { id: 'spa_bench', minX: halfW - 1.0, maxX: halfW - 0.3, minZ: halfD - 0.75, maxZ: halfD - 0.18 },
      ];
    }

    case 'premium-compact-bathroom': {
      const halfW = W / 2;
      const halfD = D / 2;
      return [
        { id: 'shower_glass', minX: -halfW + 1.11, maxX: -halfW + 1.19, minZ: -halfD, maxZ: -halfD + 1.15 },
        { id: 'vanity', minX: -0.3, maxX: 0.8, minZ: -halfD, maxZ: -halfD + 0.54 },
        { id: 'commode', minX: halfW - 0.68, maxX: halfW - 0.18, minZ: -halfD, maxZ: -halfD + 0.58 },
      ];
    }

    case 'modern-luxury-bathroom':
      return [
        // Walk-in shower frameless glass partition (open at front z > -0.40 so user can walk inside)
        { id: 'shower_glass', minX: -0.34, maxX: -0.26, minZ: -D / 2, maxZ: -0.40 },
        // Floating walnut vanity + vessel sink
        { id: 'vanity', minX: -0.16, maxX: 1.06, minZ: -D / 2, maxZ: -D / 2 + 0.56 },
        // Wall-hung ceramic toilet
        { id: 'toilet', minX: 1.16, maxX: 1.62, minZ: -D / 2, maxZ: -D / 2 + 0.60 },
      ];

    case 'minimalist-spa-bathroom':
      return [
        // Freestanding oval soaking tub
        { id: 'soaking_tub', minX: -0.84, maxX: 0.14, minZ: -D / 2 + 0.16, maxZ: -D / 2 + 1.14 },
        // Teak spa bench
        { id: 'spa_bench', minX: 0.48, maxX: 1.42, minZ: -D / 2 + 0.34, maxZ: -D / 2 + 0.76 },
      ];

    case 'presidential-suite-bedroom':
    case 'contemporary-luxury-bedroom':
    case 'minimalist-elegance-bedroom':
    case 'dark-royal-bedroom':
    case 'walkin-wardrobe-bedroom':
    case 'grand-luxury-bedroom': {
      const halfW = W / 2;
      const halfD = D / 2;
      return [
        { id: 'king_bed', minX: -1.05, maxX: 1.05, minZ: -halfD, maxZ: -halfD + 2.2 },
        { id: 'nightstand_left', minX: -2.02, maxX: -1.42, minZ: -halfD, maxZ: -halfD + 0.56 },
        { id: 'nightstand_right', minX: 1.42, maxX: 2.02, minZ: -halfD, maxZ: -halfD + 0.56 },
        { id: 'wardrobe', minX: halfW - 0.68, maxX: halfW, minZ: -1.65, maxZ: 0.55 },
      ];
    }

    case 'presidential-living-room':
    case 'contemporary-living-room':
    case 'italian-royal-living':
    case 'modern-minimalist-living': {
      const halfD = D / 2;
      return [
        { id: 'tv_console', minX: -1.25, maxX: 1.25, minZ: -halfD, maxZ: -halfD + 0.52 },
        { id: 'coffee_table', minX: -0.68, maxX: 0.68, minZ: -0.54, maxZ: 0.24 },
        { id: 'sofa', minX: -1.45, maxX: 1.45, minZ: 0.55, maxZ: 1.55 },
      ];
    }

    case 'modern-living-room':
      return [
        // Sofa
        { id: 'sofa', minX: -1.26, maxX: 1.26, minZ: D * 0.18 - 0.48, maxZ: D * 0.18 + 0.48 },
        // Coffee table
        { id: 'coffee_table', minX: -0.64, maxX: 0.64, minZ: -0.71, maxZ: 0.01 },
        // TV console
        { id: 'tv_console', minX: -1.12, maxX: 1.12, minZ: -D / 2, maxZ: -D / 2 + 0.48 },
      ];

    case 'modern-kitchen':
      return [
        // Back counter
        { id: 'back_counter', minX: -1.85, maxX: 1.85, minZ: -D / 2, maxZ: -D / 2 + 0.70 },
        // Center island
        { id: 'kitchen_island', minX: -0.96, maxX: 0.96, minZ: -0.04, maxZ: 0.94 },
      ];

    case 'master-bedroom':
      return [
        // King bed
        { id: 'king_bed', minX: -1.0, maxX: 1.0, minZ: -D / 2 + 0.06, maxZ: -D / 2 + 2.24 },
        // Left & right nightstands
        { id: 'nightstand_left', minX: -1.58, maxX: -1.06, minZ: -D / 2 + 0.05, maxZ: -D / 2 + 0.52 },
        { id: 'nightstand_right', minX: 1.06, maxX: 1.58, minZ: -D / 2 + 0.05, maxZ: -D / 2 + 0.52 },
      ];

    case 'commercial-lobby':
      return [
        // Reception desk
        { id: 'reception_desk', minX: -1.25, maxX: 1.25, minZ: -D / 2 + 0.85, maxZ: -D / 2 + 1.65 },
        // Lounge armchairs
        { id: 'armchair_left', minX: -2.05, maxX: -1.25, minZ: 0.30, maxZ: 1.10 },
        { id: 'armchair_right', minX: 1.25, maxX: 2.05, minZ: 0.30, maxZ: 1.10 },
      ];

    default:
      return [];
  }
}

/**
 * Resolves 2D circle-vs-room-bounds and circle-vs-AABB obstacle collisions
 * so the player smoothly slides along walls and furniture without clipping.
 */
export function resolvePlayerCollision(
  nextPos: [number, number, number],
  roomTemplateId: string,
  playerRadius: number = PLAYER_RADIUS_M
): [number, number, number] {
  const template = getRoomTemplateById(roomTemplateId);
  const halfW = template.dimensionsM.width / 2;
  const halfD = template.dimensionsM.depth / 2;
  const maxY = template.dimensionsM.height - 0.25;

  let x = Math.max(-halfW + playerRadius, Math.min(halfW - playerRadius, nextPos[0]));
  const y = Math.max(1.2, Math.min(maxY, nextPos[1]));
  let z = Math.max(-halfD + playerRadius, Math.min(halfD - playerRadius, nextPos[2]));

  const obstacles = getRoomObstacles(roomTemplateId);

  // Two-pass circle-AABB push-out for clean corner sliding
  for (let pass = 0; pass < 2; pass++) {
    for (const box of obstacles) {
      const closestX = Math.max(box.minX, Math.min(x, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
      const dx = x - closestX;
      const dz = z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < playerRadius * playerRadius) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const overlap = playerRadius - dist;
          x += (dx / dist) * overlap;
          z += (dz / dist) * overlap;
        } else {
          // Center is inside AABB: push out along nearest edge that stays within room walls
          const minRoomX = -halfW + playerRadius;
          const maxRoomX = halfW - playerRadius;
          const minRoomZ = -halfD + playerRadius;
          const maxRoomZ = halfD - playerRadius;

          const rawCandidates: { axis: 'x' | 'z'; val: number; dist: number }[] = [
            { axis: 'x', val: box.minX - playerRadius, dist: Math.abs(x - (box.minX - playerRadius)) },
            { axis: 'x', val: box.maxX + playerRadius, dist: Math.abs(box.maxX + playerRadius - x) },
            { axis: 'z', val: box.minZ - playerRadius, dist: Math.abs(z - (box.minZ - playerRadius)) },
            { axis: 'z', val: box.maxZ + playerRadius, dist: Math.abs(box.maxZ + playerRadius - z) },
          ];
          const candidates = rawCandidates.filter((c) =>
            c.axis === 'x'
              ? c.val >= minRoomX - 1e-4 && c.val <= maxRoomX + 1e-4
              : c.val >= minRoomZ - 1e-4 && c.val <= maxRoomZ + 1e-4
          );

          if (candidates.length > 0) {
            candidates.sort((a, b) => a.dist - b.dist);
            const best = candidates[0];
            if (best.axis === 'x') x = best.val;
            else z = best.val;
          }
        }

        // Re-clamp to outer room walls after obstacle push-out
        x = Math.max(-halfW + playerRadius, Math.min(halfW - playerRadius, x));
        z = Math.max(-halfD + playerRadius, Math.min(halfD - playerRadius, z));
      }
    }
  }

  return [x, y, z];
}

/**
 * Returns a guaranteed collision-free starting standing position inside the room.
 */
export function getValidSpawnPoint(roomTemplateId: string): [number, number, number] {
  const template = getRoomTemplateById(roomTemplateId);
  const [ex, , ez] = template.cameraEye;
  return resolvePlayerCollision([ex, HUMAN_EYE_HEIGHT_M, ez], roomTemplateId);
}

/**
 * Returns curated standing viewpoints inside the room for 360° View and quick navigation.
 */
export function getRoomViewpoints(roomTemplateId: string): RoomViewpoint[] {
  const template = getRoomTemplateById(roomTemplateId);
  const { width: W, depth: D } = template.dimensionsM;

  if (template.category === 'bathroom') {
    return [
      {
        id: 'center',
        label: 'Centre of Bathroom',
        position: resolvePlayerCollision([0.25, HUMAN_EYE_HEIGHT_M, 0.55], roomTemplateId),
        lookAt: [0.15, 1.35, -D / 2],
      },
      {
        id: 'entrance',
        label: 'Entrance View',
        position: resolvePlayerCollision([W / 2 - 0.55, HUMAN_EYE_HEIGHT_M, D * 0.25], roomTemplateId),
        lookAt: [-0.7, 1.3, -0.5],
      },
      {
        id: 'vanity',
        label: 'Double Vanity',
        position: resolvePlayerCollision([0.3, HUMAN_EYE_HEIGHT_M, -0.35], roomTemplateId),
        lookAt: [0.3, 1.4, -D / 2],
      },
      {
        id: 'bathtub',
        label: 'Freestanding Tub',
        position: resolvePlayerCollision([0.2, HUMAN_EYE_HEIGHT_M, 0.35], roomTemplateId),
        lookAt: [-W / 2 + 0.65, 0.55, 0.35],
      },
      {
        id: 'shower',
        label: 'Rainfall Shower',
        position: resolvePlayerCollision([-W / 2 + 0.72, HUMAN_EYE_HEIGHT_M, -0.2], roomTemplateId),
        lookAt: [-W / 2 + 0.72, 1.4, -D / 2],
      },
    ];
  }

  // Generic viewpoints for all other room templates
  return [
    {
      id: 'center',
      label: 'Centre of Room',
      position: resolvePlayerCollision([0, HUMAN_EYE_HEIGHT_M, 0.35], roomTemplateId),
      lookAt: [0, 1.35, -D / 2],
    },
    {
      id: 'entrance',
      label: 'Entrance',
      position: resolvePlayerCollision([W / 2 - 0.65, HUMAN_EYE_HEIGHT_M, D * 0.22], roomTemplateId),
      lookAt: [-0.4, 1.35, -0.6],
    },
    {
      id: 'feature_wall',
      label: 'Near Feature Wall',
      position: resolvePlayerCollision([0, HUMAN_EYE_HEIGHT_M, -D * 0.12], roomTemplateId),
      lookAt: [0, 1.4, -D / 2],
    },
    {
      id: 'left_side',
      label: 'Left Side',
      position: resolvePlayerCollision([-W * 0.25, HUMAN_EYE_HEIGHT_M, 0.1], roomTemplateId),
      lookAt: [-W / 2, 1.35, 0],
    },
  ];
}
