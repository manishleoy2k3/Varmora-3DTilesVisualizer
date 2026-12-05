import { SceneConfig, SurfaceDefinition, SurfaceId } from '@/types/scene';

export type RoomCategory =
  | 'bathroom'
  | 'bedroom'
  | 'living'
  | 'kitchen'
  | 'commercial';

export interface RoomTemplateDefinition {
  id: string;
  name: string;
  category: RoomCategory;
  dimensionsM: { width: number; depth: number; height: number };
  description: string;
  cameraEye: [number, number, number];
  surfaces: SurfaceDefinition[];
}

export const ROOM_TEMPLATES: RoomTemplateDefinition[] = [
  {
    id: 'royal-marble-spa',
    name: 'Royal Marble Spa (Bathroom)',
    category: 'bathroom',
    dimensionsM: { width: 4.4, depth: 3.8, height: 3.0 },
    description:
      'Flagship 5-star suite bath with freestanding oval tub, rainfall shower enclosure, fluted double vanity, dual backlit mirrors & wall-hung WC.',
    cameraEye: [0.35, 1.62, 0.75],
    surfaces: [
      { id: 'floor', label: 'Floor', widthM: 4.4, heightM: 3.8, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'Back Wall (Vanity)', widthM: 4.4, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Shower Feature Wall', widthM: 1.5, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Left Wall (Tub & Window)', widthM: 3.8, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Right Wall (Door)', widthM: 3.8, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'Front Wall', widthM: 4.4, heightM: 3.0, compatibleApplication: 'wall' },
    ],
  },
  {
    id: 'contemporary-luxury-bathroom',
    name: 'Contemporary Luxury (Bathroom)',
    category: 'bathroom',
    dimensionsM: { width: 4.0, depth: 3.4, height: 2.9 },
    description:
      'Walk-in glass shower with matte-black fittings, floating vanity, rectangular basin & backlit mirror.',
    cameraEye: [0.25, 1.6, 0.55],
    surfaces: [
      { id: 'floor', label: 'Floor', widthM: 4.0, heightM: 3.4, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'Back Wall (Vanity)', widthM: 4.0, heightM: 2.9, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Shower Feature Wall', widthM: 1.45, heightM: 2.9, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Left Wall (Window)', widthM: 3.4, heightM: 2.9, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Right Wall (Door)', widthM: 3.4, heightM: 2.9, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'Front Wall', widthM: 4.0, heightM: 2.9, compatibleApplication: 'wall' },
    ],
  },
  {
    id: 'italian-stone-luxury',
    name: 'Italian Stone Luxury (Bathroom)',
    category: 'bathroom',
    dimensionsM: { width: 4.2, depth: 3.6, height: 3.0 },
    description:
      'Travertine & warm walnut hospitality suite with brushed brass fittings, freestanding tub & rainfall shower.',
    cameraEye: [0.3, 1.6, 0.65],
    surfaces: [
      { id: 'floor', label: 'Floor', widthM: 4.2, heightM: 3.6, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'Back Wall (Vanity)', widthM: 4.2, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Shower Feature Wall', widthM: 1.5, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Left Wall (Window)', widthM: 3.6, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Right Wall (Door)', widthM: 3.6, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'Front Wall', widthM: 4.2, heightM: 3.0, compatibleApplication: 'wall' },
    ],
  },
  {
    id: 'dark-royal-bathroom',
    name: 'Dark Royal (Bathroom)',
    category: 'bathroom',
    dimensionsM: { width: 4.2, depth: 3.6, height: 3.0 },
    description:
      'Dramatic dark stone surfaces, brushed bronze fittings, obsidian fluted double vanity & statement mirrors.',
    cameraEye: [0.3, 1.6, 0.65],
    surfaces: [
      { id: 'floor', label: 'Floor', widthM: 4.2, heightM: 3.6, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'Back Wall (Vanity)', widthM: 4.2, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Shower Feature Wall', widthM: 1.5, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Left Wall (Window)', widthM: 3.6, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Right Wall (Door)', widthM: 3.6, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'Front Wall', widthM: 4.2, heightM: 3.0, compatibleApplication: 'wall' },
    ],
  },
  {
    id: 'presidential-suite-bathroom',
    name: 'Presidential Suite (Bathroom)',
    category: 'bathroom',
    dimensionsM: { width: 5.0, depth: 4.2, height: 3.1 },
    description:
      'Ultra-luxury suite bath with rolled-rim royal tub, double vanity, octagonal mirrors, wall sconces & spacious marble floor.',
    cameraEye: [0.35, 1.65, 0.9],
    surfaces: [
      { id: 'floor', label: 'Grand Suite Floor', widthM: 5.0, heightM: 4.2, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'Back Wall (Vanity)', widthM: 5.0, heightM: 3.1, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Shower Feature Wall', widthM: 1.6, heightM: 3.1, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Left Wall (Window)', widthM: 4.2, heightM: 3.1, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Right Wall (Door)', widthM: 4.2, heightM: 3.1, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'Front Wall', widthM: 5.0, heightM: 3.1, compatibleApplication: 'wall' },
    ],
  },
  {
    id: 'premium-compact-bathroom',
    name: 'Premium Compact (Bathroom)',
    category: 'bathroom',
    dimensionsM: { width: 3.2, depth: 2.8, height: 2.8 },
    description:
      'Space-efficient luxury bath with compact floating vanity, glass shower enclosure, rain shower & wall-hung WC.',
    cameraEye: [0.15, 1.55, 0.35],
    surfaces: [
      { id: 'floor', label: 'Floor', widthM: 3.2, heightM: 2.8, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'Back Wall (Vanity)', widthM: 3.2, heightM: 2.8, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Shower Feature Wall', widthM: 1.35, heightM: 2.8, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Left Wall (Window)', widthM: 2.8, heightM: 2.8, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Right Wall (Door)', widthM: 2.8, heightM: 2.8, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'Front Wall', widthM: 3.2, heightM: 2.8, compatibleApplication: 'wall' },
    ],
  },
  // ==================== LUXURY BEDROOM LIBRARY (6 TEMPLATES) ====================
  {
    id: 'presidential-suite-bedroom',
    name: 'Presidential Suite (Bedroom)',
    category: 'bedroom',
    dimensionsM: { width: 5.2, depth: 4.6, height: 3.1 },
    description: 'Four Seasons inspired king suite with tufted headboard, brass chandelier, wardrobe, end-of-bed bench & curtains.',
    cameraEye: [0.0, 1.62, 1.0],
    surfaces: [
      { id: 'floor', label: 'Suite Floor', widthM: 5.2, heightM: 4.6, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'Headboard Feature Wall', widthM: 5.2, heightM: 3.1, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Headboard Center Slab', widthM: 2.8, heightM: 3.1, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Window & Curtains Wall', widthM: 4.6, heightM: 3.1, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Wardrobe & Door Wall', widthM: 4.6, heightM: 3.1, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'Media / Dresser Wall', widthM: 5.2, heightM: 3.1, compatibleApplication: 'wall' },
    ],
  },
  {
    id: 'contemporary-luxury-bedroom',
    name: 'Contemporary Luxury (Bedroom)',
    category: 'bedroom',
    dimensionsM: { width: 4.8, depth: 4.2, height: 3.0 },
    description: 'Modern king suite with upholstered headboard, floating-feel nightstands, TV console & floor-to-ceiling curtains.',
    cameraEye: [0.0, 1.6, 0.85],
    surfaces: [
      { id: 'floor', label: 'Bedroom Floor', widthM: 4.8, heightM: 4.2, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'Headboard Feature Wall', widthM: 4.8, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Center Accent Slab', widthM: 2.4, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Window Wall', widthM: 4.2, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Wardrobe Wall', widthM: 4.2, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'TV Console Wall', widthM: 4.8, heightM: 3.0, compatibleApplication: 'wall' },
    ],
  },
  {
    id: 'minimalist-elegance-bedroom',
    name: 'Minimalist Elegance (Bedroom)',
    category: 'bedroom',
    dimensionsM: { width: 4.6, depth: 4.0, height: 3.0 },
    description: 'Aman-inspired serene neutral queen suite with natural oak accents, warm lamps & open tiled floor.',
    cameraEye: [0.0, 1.58, 0.8],
    surfaces: [
      { id: 'floor', label: 'Bedroom Floor', widthM: 4.6, heightM: 4.0, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'Headboard Wall', widthM: 4.6, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Center Feature Slab', widthM: 2.2, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Window Wall', widthM: 4.0, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Wardrobe Wall', widthM: 4.0, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'Front Wall', widthM: 4.6, heightM: 3.0, compatibleApplication: 'wall' },
    ],
  },
  {
    id: 'dark-royal-bedroom',
    name: 'Dark Royal Suite (Bedroom)',
    category: 'bedroom',
    dimensionsM: { width: 5.0, depth: 4.4, height: 3.1 },
    description: 'Dramatic espresso & bronze channeled king bed, marble feature wall & warm architectural glow.',
    cameraEye: [0.0, 1.6, 0.9],
    surfaces: [
      { id: 'floor', label: 'Suite Floor', widthM: 5.0, heightM: 4.4, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'Marble Feature Wall', widthM: 5.0, heightM: 3.1, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Bookmatch Center Slab', widthM: 2.6, heightM: 3.1, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Window Wall', widthM: 4.4, heightM: 3.1, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Wardrobe Wall', widthM: 4.4, heightM: 3.1, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'Front Wall', widthM: 5.0, heightM: 3.1, compatibleApplication: 'wall' },
    ],
  },
  {
    id: 'walkin-wardrobe-bedroom',
    name: 'Walk-In Wardrobe Suite (Bedroom)',
    category: 'bedroom',
    dimensionsM: { width: 5.2, depth: 4.6, height: 3.1 },
    description: 'King suite featuring illuminated glass-door walk-in wardrobe, marble dressing console & full-length mirror.',
    cameraEye: [0.0, 1.6, 0.95],
    surfaces: [
      { id: 'floor', label: 'Suite Floor', widthM: 5.2, heightM: 4.6, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'Headboard Wall', widthM: 5.2, heightM: 3.1, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Center Feature Slab', widthM: 2.6, heightM: 3.1, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Window Wall', widthM: 4.6, heightM: 3.1, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Illuminated Wardrobe Wall', widthM: 4.6, heightM: 3.1, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'Dressing Wall', widthM: 5.2, heightM: 3.1, compatibleApplication: 'wall' },
    ],
  },
  {
    id: 'grand-luxury-bedroom',
    name: 'Grand Luxury Suite (Bedroom)',
    category: 'bedroom',
    dimensionsM: { width: 5.6, depth: 5.0, height: 3.2 },
    description: 'Ultra-luxury suite with king bed, lounge seating corner, walk-in wardrobe, dressing table & chandelier.',
    cameraEye: [0.0, 1.62, 1.15],
    surfaces: [
      { id: 'floor', label: 'Grand Suite Floor', widthM: 5.6, heightM: 5.0, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'Headboard Wall', widthM: 5.6, heightM: 3.2, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Center Bookmatch Slab', widthM: 2.8, heightM: 3.2, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Window Lounge Wall', widthM: 5.0, heightM: 3.2, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Walk-In Wardrobe Wall', widthM: 5.0, heightM: 3.2, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'Dressing & Media Wall', widthM: 5.6, heightM: 3.2, compatibleApplication: 'wall' },
    ],
  },
  // ==================== LUXURY LIVING ROOM LIBRARY (4 TEMPLATES) ====================
  {
    id: 'presidential-living-room',
    name: 'Presidential Living Room',
    category: 'living',
    dimensionsM: { width: 5.8, depth: 5.2, height: 3.2 },
    description: 'Grand 5-star suite lounge with L-sectional sofa, twin armchairs, marble coffee table, fluted TV wall & chandelier.',
    cameraEye: [0.0, 1.62, 1.25],
    surfaces: [
      { id: 'floor', label: 'Grand Living Floor', widthM: 5.8, heightM: 5.2, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'TV Feature Wall', widthM: 5.8, heightM: 3.2, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Bookmatch Media Slab', widthM: 2.8, heightM: 3.2, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Balcony Window Wall', widthM: 5.2, heightM: 3.2, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Hallway & Display Wall', widthM: 5.2, heightM: 3.2, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'Sofa Backdrop Wall', widthM: 5.8, heightM: 3.2, compatibleApplication: 'wall' },
    ],
  },
  {
    id: 'contemporary-living-room',
    name: 'Contemporary Luxury (Living)',
    category: 'living',
    dimensionsM: { width: 5.2, depth: 4.6, height: 3.1 },
    description: 'Sleek hospitality lounge with sculptural sofa, arc floor lamp, fluted media console & indoor ficus.',
    cameraEye: [0.0, 1.6, 1.0],
    surfaces: [
      { id: 'floor', label: 'Main Living Floor', widthM: 5.2, heightM: 4.6, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'TV Feature Wall', widthM: 5.2, heightM: 3.1, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Media Accent Panel', widthM: 2.5, heightM: 3.1, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Window Wall', widthM: 4.6, heightM: 3.1, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Corridor Wall', widthM: 4.6, heightM: 3.1, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'Front Wall', widthM: 5.2, heightM: 3.1, compatibleApplication: 'wall' },
    ],
  },
  {
    id: 'italian-royal-living',
    name: 'Italian Royal (Living)',
    category: 'living',
    dimensionsM: { width: 5.4, depth: 4.8, height: 3.2 },
    description: 'Warm travertine & brushed brass salon with royal 3-seater sofa, marble coffee table & illuminated display cabinet.',
    cameraEye: [0.0, 1.6, 1.1],
    surfaces: [
      { id: 'floor', label: 'Salon Floor', widthM: 5.4, heightM: 4.8, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'Feature Marble Wall', widthM: 5.4, heightM: 3.2, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Center Bookmatch Slab', widthM: 2.6, heightM: 3.2, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Window Wall', widthM: 4.8, heightM: 3.2, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Display Wall', widthM: 4.8, heightM: 3.2, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'Front Wall', widthM: 5.4, heightM: 3.2, compatibleApplication: 'wall' },
    ],
  },
  {
    id: 'modern-minimalist-living',
    name: 'Modern Minimalist (Living)',
    category: 'living',
    dimensionsM: { width: 5.0, depth: 4.4, height: 3.0 },
    description: 'Airy minimalist lounge with maximum open tiled floor visibility, low-profile seating & natural oak accents.',
    cameraEye: [0.0, 1.58, 0.95],
    surfaces: [
      { id: 'floor', label: 'Living Floor', widthM: 5.0, heightM: 4.4, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'Media Wall', widthM: 5.0, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Center Slab', widthM: 2.4, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Window Wall', widthM: 4.4, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Hallway Wall', widthM: 4.4, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'Front Wall', widthM: 5.0, heightM: 3.0, compatibleApplication: 'wall' },
    ],
  },
  {
    id: 'modern-living-room',
    name: 'Modern Living Room',
    category: 'living',
    dimensionsM: { width: 4.8, depth: 4.2, height: 3.0 },
    description: 'Spacious contemporary living lounge with TV feature wall, sofa & coffee table.',
    cameraEye: [0.0, 1.55, 0.7],
    surfaces: [
      { id: 'floor', label: 'Main Living Floor', widthM: 4.8, heightM: 4.2, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'TV Feature Wall', widthM: 4.8, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Media Accent Panel', widthM: 2.2, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Balcony Window Wall', widthM: 4.2, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Hallway Wall', widthM: 4.2, heightM: 3.0, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'Sofa Back Wall', widthM: 4.8, heightM: 3.0, compatibleApplication: 'wall' },
    ],
  },
  {
    id: 'modern-kitchen',
    name: 'Modern Modular Kitchen',
    category: 'kitchen',
    dimensionsM: { width: 4.0, depth: 3.4, height: 2.9 },
    description: 'L-shaped modular kitchen with island counter, backsplash & pendant lights.',
    cameraEye: [0.3, 1.55, 0.5],
    surfaces: [
      { id: 'floor', label: 'Kitchen Floor', widthM: 4.0, heightM: 3.4, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'Cooking Backsplash Wall', widthM: 4.0, heightM: 2.9, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Hob Accent Backsplash', widthM: 1.6, heightM: 2.9, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Window Counter Wall', widthM: 3.4, heightM: 2.9, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Pantry & Door Wall', widthM: 3.4, heightM: 2.9, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'Dining Pass Wall', widthM: 4.0, heightM: 2.9, compatibleApplication: 'wall' },
    ],
  },
  {
    id: 'master-bedroom',
    name: 'Master Bedroom Suite',
    category: 'bedroom',
    dimensionsM: { width: 4.4, depth: 3.8, height: 2.9 },
    description: 'Luxury master suite with upholstered king bed, side tables & feature headboard wall.',
    cameraEye: [0.0, 1.55, 0.6],
    surfaces: [
      { id: 'floor', label: 'Bedroom Floor', widthM: 4.4, heightM: 3.8, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'Headboard Feature Wall', widthM: 4.4, heightM: 2.9, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Headboard Center Slab', widthM: 2.0, heightM: 2.9, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Window Wall', widthM: 3.8, heightM: 2.9, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Wardrobe & Door Wall', widthM: 3.8, heightM: 2.9, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'TV / Dresser Wall', widthM: 4.4, heightM: 2.9, compatibleApplication: 'wall' },
    ],
  },
  {
    id: 'commercial-lobby',
    name: 'Commercial Hotel Lobby',
    category: 'commercial',
    dimensionsM: { width: 5.4, depth: 4.6, height: 3.4 },
    description: 'Grand reception foyer with stone reception desk, architectural columns & lounge.',
    cameraEye: [0.0, 1.6, 0.8],
    surfaces: [
      { id: 'floor', label: 'Lobby Grand Floor', widthM: 5.4, heightM: 4.6, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'Reception Backdrop Wall', widthM: 5.4, heightM: 3.4, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Bookmatch Center Slab', widthM: 2.4, heightM: 3.4, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Glazed Facade Wall', widthM: 4.6, heightM: 3.4, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Corridor Wall', widthM: 4.6, heightM: 3.4, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'Entrance Wall', widthM: 5.4, heightM: 3.4, compatibleApplication: 'wall' },
    ],
  },
];

export function getRoomTemplateById(id: string): RoomTemplateDefinition {
  return ROOM_TEMPLATES.find((r) => r.id === id) ?? ROOM_TEMPLATES[0];
}

export function getEffectiveRoomDimensions(scene: Pick<SceneConfig, 'roomTemplateId' | 'customDimensions'>) {
  const tmpl = getRoomTemplateById(scene.roomTemplateId);
  return scene.customDimensions ?? tmpl.dimensionsM;
}

export function getRoomSurfaces(roomTemplateId: string, customDimensions?: SceneConfig['customDimensions']): SurfaceDefinition[] {
  const base = getRoomTemplateById(roomTemplateId).surfaces;
  if (!customDimensions) return base;
  const { width: W, depth: D, height: H } = customDimensions;
  return base.map((s) => {
    if (s.id === 'floor') return { ...s, widthM: W, heightM: D };
    if (s.id === 'back_wall' || s.id === 'front_wall') return { ...s, widthM: W, heightM: H };
    if (s.id === 'left_wall' || s.id === 'right_wall') return { ...s, widthM: D, heightM: H };
    if (s.id === 'shower_wall') return { ...s, widthM: Math.min(s.widthM, W * 0.42), heightM: H };
    return s;
  });
}

export function getSurfaceLabel(roomTemplateId: string, surfaceId: SurfaceId): string {
  const found = getRoomSurfaces(roomTemplateId).find((s) => s.id === surfaceId);
  return found?.label ?? surfaceId;
}
