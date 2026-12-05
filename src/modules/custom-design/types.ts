import {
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

export type CustomEditorTool = 'select' | 'draw_wall' | 'add_door' | 'add_window';

export type CustomViewMode = 'orbit' | 'first_person' | 'walkthrough';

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
  /** Which side of the wall is primary interior face ('left' | 'right' | 'both') */
  tileSide?: 'inner' | 'both';
  surfaceConfig: CustomSurfaceConfig;
}

export interface CustomOpening {
  id: string;
  type: 'door' | 'window';
  wallId: string;
  /** Distance in meters from wall start (x1, y1) to center of opening */
  offsetAlongWallM: number;
  widthM: number;
  heightM: number;
  /** Height from floor to bottom of opening (0 for doors, ~1.0m for windows) */
  sillHeightM: number;
  swingDirection?: 'inward' | 'outward';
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
  widthM: number;
  depthM: number;
  heightM: number;
  walls: CustomWall[];
  openings: CustomOpening[];
  floorSurface: CustomSurfaceConfig;
  furniture: CustomFurnitureItem[];
  lighting: LightingConfig;
  updatedAt: string;
}
