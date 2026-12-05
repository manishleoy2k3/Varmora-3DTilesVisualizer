import { describe, expect, it } from 'vitest';
import {
  buildCustomWalkthroughShots,
  computeWallGeometry,
  createCustomRoomDesign,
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
    expect(shots).toHaveLength(6);
  });
});
