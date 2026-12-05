export type SurfaceId =
  | 'floor'
  | 'back_wall'
  | 'left_wall'
  | 'right_wall'
  | 'front_wall'
  | 'shower_wall';

export interface TileDimensionsMm {
  width: number;
  height: number;
}

export type TileArrangement =
  | 'straight'
  | 'brick'
  | 'staggered'
  | 'diagonal'
  | 'herringbone'
  | 'bookmatch';

export type TileRotationDeg = 0 | 90 | 180 | 270;

export type SurfaceFinish =
  | 'glossy'
  | 'high_gloss'
  | 'matt'
  | 'super_matt'
  | 'polished'
  | 'rock_matt'
  | 'textured';

export interface GroutSettings {
  color: string;
  thicknessMm: number;
  visible: boolean;
}

export interface MaterialOverrides {
  roughness: number;
  metalness: number;
  normalScale: number;
  clearcoat: number;
}

export interface SurfaceConfig {
  surfaceId: SurfaceId;
  tileId: string;
  dimensionsMm: TileDimensionsMm;
  arrangement: TileArrangement;
  rotationDeg: TileRotationDeg;
  grout: GroutSettings;
  finish: SurfaceFinish;
  material: MaterialOverrides;
}

export type LightingPreset = 'daylight' | 'warm' | 'cool' | 'evening';

export interface LightingConfig {
  preset: LightingPreset;
  intensity: number;
}

export type CameraPreset =
  | 'overview'
  | 'front'
  | 'top'
  | 'closeup_floor'
  | 'closeup_wall';

export type TileApplication = 'floor' | 'wall' | 'both';

export type TileBodyType =
  | 'glazed_vitrified'
  | 'full_body_vitrified'
  | 'ceramic'
  | 'porcelain_slab';

export type ProceduralTextureStyle =
  | 'calacatta_marble'
  | 'statuario_veined'
  | 'pietra_grey_stone'
  | 'warm_travertine'
  | 'terrazzo_speckle'
  | 'architectural_concrete'
  | 'nordic_oak_wood'
  | 'fluted_ribbed';

export interface TileProduct {
  id: string;
  name: string;
  code: string;
  collection: string;
  defaultDimensionsMm: TileDimensionsMm;
  supportedDimensionsMm: TileDimensionsMm[];
  finish: SurfaceFinish;
  color: string;
  swatchHex: string;
  secondaryHex: string;
  veinHex: string;
  application: TileApplication;
  bodyType: TileBodyType;
  textureStyle: ProceduralTextureStyle;
  description: string;
}

export interface SurfaceDefinition {
  id: SurfaceId;
  label: string;
  widthM: number;
  heightM: number;
  compatibleApplication: TileApplication;
}

export interface SceneConfig {
  id: string;
  name: string;
  roomTemplateId: string;
  surfaces: Record<SurfaceId, SurfaceConfig>;
  lighting: LightingConfig;
  updatedAt: string;
}
