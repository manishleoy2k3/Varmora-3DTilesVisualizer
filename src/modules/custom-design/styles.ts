import { LightingConfig } from '@/types/scene';
import { CustomRoomType } from './types';

export interface RoomStylePreset {
  id: string;
  roomType: CustomRoomType;
  name: string;
  tagline: string;
  description: string;
  badge: string;
  /** Preview gradient/swatch colors for visual card */
  palette: [string, string, string];
  floorTileId: string;
  mainWallTileId: string;
  featureWallTileId: string;
  lighting: LightingConfig;
  variants: {
    metal: string;
    wood: string;
    ceramic: string;
    stone: string;
  };
  /** Controls which furniture/fixture models are selected for this style */
  furnishingMood: 'royal' | 'modern' | 'spa' | 'contemporary' | 'minimalist';
}

export const ROOM_STYLE_PRESETS: RoomStylePreset[] = [
  // ================= BATHROOM =================
  {
    id: 'bath-royal-marble',
    roomType: 'bathroom',
    name: 'Royal Marble',
    tagline: 'Calacatta Gold & Brushed Brass',
    description:
      'Grand hotel-suite bathroom with Calacatta Oro slabs, freestanding tub, fluted double vanity, and warm 3000K brass lighting.',
    badge: 'Most Popular',
    palette: ['#f3f0ea', '#d4a359', '#43464b'],
    floorTileId: 'vrm-calacatta-oro',
    mainWallTileId: 'vrm-statuario-venato',
    featureWallTileId: 'vrm-calacatta-oro',
    lighting: {
      preset: 'warm',
      intensity: 1.15,
      ambianceId: 'amb-royal-warm',
      warmth: 0.25,
      envIntensity: 1.05,
    },
    variants: {
      metal: 'metal_brushed_gold',
      wood: 'wood_walnut',
      ceramic: 'ceramic_gloss_white',
      stone: 'stone_calacatta',
    },
    furnishingMood: 'royal',
  },
  {
    id: 'bath-modern-luxury',
    roomType: 'bathroom',
    name: 'Modern Luxury',
    tagline: 'Pietra Grey & Matte Black',
    description:
      'Architectural contrast pairing Pietra Grey stone floors, Statuario walls, frameless rain shower, and matte-black fixtures.',
    badge: 'Designer Pick',
    palette: ['#43464b', '#f6f7f8', '#1f2937'],
    floorTileId: 'vrm-pietra-grey',
    mainWallTileId: 'vrm-statuario-venato',
    featureWallTileId: 'vrm-pietra-grey',
    lighting: {
      preset: 'daylight',
      intensity: 1.08,
      ambianceId: 'amb-modern-cool',
      warmth: -0.05,
      envIntensity: 1.05,
    },
    variants: {
      metal: 'metal_matte_black',
      wood: 'wood_espresso',
      ceramic: 'ceramic_gloss_white',
      stone: 'stone_pietra',
    },
    furnishingMood: 'modern',
  },
  {
    id: 'bath-natural-spa',
    roomType: 'bathroom',
    name: 'Natural Spa',
    tagline: 'Roman Travertine & Fluted Sage',
    description:
      'Serene resort-inspired sanctuary with warm travertine, sage relief feature wall, teak bench, and soft spa illumination.',
    badge: 'Wellness',
    palette: ['#d8cbb8', '#7d8c7d', '#b9936c'],
    floorTileId: 'vrm-roman-travertine',
    mainWallTileId: 'vrm-roman-travertine',
    featureWallTileId: 'vrm-fluted-sage',
    lighting: {
      preset: 'warm',
      intensity: 1.0,
      ambianceId: 'amb-spa-serenity',
      warmth: 0.15,
      envIntensity: 0.95,
    },
    variants: {
      metal: 'metal_brushed_bronze',
      wood: 'wood_natural_oak',
      ceramic: 'ceramic_matte_white',
      stone: 'stone_travertine',
    },
    furnishingMood: 'spa',
  },
  {
    id: 'bath-contemporary-elegance',
    roomType: 'bathroom',
    name: 'Contemporary Elegance',
    tagline: 'Venetian Terrazzo & Chrome',
    description:
      'Fresh urban luxury with multi-tonal terrazzo, sleek floating vanity, backlit pill mirror, and crisp daylight.',
    badge: 'Trend',
    palette: ['#d4d0c8', '#f6f7f8', '#9ca3af'],
    floorTileId: 'vrm-venetian-terrazzo',
    mainWallTileId: 'vrm-statuario-venato',
    featureWallTileId: 'vrm-venetian-terrazzo',
    lighting: {
      preset: 'daylight',
      intensity: 1.08,
      ambianceId: 'amb-luxury-daylight',
      warmth: 0,
      envIntensity: 1.0,
    },
    variants: {
      metal: 'metal_chrome',
      wood: 'wood_white_lacquer',
      ceramic: 'ceramic_gloss_white',
      stone: 'stone_calacatta',
    },
    furnishingMood: 'contemporary',
  },
  {
    id: 'bath-minimalist-luxury',
    roomType: 'bathroom',
    name: 'Minimalist Luxury',
    tagline: 'Loft Concrete & Clean Lines',
    description:
      'Clutter-free architectural minimalism with large-format concrete floors, floating vanity, and brushed nickel.',
    badge: 'Compact Friendly',
    palette: ['#8d9093', '#f6f7f8', '#6b7280'],
    floorTileId: 'vrm-loft-concrete',
    mainWallTileId: 'vrm-statuario-venato',
    featureWallTileId: 'vrm-loft-concrete',
    lighting: {
      preset: 'cool',
      intensity: 1.05,
      ambianceId: 'amb-modern-cool',
      warmth: -0.1,
      envIntensity: 1.0,
    },
    variants: {
      metal: 'metal_brushed_nickel',
      wood: 'wood_natural_oak',
      ceramic: 'ceramic_matte_white',
      stone: 'stone_pietra',
    },
    furnishingMood: 'minimalist',
  },

  // ================= BEDROOM =================
  {
    id: 'bed-presidential-suite',
    roomType: 'bedroom',
    name: 'Presidential Suite',
    tagline: 'Calacatta Marble & King Upholstered',
    description:
      '5-star hotel suite with king upholstered bed, tufted bench, glass walk-in wardrobe, and warm brass bedside lamps.',
    badge: 'Signature',
    palette: ['#f3f0ea', '#b9936c', '#d4a359'],
    floorTileId: 'vrm-nordic-oak',
    mainWallTileId: 'vrm-roman-travertine',
    featureWallTileId: 'vrm-calacatta-oro',
    lighting: {
      preset: 'warm',
      intensity: 1.12,
      ambianceId: 'amb-royal-warm',
      warmth: 0.2,
      envIntensity: 1.0,
    },
    variants: {
      metal: 'metal_brushed_gold',
      wood: 'wood_walnut',
      ceramic: 'ceramic_gloss_white',
      stone: 'stone_calacatta',
    },
    furnishingMood: 'royal',
  },
  {
    id: 'bed-modern-luxury',
    roomType: 'bedroom',
    name: 'Modern Luxury',
    tagline: 'Nordic Oak & Pietra Accent',
    description:
      'Balanced contemporary suite with dark timber accents, full-height wardrobe, dressing vanity, and crisp ambient glow.',
    badge: 'Popular',
    palette: ['#b9936c', '#43464b', '#e5e7eb'],
    floorTileId: 'vrm-nordic-oak',
    mainWallTileId: 'vrm-statuario-venato',
    featureWallTileId: 'vrm-pietra-grey',
    lighting: {
      preset: 'daylight',
      intensity: 1.05,
      ambianceId: 'amb-luxury-daylight',
      warmth: 0,
      envIntensity: 1.0,
    },
    variants: {
      metal: 'metal_matte_black',
      wood: 'wood_espresso',
      ceramic: 'ceramic_matte_white',
      stone: 'stone_pietra',
    },
    furnishingMood: 'modern',
  },
  {
    id: 'bed-warm-minimalist',
    roomType: 'bedroom',
    name: 'Warm Minimalist',
    tagline: 'Honey Oak & Sage Relief',
    description:
      'Calm, airy bedroom featuring a low-profile queen bed, natural oak planks, and soothing travertine & sage walls.',
    badge: 'Serene',
    palette: ['#b9936c', '#d8cbb8', '#7d8c7d'],
    floorTileId: 'vrm-nordic-oak',
    mainWallTileId: 'vrm-roman-travertine',
    featureWallTileId: 'vrm-fluted-sage',
    lighting: {
      preset: 'warm',
      intensity: 1.0,
      ambianceId: 'amb-spa-serenity',
      warmth: 0.15,
      envIntensity: 0.95,
    },
    variants: {
      metal: 'metal_brushed_bronze',
      wood: 'wood_natural_oak',
      ceramic: 'ceramic_matte_white',
      stone: 'stone_travertine',
    },
    furnishingMood: 'minimalist',
  },
  {
    id: 'bed-royal-elegance',
    roomType: 'bedroom',
    name: 'Royal Elegance',
    tagline: 'Dark Royal Bed & Statuario',
    description:
      'Regal master bedroom with dark royal king bed, crystal chandelier, gold accents, and dramatic evening contrast.',
    badge: 'Luxury',
    palette: ['#35383d', '#d4a359', '#f6f7f8'],
    floorTileId: 'vrm-calacatta-oro',
    mainWallTileId: 'vrm-statuario-venato',
    featureWallTileId: 'vrm-pietra-grey',
    lighting: {
      preset: 'evening',
      intensity: 0.95,
      ambianceId: 'amb-cinematic-evening',
      warmth: 0.15,
      envIntensity: 1.0,
    },
    variants: {
      metal: 'metal_brushed_gold',
      wood: 'wood_espresso',
      ceramic: 'ceramic_dark',
      stone: 'stone_nero',
    },
    furnishingMood: 'royal',
  },

  // ================= LIVING ROOM =================
  {
    id: 'living-contemporary-luxury',
    roomType: 'living',
    name: 'Contemporary Luxury',
    tagline: 'Calacatta Floors & Sectional Sofa',
    description:
      'Spacious entertaining lounge with L-shaped sectional sofa, marble coffee table, fluted TV console, and crystal chandelier.',
    badge: 'Most Popular',
    palette: ['#f3f0ea', '#43464b', '#d4a359'],
    floorTileId: 'vrm-calacatta-oro',
    mainWallTileId: 'vrm-roman-travertine',
    featureWallTileId: 'vrm-pietra-grey',
    lighting: {
      preset: 'daylight',
      intensity: 1.08,
      ambianceId: 'amb-luxury-daylight',
      warmth: 0.05,
      envIntensity: 1.05,
    },
    variants: {
      metal: 'metal_brushed_gold',
      wood: 'wood_walnut',
      ceramic: 'ceramic_gloss_white',
      stone: 'stone_calacatta',
    },
    furnishingMood: 'contemporary',
  },
  {
    id: 'living-italian-marble',
    roomType: 'living',
    name: 'Italian Marble',
    tagline: 'Statuario Slabs & Gold Accents',
    description:
      'Gallery-grade Italian marble living hall with book-matched Statuario feature wall, royal sofa, and warm hospitality glow.',
    badge: 'Showstopper',
    palette: ['#f6f7f8', '#d4a359', '#d8cbb8'],
    floorTileId: 'vrm-statuario-venato',
    mainWallTileId: 'vrm-calacatta-oro',
    featureWallTileId: 'vrm-statuario-venato',
    lighting: {
      preset: 'warm',
      intensity: 1.15,
      ambianceId: 'amb-royal-warm',
      warmth: 0.2,
      envIntensity: 1.1,
    },
    variants: {
      metal: 'metal_brushed_gold',
      wood: 'wood_walnut',
      ceramic: 'ceramic_gloss_white',
      stone: 'stone_calacatta',
    },
    furnishingMood: 'royal',
  },
  {
    id: 'living-modern-minimalist',
    roomType: 'living',
    name: 'Modern Minimalist',
    tagline: 'Terrazzo Mist & Arc Floor Lamp',
    description:
      'Clean architectural living room with terrazzo flooring, streamlined seating, fiddle-fig greenery, and cool daylight.',
    badge: 'Airy',
    palette: ['#d4d0c8', '#7d8c7d', '#8d9093'],
    floorTileId: 'vrm-venetian-terrazzo',
    mainWallTileId: 'vrm-statuario-venato',
    featureWallTileId: 'vrm-fluted-sage',
    lighting: {
      preset: 'cool',
      intensity: 1.05,
      ambianceId: 'amb-modern-cool',
      warmth: -0.05,
      envIntensity: 1.0,
    },
    variants: {
      metal: 'metal_matte_black',
      wood: 'wood_natural_oak',
      ceramic: 'ceramic_matte_white',
      stone: 'stone_pietra',
    },
    furnishingMood: 'minimalist',
  },
  {
    id: 'living-grand-living',
    roomType: 'living',
    name: 'Grand Living',
    tagline: 'Pietra Grey & Illuminated Display',
    description:
      'Statement double-seating lounge with illuminated display cabinet, brass side tables, and golden-hour ambiance.',
    badge: 'Spacious',
    palette: ['#43464b', '#d4a359', '#b9936c'],
    floorTileId: 'vrm-pietra-grey',
    mainWallTileId: 'vrm-roman-travertine',
    featureWallTileId: 'vrm-calacatta-oro',
    lighting: {
      preset: 'warm',
      intensity: 1.1,
      ambianceId: 'amb-golden-hour',
      warmth: 0.25,
      envIntensity: 1.05,
    },
    variants: {
      metal: 'metal_brushed_bronze',
      wood: 'wood_espresso',
      ceramic: 'ceramic_dark',
      stone: 'stone_nero',
    },
    furnishingMood: 'royal',
  },

  // ================= KITCHEN =================
  {
    id: 'kitchen-modern-culinary',
    roomType: 'kitchen',
    name: 'Modern Culinary',
    tagline: 'Statuario Backsplash & Matte Black',
    description:
      'Sleek chef-ready kitchen with fluted base cabinets, marble island, tall pantry, stainless appliances, and brass pendants.',
    badge: 'Most Popular',
    palette: ['#f6f7f8', '#43464b', '#d4a359'],
    floorTileId: 'vrm-loft-concrete',
    mainWallTileId: 'vrm-statuario-venato',
    featureWallTileId: 'vrm-fluted-sage',
    lighting: {
      preset: 'daylight',
      intensity: 1.1,
      ambianceId: 'amb-luxury-daylight',
      warmth: 0,
      envIntensity: 1.05,
    },
    variants: {
      metal: 'metal_matte_black',
      wood: 'wood_walnut',
      ceramic: 'ceramic_gloss_white',
      stone: 'stone_calacatta',
    },
    furnishingMood: 'modern',
  },
  {
    id: 'kitchen-marble-chef',
    roomType: 'kitchen',
    name: "Marble Chef's Kitchen",
    tagline: 'Calacatta Oro & Brushed Gold',
    description:
      'Luminous luxury kitchen featuring Calacatta Oro floors and backsplash, white lacquer cabinetry, and warm pendant lighting.',
    badge: 'Luxury',
    palette: ['#f3f0ea', '#d4a359', '#e5dfd3'],
    floorTileId: 'vrm-calacatta-oro',
    mainWallTileId: 'vrm-calacatta-oro',
    featureWallTileId: 'vrm-statuario-venato',
    lighting: {
      preset: 'warm',
      intensity: 1.12,
      ambianceId: 'amb-royal-warm',
      warmth: 0.15,
      envIntensity: 1.05,
    },
    variants: {
      metal: 'metal_brushed_gold',
      wood: 'wood_white_lacquer',
      ceramic: 'ceramic_gloss_white',
      stone: 'stone_calacatta',
    },
    furnishingMood: 'royal',
  },
  {
    id: 'kitchen-warm-minimalist',
    roomType: 'kitchen',
    name: 'Warm Minimalist',
    tagline: 'Nordic Oak & Travertine',
    description:
      'Organic Scandinavian kitchen with warm oak floors, travertine backsplash, and natural timber cabinetry.',
    badge: 'Cozy',
    palette: ['#b9936c', '#d8cbb8', '#f6f7f8'],
    floorTileId: 'vrm-nordic-oak',
    mainWallTileId: 'vrm-roman-travertine',
    featureWallTileId: 'vrm-fluted-sage',
    lighting: {
      preset: 'warm',
      intensity: 1.02,
      ambianceId: 'amb-spa-serenity',
      warmth: 0.12,
      envIntensity: 0.98,
    },
    variants: {
      metal: 'metal_brushed_nickel',
      wood: 'wood_natural_oak',
      ceramic: 'ceramic_matte_white',
      stone: 'stone_travertine',
    },
    furnishingMood: 'minimalist',
  },
];

export function getStylesForRoomType(roomType: CustomRoomType): RoomStylePreset[] {
  return ROOM_STYLE_PRESETS.filter((s) => s.roomType === roomType);
}

export function getStylePresetById(styleId?: string): RoomStylePreset | undefined {
  if (!styleId) return undefined;
  return ROOM_STYLE_PRESETS.find((s) => s.id === styleId);
}
