import { describe, expect, it } from 'vitest';
import { resolveFixturePlacement } from '../collision';
import {
  buildCustomWalkthroughShots,
  computeWallGeometry,
  convertDesignToShape,
  createCustomRoomDesign,
  formatLength,
  getDefaultOpeningSpec,
  resizePerimeterWalls,
  splitWallWithOpenings,
} from '../roomGeometry';
import { CustomOpening } from '../types';

describe('Custom Design Module Geometry & Workflow', () => {
  it('creates a 3.6m x 3.0m bathroom with 4 perimeter walls and independent moduleType', () => {
    const design = createCustomRoomDesign('bathroom', 3.6, 3.0, 2.9, 'Master Bath');
    expect(design.moduleType).toBe('custom_design');
    expect(design.widthM).toBe(3.6);
    expect(design.depthM).toBe(3.0);
    expect(design.walls).toHaveLength(4);
    expect(design.floorSurface.tileId).toBeTruthy();

    const north = design.walls.find((w) => w.id === 'wall-north')!;
    expect(computeWallGeometry(north).lengthM).toBeCloseTo(3.6, 5);
    const east = design.walls.find((w) => w.id === 'wall-east')!;
    expect(computeWallGeometry(east).lengthM).toBeCloseTo(3.0, 5);
  });

  it('splits walls cleanly around doors and windows for 3D generation', () => {
    const design = createCustomRoomDesign('bathroom', 3.6, 3.0, 2.9);
    const north = design.walls.find((w) => w.id === 'wall-north')!;

    const openings: CustomOpening[] = [
      {
        id: 'door-1',
        type: 'door',
        wallId: 'wall-north',
        offsetAlongWallM: 0.9,
        widthM: 0.9,
        heightM: 2.1,
        sillHeightM: 0,
      },
      {
        id: 'win-1',
        type: 'window',
        wallId: 'wall-north',
        offsetAlongWallM: 2.6,
        widthM: 1.0,
        heightM: 1.0,
        sillHeightM: 1.0,
      },
    ];

    const segments = splitWallWithOpenings(north, openings);
    // Should have: left solid, door lintel, middle solid, window sill, window lintel, right solid
    expect(segments.length).toBe(6);
    expect(segments.some((s) => s.id.includes('lintel-door-1'))).toBe(true);
    expect(segments.some((s) => s.id.includes('sill-win-1'))).toBe(true);
    expect(segments.some((s) => s.id.includes('lintel-win-1'))).toBe(true);
  });

  it('resizes perimeter walls while preserving custom partition walls and walkthrough shots', () => {
    const design = createCustomRoomDesign('bathroom', 3.6, 3.0, 2.9);
    const withPartition = {
      ...design,
      walls: [
        ...design.walls,
        {
          ...design.walls[0],
          id: 'partition-1',
          label: 'Shower Partition',
          x1: -0.5,
          y1: -1.5,
          x2: -0.5,
          y2: -0.2,
          isPartition: true,
        },
      ],
    };

    const resized = resizePerimeterWalls(withPartition, 4.2, 3.4, 3.0);
    expect(resized.widthM).toBe(4.2);
    expect(resized.depthM).toBe(3.4);
    expect(resized.walls).toHaveLength(5);
    expect(resized.walls.find((w) => w.id === 'partition-1')).toBeDefined();

    const shots = buildCustomWalkthroughShots(resized);
    expect(shots).toHaveLength(8);
  });

  it('converts room shape to L-shape polygon with 6 perimeter walls and formats imperial units', () => {
    const design = createCustomRoomDesign('bathroom', 3.6, 3.0, 2.9);
    const lShape = convertDesignToShape(design, 'l_shape');
    expect(lShape.roomShape).toBe('l_shape');
    expect(lShape.floorPolygon).toHaveLength(6);
    expect(lShape.walls).toHaveLength(6);

    expect(formatLength(3.6, 'm')).toBe('3.60 m');
    expect(formatLength(3.048, 'ft')).toBe(`10' 0"`);

    expect(getDefaultOpeningSpec('double_door').widthM).toBe(1.5);
    expect(getDefaultOpeningSpec('floor_to_ceiling_window').sillHeightM).toBe(0.05);
  });

  it('clamps fixtures inside room bounds, snaps plumbing to walls, and detects collisions', () => {
    const design = createCustomRoomDesign('bathroom', 3.6, 3.0, 2.9);
    // Out-of-bounds placement near North wall should clamp and snap
    const placed = resolveFixturePlacement(0, -1.48, 'bath-commode-wall-hung', 1, design);
    expect(placed.z).toBeGreaterThan(-1.5);
    expect(placed.snappedToWall).toBe(true);
    expect(placed.hasCollision).toBe(false);

    // Placing another fixture at the exact same spot should report collision
    const designWithCommode = {
      ...design,
      furniture: [
        {
          instanceId: 'c1',
          assetId: 'bath-commode-wall-hung',
          label: 'Wall-Hung Commode',
          x: placed.x,
          z: placed.z,
          rotationYDeg: 0,
          scale: 1,
          variants: {},
        },
      ],
    };
    const overlapping = resolveFixturePlacement(
      placed.x,
      placed.z,
      'bath-vanity-double-fluted',
      1,
      designWithCommode
    );
    expect(overlapping.hasCollision).toBe(true);
  });
});
