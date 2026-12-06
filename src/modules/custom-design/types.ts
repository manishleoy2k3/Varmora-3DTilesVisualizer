import {
  BookmatchMode,
  GroutSettings,
  LightingConfig,
  MaterialOverrides,
  SurfaceFinish,
  TileArrangement,
  TileDimensionsMm,
  TileRotationDeg,
} from '@/types/scene';

export type DesignModuleType = 'predefined_template' | 'custom_design';

export type CustomRoomType = 'bathroom' | 'bedroom' | 'living' | 'kitchen';

export type MeasurementUnit = 'm' | 'ft';

export type RoomShapeType = 'rectangle' | 'square' | 'l_shape' | 'polygon';

export type CustomEditorTool =
  | 'select'
  | 'draw_wall'
  | 'draw_polygon'
  | 'add_door'
  | 'add_double_door'
  | 'add_sliding_door'
  | 'add_window'
  | 'add_full_window'
  | 'add_glass_partition'
  | 'add_archway';

export type CustomViewMode = 'orbit' | 'first_person' | 'walkthrough';

export type OpeningType =
  | 'door'
  | 'single_door'
  | 'double_door'
  | 'sliding_door'
  | 'window'
  | 'floor_to_ceiling_window'
  | 'glass_partition'
  | 'open_archway';

export type OpeningDirection =
  | 'inward_left'
  | 'inward_right'
  | 'outward_left'
  | 'outward_right';

export interface Point2D {
  x: number;
  y: number;
}

export interface CustomSurfaceConfig {
  tileId: string;
  dimensionsMm: TileDimensionsMm;
  arrangement: TileArrangement;
  rotationDeg: TileRotationDeg;
  grout: GroutSettings;
  finish: SurfaceFinish;
  material: MaterialOverrides;
  offsetX?: number;
  offsetY?: number;
  bookmatchMode?: BookmatchMode;
}

export interface CustomWall {
  id: string;
  label: string;
  /** Start point in meters relative to room center (X = width axis, Y = depth/Z axis) */
  x1: number;
  y1: number;
  /** End point in meters relative to room center */
  x2: number;
  y2: number;
  thicknessM: number;
  heightM: number;
  isPartition?: boolean;
  tileSide?: 'inner' | 'both';
  surfaceConfig: CustomSurfaceConfig;
}

export interface CustomOpening {
  id: string;
  type: OpeningType;
  wallId: string;
  /** Distance in meters from wall start (x1, y1) to center of opening */
  offsetAlongWallM: number;
  widthM: number;
  heightM: number;
  /** Height from floor to bottom of opening (0 for doors/archways, ~1.0m for windows) */
  sillHeightM: number;
  swingDirection?: 'inward' | 'outward';
  openingDirection?: OpeningDirection;
}

export interface CustomFurnitureItem {
  instanceId: string;
  assetId: string;
  label: string;
  /** World X in meters (relative to room center) */
  x: number;
  /** World Z in meters (relative to room center) */
  z: number;
  /** Elevation in meters (0 for floor-standing items) */
  y?: number;
  rotationYDeg: number;
  scale: number;
  attachment?: 'floor' | 'wall' | 'ceiling';
  visible?: boolean;
  variants: {
    metal?: string;
    wood?: string;
    ceramic?: string;
    stone?: string;
  };
}

export interface CustomDesignConfig {
  id: string;
  moduleType: 'custom_design';
  name: string;
  roomType: CustomRoomType;
  styleId?: string;
  roomShape?: RoomShapeType;
  unit?: MeasurementUnit;
  widthM: number;
  depthM: number;
  heightM: number;
  /** Closed polygon vertices in meters (clockwise/CCW in XZ plane) */
  floorPolygon?: Point2D[];
  walls: CustomWall[];
  openings: CustomOpening[];
  floorSurface: CustomSurfaceConfig;
  furniture: CustomFurnitureItem[];
  lighting: LightingConfig;
  updatedAt: string;
}
