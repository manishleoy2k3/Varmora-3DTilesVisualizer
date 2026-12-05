import type { PlacedAsset } from './asset';

export type SurfaceId =
  | 'floor'
  | 'back_wall'
  | 'left_wall'
  | 'right_wall'
  | 'front_wall'
  | 'shower_wall';

export type DimensionUnit = 'mm' | 'cm' | 'in' | 'ft';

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
  | 'chevron'
  | 'bookmatch';

export type BookmatchMode = 'quad' | 'horizontal' | 'vertical';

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
  offsetX?: number;
  offsetY?: number;
  bookmatchMode?: BookmatchMode;
}

export type LightingPreset = 'daylight' | 'warm' | 'cool' | 'evening';

export type AmbianceStyle =
  | 'modern'
  | 'luxury'
  | 'minimalist'
  | 'scandinavian'
  | 'industrial'
  | 'traditional_indian';

export type AmbianceMood =
  | 'warm'
  | 'cool'
  | 'neutral'
  | 'elegant'
  | 'dramatic';

export interface AmbiancePreset {
  id: string;
  name: string;
  style: AmbianceStyle;
  lightingPreset: LightingPreset;
  mood: AmbianceMood;
  intensity: number;
  colorTempHex: string;
  ambientHex: string;
  sunPosition: [number, number, number];
  backgroundHex: string;
  description: string;
}

export interface LightingConfig {
  preset: LightingPreset;
  intensity: number;
  ambianceId?: string;
  warmth?: number;
  envIntensity?: number;
}

export type RenderQuality =
  | 'draft'
  | 'standard'
  | 'high'
  | 'ultra'
  | '8k_final';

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
  /** Optional customer-uploaded or extracted image data URL */
  customTextureUrl?: string;
  isCustomUpload?: boolean;
}

export interface SurfaceDefinition {
  id: SurfaceId;
  label: string;
  widthM: number;
  heightM: number;
  compatibleApplication: TileApplication;
}

export interface CustomRoomDimensions {
  width: number;
  depth: number;
  height: number;
  shape?: 'rect' | 'l_shape';
  cutoutWidth?: number;
  cutoutDepth?: number;
}

export interface SceneConfig {
  id: string;
  name: string;
  roomTemplateId: string;
  customDimensions?: CustomRoomDimensions;
  surfaces: Record<SurfaceId, SurfaceConfig>;
  lighting: LightingConfig;
  furniture?: PlacedAsset[];
  updatedAt: string;
}

export type ViewMode = 'explore' | '360' | 'walkthrough';

export interface PanoramaMetadata {
  version: number;
  generatedAt: string;
  resolution: { width: number; height: number };
  isOutdated: boolean;
  cameraPosition: [number, number, number];
}

export interface PanoramaHotspot {
  id: string;
  /** Azimuth angle in degrees (-180 to 180 or 0 to 360) */
  lon: number;
  /** Elevation angle in degrees (-85 to 85) */
  lat: number;
  title: string;
  subtitle?: string;
  surfaceId?: SurfaceId;
  productCode?: string;
  type: 'surface_info' | 'viewpoint';
}
