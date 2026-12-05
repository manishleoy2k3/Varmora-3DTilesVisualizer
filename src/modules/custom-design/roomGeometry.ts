import { getFinishMaterialDefaults, VARMORA_TILES } from '@/data/tiles';
import {
  CustomDesignConfig,
  CustomOpening,
  CustomRoomType,
  CustomSurfaceConfig,
  CustomWall,
} from './types';

export interface WallSegmentRect {
  id: string;
  /** Center X along wall local axis (from -length/2 to +length/2) */
  localCenterX: number;
  /** Center Y from floor (0 to heightM) */
  centerY: number;
  widthM: number;
  heightM: number;
}

export function snapToGrid(value: number, step = 0.05): number {
  return Math.round(value / step) * step;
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
      return { widthM: 5.5, depthM: 4.5, heightM: 3.1 };
    case 'kitchen':
      return { widthM: 4.0, depthM: 3.4, heightM: 2.9 };
  }
}

export function createCustomRoomDesign(
  roomType: CustomRoomType = 'bathroom',
  widthM?: number,
  depthM?: number,
  heightM?: number,
  name?: string
): CustomDesignConfig {
  const defaults = getDefaultRoomDimensions(roomType);
  const W = Math.max(1.8, Math.min(14, widthM ?? defaults.widthM));
  const D = Math.max(1.8, Math.min(14, depthM ?? defaults.depthM));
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
    widthM: W,
    depthM: D,
    heightM: H,
    walls,
    openings: [],
    floorSurface: createDefaultSurfaceConfig(floorTileId, 'floor'),
    furniture: [],
    lighting: {
      preset: 'daylight',
      intensity: 1.05,
      ambianceId: 'modern-daylight-spa',
      warmth: 0,
      envIntensity: 1.0,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function resizePerimeterWalls(
  design: CustomDesignConfig,
  newWidthM: number,
  newDepthM: number,
  newHeightM: number
): CustomDesignConfig {
  const W = Math.max(1.8, Math.min(14, Number(newWidthM) || design.widthM));
  const D = Math.max(1.8, Math.min(14, Number(newDepthM) || design.depthM));
  const H = Math.max(2.2, Math.min(5, Number(newHeightM) || design.heightM));
  const halfW = W / 2;
  const halfD = D / 2;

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

  // Clamp openings so they stay within updated wall lengths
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

  // Clamp furniture inside new room bounds
  const updatedFurniture = design.furniture.map((item) => ({
    ...item,
    x: Math.max(-halfW + 0.2, Math.min(halfW - 0.2, item.x)),
    z: Math.max(-halfD + 0.2, Math.min(halfD - 0.2, item.z)),
  }));

  return {
    ...design,
    widthM: W,
    depthM: D,
    heightM: H,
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
 * Splits a wall into rectangular solid segments around any doors or windows on that wall.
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
      const bottom = Math.max(0, o.type === 'door' ? 0 : o.sillHeightM);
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

    // Sill below window
    if (op.bottom > 0.02) {
      segments.push({
        id: `${wall.id}-sill-${op.id}`,
        localCenterX: opCenterX,
        centerY: op.bottom / 2,
        widthM: opWidth,
        heightM: op.bottom,
      });
    }

    // Lintel above door or window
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
      title: 'Room Overview',
      position: [halfW * 0.75, eye, halfD * 0.75],
      lookAt: [-halfW * 0.2, 1.1, -halfD * 0.3],
    },
    {
      shotNumber: 2,
      title: 'Floor Tile Perspective',
      position: [0, 1.15, halfD * 0.65],
      lookAt: [0, 0.05, -halfD * 0.25],
    },
    {
      shotNumber: 3,
      title: 'North Feature Wall',
      position: [0, eye, halfD * 0.4],
      lookAt: [0, 1.35, -design.depthM / 2],
    },
    {
      shotNumber: 4,
      title: 'West Wall & Fixtures',
      position: [halfW * 0.35, eye, 0],
      lookAt: [-design.widthM / 2, 1.25, 0],
    },
    {
      shotNumber: 5,
      title: 'East Wall & Fixtures',
      position: [-halfW * 0.35, eye, 0],
      lookAt: [design.widthM / 2, 1.25, 0],
    },
    {
      shotNumber: 6,
      title: 'Architectural Corner',
      position: [-halfW * 0.7, eye, -halfD * 0.7],
      lookAt: [halfW * 0.3, 1.15, halfD * 0.3],
    },
  ];
}
