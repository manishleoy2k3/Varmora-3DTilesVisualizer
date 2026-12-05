import { getBathroomFurnitureForTemplate } from './bathroomTemplates';
import {
  SurfaceDefinition,
  SurfaceFinish,
  SurfaceId,
  TileDimensionsMm,
  TileProduct,
  SceneConfig,
} from '@/types/scene';

export const STANDARD_TILE_DIMENSIONS_MM: TileDimensionsMm[] = [
  { width: 300, height: 300 },
  { width: 300, height: 450 },
  { width: 600, height: 600 },
  { width: 600, height: 1200 },
  { width: 800, height: 1600 },
  { width: 1200, height: 1200 },
  { width: 1200, height: 1800 },
  { width: 1200, height: 2400 },
  { width: 1600, height: 3200 },
];

export const GROUT_COLOR_PRESETS = [
  { name: 'Alabaster White', hex: '#eae6df' },
  { name: 'Warm Sand', hex: '#cfc5b4' },
  { name: 'Silver Mist', hex: '#a8adb3' },
  { name: 'Slate Grey', hex: '#63686e' },
  { name: 'Charcoal', hex: '#2b2d30' },
  { name: 'Espresso', hex: '#4a3c31' },
];

export const BATHROOM_SURFACES: SurfaceDefinition[] = [
  {
    id: 'floor',
    label: 'Floor',
    widthM: 3.6,
    heightM: 3.0,
    compatibleApplication: 'floor',
  },
  {
    id: 'back_wall',
    label: 'Back Wall (Vanity)',
    widthM: 3.6,
    heightM: 2.8,
    compatibleApplication: 'wall',
  },
  {
    id: 'shower_wall',
    label: 'Shower Feature Wall',
    widthM: 1.5,
    heightM: 2.8,
    compatibleApplication: 'wall',
  },
  {
    id: 'left_wall',
    label: 'Left Wall (Window)',
    widthM: 3.0,
    heightM: 2.8,
    compatibleApplication: 'wall',
  },
  {
    id: 'right_wall',
    label: 'Right Wall (Door)',
    widthM: 3.0,
    heightM: 2.8,
    compatibleApplication: 'wall',
  },
  {
    id: 'front_wall',
    label: 'Front Wall',
    widthM: 3.6,
    heightM: 2.8,
    compatibleApplication: 'wall',
  },
];

export const VARMORA_TILES: TileProduct[] = [
  {
    id: 'vrm-calacatta-oro',
    name: 'Calacatta Oro Lux',
    code: 'VRM-61201',
    collection: 'Monolith Marble',
    defaultDimensionsMm: { width: 600, height: 1200 },
    supportedDimensionsMm: [
      { width: 600, height: 1200 },
      { width: 800, height: 1600 },
      { width: 1200, height: 2400 },
    ],
    finish: 'high_gloss',
    color: 'Ivory White',
    swatchHex: '#f3f0ea',
    secondaryHex: '#e5dfd3',
    veinHex: '#b89f7d',
    application: 'both',
    bodyType: 'glazed_vitrified',
    textureStyle: 'calacatta_marble',
    description: 'Luminous Italian-inspired Calacatta slab with warm gold-taupe veining.',
  },
  {
    id: 'vrm-statuario-venato',
    name: 'Statuario Venato',
    code: 'VRM-81604',
    collection: 'Grande Slab',
    defaultDimensionsMm: { width: 800, height: 1600 },
    supportedDimensionsMm: [
      { width: 600, height: 1200 },
      { width: 800, height: 1600 },
      { width: 1200, height: 2400 },
      { width: 1600, height: 3200 },
    ],
    finish: 'polished',
    color: 'Pure White',
    swatchHex: '#f6f7f8',
    secondaryHex: '#e4e7eb',
    veinHex: '#7d8590',
    application: 'both',
    bodyType: 'porcelain_slab',
    textureStyle: 'statuario_veined',
    description: 'Crisp cool-grey dramatic veining on a pure white porcelain body.',
  },
  {
    id: 'vrm-pietra-grey',
    name: 'Pietra Grey Imperial',
    code: 'VRM-61209',
    collection: 'Monolith Marble',
    defaultDimensionsMm: { width: 600, height: 1200 },
    supportedDimensionsMm: [
      { width: 600, height: 600 },
      { width: 600, height: 1200 },
      { width: 1200, height: 2400 },
    ],
    finish: 'matt',
    color: 'Charcoal Grey',
    swatchHex: '#43464b',
    secondaryHex: '#35383d',
    veinHex: '#d5d7db',
    application: 'both',
    bodyType: 'full_body_vitrified',
    textureStyle: 'pietra_grey_stone',
    description: 'Deep graphite stone with fine calcite white mineral veins.',
  },
  {
    id: 'vrm-roman-travertine',
    name: 'Tivoli Warm Travertine',
    code: 'VRM-60612',
    collection: 'Terra Stone',
    defaultDimensionsMm: { width: 600, height: 1200 },
    supportedDimensionsMm: [
      { width: 300, height: 450 },
      { width: 600, height: 600 },
      { width: 600, height: 1200 },
    ],
    finish: 'rock_matt',
    color: 'Sand Beige',
    swatchHex: '#d8cbb8',
    secondaryHex: '#c6b69f',
    veinHex: '#9e8b74',
    application: 'both',
    bodyType: 'glazed_vitrified',
    textureStyle: 'warm_travertine',
    description: 'Linear-cut natural travertine with tactile mineral striations.',
  },
  {
    id: 'vrm-venetian-terrazzo',
    name: 'Venezia Terrazzo Mist',
    code: 'VRM-60622',
    collection: 'Artisan Studio',
    defaultDimensionsMm: { width: 600, height: 600 },
    supportedDimensionsMm: [
      { width: 300, height: 300 },
      { width: 600, height: 600 },
      { width: 600, height: 1200 },
    ],
    finish: 'super_matt',
    color: 'Warm Grey',
    swatchHex: '#d4d0c8',
    secondaryHex: '#c2bdb3',
    veinHex: '#6c6862',
    application: 'both',
    bodyType: 'full_body_vitrified',
    textureStyle: 'terrazzo_speckle',
    description: 'Contemporary architectural terrazzo with multi-tonal marble chips.',
  },
  {
    id: 'vrm-loft-concrete',
    name: 'Brutalist Concrete Ash',
    code: 'VRM-81618',
    collection: 'Urban Slate',
    defaultDimensionsMm: { width: 600, height: 600 },
    supportedDimensionsMm: [
      { width: 600, height: 600 },
      { width: 600, height: 1200 },
      { width: 800, height: 1600 },
    ],
    finish: 'matt',
    color: 'Ash Grey',
    swatchHex: '#8d9093',
    secondaryHex: '#787b7f',
    veinHex: '#5d6064',
    application: 'floor',
    bodyType: 'full_body_vitrified',
    textureStyle: 'architectural_concrete',
    description: 'Troweled architectural cement finish engineered for slip-resistant floors.',
  },
  {
    id: 'vrm-nordic-oak',
    name: 'Nordic Oak Timber',
    code: 'VRM-30120',
    collection: 'Sylvan Plank',
    defaultDimensionsMm: { width: 300, height: 1200 },
    supportedDimensionsMm: [
      { width: 300, height: 1200 },
      { width: 300, height: 450 },
    ],
    finish: 'textured',
    color: 'Honey Oak',
    swatchHex: '#b9936c',
    secondaryHex: '#9d7752',
    veinHex: '#745335',
    application: 'both',
    bodyType: 'glazed_vitrified',
    textureStyle: 'nordic_oak_wood',
    description: 'Warm porcelain wood-plank with subtle organic grain and knots.',
  },
  {
    id: 'vrm-fluted-sage',
    name: 'Atelier Fluted Sage',
    code: 'VRM-30458',
    collection: 'Atelier Relief',
    defaultDimensionsMm: { width: 300, height: 450 },
    supportedDimensionsMm: [
      { width: 300, height: 450 },
      { width: 600, height: 1200 },
    ],
    finish: 'glossy',
    color: 'Sage Olive',
    swatchHex: '#7d8c7d',
    secondaryHex: '#637363',
    veinHex: '#4f5e4f',
    application: 'wall',
    bodyType: 'ceramic',
    textureStyle: 'fluted_ribbed',
    description: 'Architectural 3D fluted ceramic relief tile for feature and shower walls.',
  },
];

export function getFinishMaterialDefaults(finish: SurfaceFinish) {
  switch (finish) {
    case 'high_gloss':
      return { roughness: 0.06, metalness: 0.04, normalScale: 0.35, clearcoat: 0.92 };
    case 'glossy':
      return { roughness: 0.14, metalness: 0.03, normalScale: 0.45, clearcoat: 0.65 };
    case 'polished':
      return { roughness: 0.19, metalness: 0.05, normalScale: 0.5, clearcoat: 0.45 };
    case 'matt':
      return { roughness: 0.62, metalness: 0.02, normalScale: 0.75, clearcoat: 0.0 };
    case 'super_matt':
      return { roughness: 0.84, metalness: 0.01, normalScale: 0.85, clearcoat: 0.0 };
    case 'rock_matt':
      return { roughness: 0.74, metalness: 0.02, normalScale: 1.35, clearcoat: 0.0 };
    case 'textured':
      return { roughness: 0.68, metalness: 0.02, normalScale: 1.75, clearcoat: 0.05 };
  }
}

export function createDefaultBathroomScene(): SceneConfig {
  const createSurface = (
    surfaceId: SurfaceId,
    tileId: string,
    override?: Partial<SceneConfig['surfaces'][SurfaceId]>
  ) => {
    const tile = VARMORA_TILES.find((t) => t.id === tileId) ?? VARMORA_TILES[0];
    return {
      surfaceId,
      tileId: tile.id,
      dimensionsMm: { ...tile.defaultDimensionsMm },
      arrangement: 'straight' as const,
      rotationDeg: 0 as const,
      grout: {
        color: '#d8d2c7',
        thicknessMm: 2,
        visible: true,
      },
      finish: tile.finish,
      material: getFinishMaterialDefaults(tile.finish),
      ...override,
    };
  };

  return {
    id: 'royal-marble-spa-default',
    name: 'Royal Marble Spa Suite',
    roomTemplateId: 'royal-marble-spa',
    surfaces: {
      floor: createSurface('floor', 'vrm-calacatta-oro', {
        dimensionsMm: { width: 1200, height: 1200 },
        grout: { color: '#eae6df', thicknessMm: 1.5, visible: true },
      }),
      back_wall: createSurface('back_wall', 'vrm-calacatta-oro', {
        dimensionsMm: { width: 1200, height: 2400 },
        grout: { color: '#eae6df', thicknessMm: 1.5, visible: true },
      }),
      shower_wall: createSurface('shower_wall', 'vrm-calacatta-oro', {
        dimensionsMm: { width: 1200, height: 2400 },
        grout: { color: '#eae6df', thicknessMm: 1.5, visible: true },
      }),
      left_wall: createSurface('left_wall', 'vrm-calacatta-oro', {
        dimensionsMm: { width: 1200, height: 2400 },
        grout: { color: '#eae6df', thicknessMm: 1.5, visible: true },
      }),
      right_wall: createSurface('right_wall', 'vrm-calacatta-oro', {
        dimensionsMm: { width: 1200, height: 2400 },
        grout: { color: '#eae6df', thicknessMm: 1.5, visible: true },
      }),
      front_wall: createSurface('front_wall', 'vrm-calacatta-oro', {
        dimensionsMm: { width: 1200, height: 2400 },
        grout: { color: '#eae6df', thicknessMm: 1.5, visible: true },
      }),
    },
    lighting: {
      preset: 'warm',
      intensity: 1.1,
      ambianceId: 'amb-royal-warm',
      warmth: 0.55,
      envIntensity: 1.0,
    },
    furniture: getBathroomFurnitureForTemplate('royal-marble-spa'),
    updatedAt: new Date().toISOString(),
  };
}
