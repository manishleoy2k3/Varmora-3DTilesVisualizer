import { getFinishMaterialDefaults, VARMORA_TILES } from '@/data/tiles';
import {
  CustomDesignConfig,
  CustomOpening,
  CustomRoomType,
  CustomSurfaceConfig,
  CustomWall,
  MeasurementUnit,
  OpeningType,
  Point2D,
} from './types';

export interface WallSegmentRect {
  id: string;
  localCenterX: number;
  centerY: number;
  widthM: number;
  heightM: number;
}

export function snapToGrid(value: number, step = 0.05): number {
  return Math.round(value / step) * step;
}

export function formatLength(meters: number, unit: MeasurementUnit = 'm'): string {
  if (unit === 'ft') {
    const totalInches = meters * 39.3701;
    const feet = Math.floor(totalInches / 12);
    const inches = Math.round(totalInches % 12);
    return inches === 12 ? `${feet + 1}' 0"` : `${feet}' ${inches}"`;
  }
  return `${meters.toFixed(2)} m`;
}

export function metersToDisplayUnit(meters: number, unit: MeasurementUnit): number {
  return unit === 'ft' ? Number((meters * 3.28084).toFixed(2)) : Number(meters.toFixed(2));
}

export function displayUnitToMeters(value: number, unit: MeasurementUnit): number {
  return unit === 'ft' ? value / 3.28084 : value;
}

export function isDoorLikeOpening(type: OpeningType): boolean {
  return (
    type === 'door' ||
    type === 'single_door' ||
    type === 'double_door' ||
    type === 'sliding_door' ||
    type === 'open_archway'
  );
}

export function getDefaultOpeningSpec(type: OpeningType): {
  widthM: number;
  heightM: number;
  sillHeightM: number;
} {
  switch (type) {
    case 'double_door':
      return { widthM: 1.5, heightM: 2.1, sillHeightM: 0 };
    case 'sliding_door':
      return { widthM: 1.8, heightM: 2.15, sillHeightM: 0 };
    case 'floor_to_ceiling_window':
      return { widthM: 1.8, heightM: 2.5, sillHeightM: 0.05 };
    case 'glass_partition':
      return { widthM: 1.4, heightM: 2.2, sillHeightM: 0 };
    case 'open_archway':
      return { widthM: 1.2, heightM: 2.2, sillHeightM: 0 };
    case 'window':
      return { widthM: 1.2, heightM: 1.1, sillHeightM: 1.0 };
    case 'single_door':
    case 'door':
    default:
      return { widthM: 0.9, heightM: 2.1, sillHeightM: 0 };
  }
}

export function createDefaultSurfaceConfig(
  tileId?: string,
  application: 'floor' | 'wall' = 'wall'
): CustomSurfaceConfig {
  const fallback =
    application === 'floor'
      ? VARMORA_TILES.find((t) => t.application === 'floor' || t.application === 'both') ??
        VARMORA_TILES[0]
      : VARMORA_TILES.find((t) => t.application === 'wall' || t.application === 'both') ??
        VARMORA_TILES[0];

  const tile = (tileId ? VARMORA_TILES.find((t) => t.id === tileId) : undefined) ?? fallback;

  return {
    tileId: tile.id,
    dimensionsMm: { ...tile.defaultDimensionsMm },
    arrangement: 'straight',
    rotationDeg: 0,
    grout: {
      color: '#d4cfc7',
      thicknessMm: 2,
      visible: true,
    },
    finish: tile.finish,
    material: getFinishMaterialDefaults(tile.finish),
    offsetX: 0,
    offsetY: 0,
  };
}

export function getDefaultRoomDimensions(roomType: CustomRoomType): {
  widthM: number;
  depthM: number;
  heightM: number;
} {
  switch (roomType) {
    case 'bathroom':
      return { widthM: 3.6, depthM: 3.0, heightM: 2.9 };
    case 'bedroom':
      return { widthM: 4.5, depthM: 4.0, heightM: 3.0 };
    case 'living':
      return { widthM: 6.0, depthM: 4.5, heightM: 3.1 };
    case 'kitchen':
      return { widthM: 4.0, depthM: 3.4, heightM: 2.9 };
  }
}

export function buildRectanglePolygon(widthM: number, depthM: number): Point2D[] {
  const hw = widthM / 2;
  const hd = depthM / 2;
  return [
    { x: -hw, y: -hd },
    { x: hw, y: -hd },
    { x: hw, y: hd },
    { x: -hw, y: hd },
  ];
}

export function buildLShapePolygon(widthM: number, depthM: number): Point2D[] {
  const hw = widthM / 2;
  const hd = depthM / 2;
  const cutX = snapToGrid(hw * 0.15, 0.05);
  const cutY = snapToGrid(hd * 0.1, 0.05);
  return [
    { x: -hw, y: -hd },
    { x: hw, y: -hd },
    { x: hw, y: cutY },
    { x: cutX, y: cutY },
    { x: cutX, y: hd },
    { x: -hw, y: hd },
  ];
}

export function buildWallsFromPolygon(
  polygon: Point2D[],
  heightM: number,
  wallTileId?: string
): CustomWall[] {
  const surface = createDefaultSurfaceConfig(wallTileId, 'wall');
  return polygon.map((pt, idx) => {
    const next = polygon[(idx + 1) % polygon.length];
    return {
      id: `wall-poly-${idx + 1}`,
      label: `Wall ${idx + 1}`,
      x1: pt.x,
      y1: pt.y,
      x2: next.x,
      y2: next.y,
      thicknessM: 0.14,
      heightM,
      isPartition: false,
      surfaceConfig: { ...surface },
    };
  });
}

export function computePolygonBounds(polygon: Point2D[]): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  widthM: number;
  depthM: number;
} {
  if (polygon.length === 0) {
    return { minX: -1.8, maxX: 1.8, minY: -1.5, maxY: 1.5, widthM: 3.6, depthM: 3.0 };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of polygon) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  return {
    minX,
    maxX,
    minY,
    maxY,
    widthM: Math.max(0.5, maxX - minX),
    depthM: Math.max(0.5, maxY - minY),
  };
}

export function getEffectiveFloorPolygon(design: CustomDesignConfig): Point2D[] {
  if (design.floorPolygon && design.floorPolygon.length >= 3) {
    return design.floorPolygon;
  }
  return buildRectanglePolygon(design.widthM, design.depthM);
}

export function createCustomRoomDesign(
  roomType: CustomRoomType = 'bathroom',
  widthM?: number,
  depthM?: number,
  heightM?: number,
  name?: string
): CustomDesignConfig {
  const defaults = getDefaultRoomDimensions(roomType);
  const W = Math.max(1.8, Math.min(16, widthM ?? defaults.widthM));
  const D = Math.max(1.8, Math.min(16, depthM ?? defaults.depthM));
  const H = Math.max(2.2, Math.min(5, heightM ?? defaults.heightM));

  const halfW = W / 2;
  const halfD = D / 2;

  const floorTileId =
    roomType === 'bedroom'
      ? 'varmora-oak-plank'
      : roomType === 'living'
        ? 'varmora-calacatta-gold'
        : 'varmora-pietra-grey';
  const wallTileId =
    roomType === 'bathroom'
      ? 'varmora-statuario-venato'
      : roomType === 'kitchen'
        ? 'varmora-fluted-ivory'
        : 'varmora-travertine-sand';

  const walls: CustomWall[] = [
    {
      id: 'wall-north',
      label: 'North Wall (Back)',
      x1: -halfW,
      y1: -halfD,
      x2: halfW,
      y2: -halfD,
      thicknessM: 0.14,
      heightM: H,
      isPartition: false,
      surfaceConfig: createDefaultSurfaceConfig(wallTileId, 'wall'),
    },
    {
      id: 'wall-east',
      label: 'East Wall (Right)',
      x1: halfW,
      y1: -halfD,
      x2: halfW,
      y2: halfD,
      thicknessM: 0.14,
      heightM: H,
      isPartition: false,
      surfaceConfig: createDefaultSurfaceConfig(wallTileId, 'wall'),
    },
    {
      id: 'wall-south',
      label: 'South Wall (Front)',
      x1: halfW,
      y1: halfD,
      x2: -halfW,
      y2: halfD,
      thicknessM: 0.14,
      heightM: H,
      isPartition: false,
      surfaceConfig: createDefaultSurfaceConfig(wallTileId, 'wall'),
    },
    {
      id: 'wall-west',
      label: 'West Wall (Left)',
      x1: -halfW,
      y1: halfD,
      x2: -halfW,
      y2: -halfD,
      thicknessM: 0.14,
      heightM: H,
      isPartition: false,
      surfaceConfig: createDefaultSurfaceConfig(wallTileId, 'wall'),
    },
  ];

  const roomLabel = roomType.charAt(0).toUpperCase() + roomType.slice(1);

  return {
    id: `custom-${Date.now().toString(36)}`,
    moduleType: 'custom_design',
    name: name ?? `Custom ${roomLabel} (${W.toFixed(1)}m × ${D.toFixed(1)}m)`,
    roomType,
    roomShape: Math.abs(W - D) < 0.01 ? 'square' : 'rectangle',
    unit: 'm',
    widthM: W,
    depthM: D,
    heightM: H,
    floorPolygon: buildRectanglePolygon(W, D),
    walls,
    openings: [],
    floorSurface: createDefaultSurfaceConfig(floorTileId, 'floor'),
    furniture: [],
    lighting: {
      preset: 'daylight',
      intensity: 1.05,
      ambianceId: 'amb-luxury-daylight',
      warmth: 0,
      envIntensity: 1.0,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function convertDesignToShape(
  design: CustomDesignConfig,
  shape: 'rectangle' | 'square' | 'l_shape'
): CustomDesignConfig {
  const W = design.widthM;
  const D = shape === 'square' ? design.widthM : design.depthM;
  const poly =
    shape === 'l_shape' ? buildLShapePolygon(W, D) : buildRectanglePolygon(W, D);
  const partitionWalls = design.walls.filter((w) => w.isPartition);
  const existingWallTile = design.walls[0]?.surfaceConfig.tileId;

  const perimeterWalls =
    shape === 'l_shape'
      ? buildWallsFromPolygon(poly, design.heightM, existingWallTile)
      : [
          {
            id: 'wall-north',
            label: 'North Wall (Back)',
            x1: -W / 2,
            y1: -D / 2,
            x2: W / 2,
            y2: -D / 2,
            thicknessM: 0.14,
            heightM: design.heightM,
            isPartition: false,
            surfaceConfig: { ...(design.walls[0]?.surfaceConfig ?? createDefaultSurfaceConfig(existingWallTile, 'wall')) },
          },
          {
            id: 'wall-east',
            label: 'East Wall (Right)',
            x1: W / 2,
            y1: -D / 2,
            x2: W / 2,
            y2: D / 2,
            thicknessM: 0.14,
            heightM: design.heightM,
            isPartition: false,
            surfaceConfig: { ...(design.walls[1]?.surfaceConfig ?? createDefaultSurfaceConfig(existingWallTile, 'wall')) },
          },
          {
            id: 'wall-south',
            label: 'South Wall (Front)',
            x1: W / 2,
            y1: D / 2,
            x2: -W / 2,
            y2: D / 2,
            thicknessM: 0.14,
            heightM: design.heightM,
            isPartition: false,
            surfaceConfig: { ...(design.walls[2]?.surfaceConfig ?? createDefaultSurfaceConfig(existingWallTile, 'wall')) },
          },
          {
            id: 'wall-west',
            label: 'West Wall (Left)',
            x1: -W / 2,
            y1: D / 2,
            x2: -W / 2,
            y2: -D / 2,
            thicknessM: 0.14,
            heightM: design.heightM,
            isPartition: false,
            surfaceConfig: { ...(design.walls[3]?.surfaceConfig ?? createDefaultSurfaceConfig(existingWallTile, 'wall')) },
          },
        ];

  const allWalls = [...perimeterWalls, ...partitionWalls];
  const validWallIds = new Set(allWalls.map((w) => w.id));

  return {
    ...design,
    roomShape: shape,
    widthM: W,
    depthM: D,
    floorPolygon: poly,
    walls: allWalls,
    openings: design.openings.filter((o) => validWallIds.has(o.wallId)),
    updatedAt: new Date().toISOString(),
  };
}

export function resizePerimeterWalls(
  design: CustomDesignConfig,
  newWidthM: number,
  newDepthM: number,
  newHeightM: number
): CustomDesignConfig {
  const W = Math.max(1.8, Math.min(16, Number(newWidthM) || design.widthM));
  const D = Math.max(1.8, Math.min(16, Number(newDepthM) || design.depthM));
  const H = Math.max(2.2, Math.min(5, Number(newHeightM) || design.heightM));
  const halfW = W / 2;
  const halfD = D / 2;

  if (design.roomShape === 'l_shape' || design.roomShape === 'polygon') {
    const oldPoly = getEffectiveFloorPolygon(design);
    const scaleX = W / Math.max(0.5, design.widthM);
    const scaleY = D / Math.max(0.5, design.depthM);
    const scaledPoly = oldPoly.map((p) => ({
      x: snapToGrid(p.x * scaleX, 0.05),
      y: snapToGrid(p.y * scaleY, 0.05),
    }));
    const updatedWalls = design.walls.map((w) =>
      w.isPartition
        ? { ...w, heightM: Math.min(w.heightM, H) }
        : {
            ...w,
            x1: snapToGrid(w.x1 * scaleX, 0.05),
            y1: snapToGrid(w.y1 * scaleY, 0.05),
            x2: snapToGrid(w.x2 * scaleX, 0.05),
            y2: snapToGrid(w.y2 * scaleY, 0.05),
            heightM: H,
          }
    );
    return {
      ...design,
      widthM: W,
      depthM: D,
      heightM: H,
      floorPolygon: scaledPoly,
      walls: updatedWalls,
      updatedAt: new Date().toISOString(),
    };
  }

  const updatedWalls = design.walls.map((w) => {
    if (w.id === 'wall-north') {
      return { ...w, x1: -halfW, y1: -halfD, x2: halfW, y2: -halfD, heightM: H };
    }
    if (w.id === 'wall-east') {
      return { ...w, x1: halfW, y1: -halfD, x2: halfW, y2: halfD, heightM: H };
    }
    if (w.id === 'wall-south') {
      return { ...w, x1: halfW, y1: halfD, x2: -halfW, y2: halfD, heightM: H };
    }
    if (w.id === 'wall-west') {
      return { ...w, x1: -halfW, y1: halfD, x2: -halfW, y2: -halfD, heightM: H };
    }
    return { ...w, heightM: Math.min(w.heightM, H) };
  });

  const updatedOpenings = design.openings.map((op) => {
    const wall = updatedWalls.find((w) => w.id === op.wallId);
    if (!wall) return op;
    const len = computeWallGeometry(wall).lengthM;
    const maxOffset = Math.max(op.widthM / 2 + 0.05, len - op.widthM / 2 - 0.05);
    return {
      ...op,
      offsetAlongWallM: Math.min(Math.max(op.widthM / 2 + 0.05, op.offsetAlongWallM), maxOffset),
    };
  });

  const updatedFurniture = design.furniture.map((item) => ({
    ...item,
    x: Math.max(-halfW + 0.2, Math.min(halfW - 0.2, item.x)),
    z: Math.max(-halfD + 0.2, Math.min(halfD - 0.2, item.z)),
  }));

  return {
    ...design,
    roomShape: Math.abs(W - D) < 0.01 ? 'square' : 'rectangle',
    widthM: W,
    depthM: D,
    heightM: H,
    floorPolygon: buildRectanglePolygon(W, D),
    walls: updatedWalls,
    openings: updatedOpenings,
    furniture: updatedFurniture,
    updatedAt: new Date().toISOString(),
  };
}

export function computeWallGeometry(wall: Pick<CustomWall, 'x1' | 'y1' | 'x2' | 'y2'>): {
  lengthM: number;
  angleRad: number;
  midX: number;
  midY: number;
} {
  const dx = wall.x2 - wall.x1;
  const dy = wall.y2 - wall.y1;
  const lengthM = Math.max(0.05, Math.hypot(dx, dy));
  const angleRad = Math.atan2(dy, dx);
  return {
    lengthM,
    angleRad,
    midX: (wall.x1 + wall.x2) / 2,
    midY: (wall.y1 + wall.y2) / 2,
  };
}

/**
 * Splits a wall into rectangular solid segments around any doors, windows, or openings.
 * Coordinates are in wall-local space: X in [-length/2, +length/2], Y in [0, heightM].
 */
export function splitWallWithOpenings(
  wall: CustomWall,
  allOpenings: CustomOpening[]
): WallSegmentRect[] {
  const { lengthM } = computeWallGeometry(wall);
  const H = wall.heightM;
  const wallOpenings = allOpenings
    .filter((o) => o.wallId === wall.id)
    .map((o) => {
      const start = Math.max(0, o.offsetAlongWallM - o.widthM / 2);
      const end = Math.min(lengthM, o.offsetAlongWallM + o.widthM / 2);
      const bottom = Math.max(0, isDoorLikeOpening(o.type) ? 0 : o.sillHeightM);
      const top = Math.min(H, bottom + o.heightM);
      return { ...o, start, end, bottom, top };
    })
    .filter((o) => o.end - o.start > 0.05)
    .sort((a, b) => a.start - b.start);

  if (wallOpenings.length === 0) {
    return [
      {
        id: `${wall.id}-full`,
        localCenterX: 0,
        centerY: H / 2,
        widthM: lengthM,
        heightM: H,
      },
    ];
  }

  const segments: WallSegmentRect[] = [];
  let cursor = 0;

  wallOpenings.forEach((op, idx) => {
    if (op.start > cursor + 0.01) {
      const w = op.start - cursor;
      segments.push({
        id: `${wall.id}-solid-${idx}`,
        localCenterX: cursor + w / 2 - lengthM / 2,
        centerY: H / 2,
        widthM: w,
        heightM: H,
      });
    }

    const opWidth = op.end - op.start;
    const opCenterX = op.start + opWidth / 2 - lengthM / 2;

    if (op.bottom > 0.02) {
      segments.push({
        id: `${wall.id}-sill-${op.id}`,
        localCenterX: opCenterX,
        centerY: op.bottom / 2,
        widthM: opWidth,
        heightM: op.bottom,
      });
    }

    if (H - op.top > 0.02) {
      const lintelH = H - op.top;
      segments.push({
        id: `${wall.id}-lintel-${op.id}`,
        localCenterX: opCenterX,
        centerY: op.top + lintelH / 2,
        widthM: opWidth,
        heightM: lintelH,
      });
    }

    cursor = Math.max(cursor, op.end);
  });

  if (lengthM - cursor > 0.01) {
    const w = lengthM - cursor;
    segments.push({
      id: `${wall.id}-tail`,
      localCenterX: cursor + w / 2 - lengthM / 2,
      centerY: H / 2,
      widthM: w,
      heightM: H,
    });
  }

  return segments;
}

export interface CustomWalkthroughShot {
  shotNumber: number;
  title: string;
  position: [number, number, number];
  lookAt: [number, number, number];
}

export function buildCustomWalkthroughShots(design: CustomDesignConfig): CustomWalkthroughShot[] {
  const halfW = Math.max(0.5, design.widthM / 2 - 0.35);
  const halfD = Math.max(0.5, design.depthM / 2 - 0.35);
  const eye = Math.min(1.65, design.heightM - 0.45);

  return [
    {
      shotNumber: 1,
      title: 'Entrance Establishing Shot',
      position: [halfW * 0.78, eye, halfD * 0.78],
      lookAt: [-halfW * 0.25, 1.1, -halfD * 0.35],
    },
    {
      shotNumber: 2,
      title: 'Wide-Angle Overview',
      position: [-halfW * 0.65, eye, halfD * 0.7],
      lookAt: [halfW * 0.2, 1.15, -halfD * 0.3],
    },
    {
      shotNumber: 3,
      title: 'Left Wall & Fixtures',
      position: [halfW * 0.35, eye, 0],
      lookAt: [-design.widthM / 2, 1.25, 0],
    },
    {
      shotNumber: 4,
      title: 'Right Wall & Fixtures',
      position: [-halfW * 0.35, eye, 0],
      lookAt: [design.widthM / 2, 1.25, 0],
    },
    {
      shotNumber: 5,
      title: 'Floor Tile Close-Up',
      position: [0, 1.12, halfD * 0.6],
      lookAt: [0, 0.02, -halfD * 0.2],
    },
    {
      shotNumber: 6,
      title: 'Feature Wall Close-Up',
      position: [0, eye, halfD * 0.35],
      lookAt: [0, 1.35, -design.depthM / 2],
    },
    {
      shotNumber: 7,
      title: 'Ceiling & Lighting View',
      position: [0, 1.35, halfD * 0.3],
      lookAt: [0, design.heightM - 0.05, -halfD * 0.25],
    },
    {
      shotNumber: 8,
      title: 'Full-Room Concluding Shot',
      position: [-halfW * 0.72, eye, -halfD * 0.72],
      lookAt: [halfW * 0.3, 1.15, halfD * 0.3],
    },
  ];
}
