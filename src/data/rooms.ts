import { SurfaceDefinition, SurfaceId } from '@/types/scene';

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
    id: 'modern-luxury-bathroom',
    name: 'Modern Luxury Bathroom',
    category: 'bathroom',
    dimensionsM: { width: 3.6, depth: 3.0, height: 2.8 },
    description: 'Walk-in glass shower, floating walnut vanity, backlit mirror & wall-hung WC.',
    cameraEye: [0.25, 1.55, 0.35],
    surfaces: [
      { id: 'floor', label: 'Floor', widthM: 3.6, heightM: 3.0, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'Back Wall (Vanity)', widthM: 3.6, heightM: 2.8, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Shower Feature Wall', widthM: 1.5, heightM: 2.8, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Left Wall (Window)', widthM: 3.0, heightM: 2.8, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Right Wall (Door)', widthM: 3.0, heightM: 2.8, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'Front Wall', widthM: 3.6, heightM: 2.8, compatibleApplication: 'wall' },
    ],
  },
  {
    id: 'minimalist-spa-bathroom',
    name: 'Minimalist Spa Bathroom',
    category: 'bathroom',
    dimensionsM: { width: 3.2, depth: 2.8, height: 2.8 },
    description: 'Compact architectural spa bath with freestanding tub & stone niche.',
    cameraEye: [0.15, 1.55, 0.3],
    surfaces: [
      { id: 'floor', label: 'Spa Floor', widthM: 3.2, heightM: 2.8, compatibleApplication: 'floor' },
      { id: 'back_wall', label: 'Vanity & Tub Wall', widthM: 3.2, heightM: 2.8, compatibleApplication: 'wall' },
      { id: 'shower_wall', label: 'Feature Accent Panel', widthM: 1.4, heightM: 2.8, compatibleApplication: 'wall' },
      { id: 'left_wall', label: 'Window Wall', widthM: 2.8, heightM: 2.8, compatibleApplication: 'wall' },
      { id: 'right_wall', label: 'Entrance Wall', widthM: 2.8, heightM: 2.8, compatibleApplication: 'wall' },
      { id: 'front_wall', label: 'Front Wall', widthM: 3.2, heightM: 2.8, compatibleApplication: 'wall' },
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

export function getRoomSurfaces(roomTemplateId: string): SurfaceDefinition[] {
  return getRoomTemplateById(roomTemplateId).surfaces;
}

export function getSurfaceLabel(roomTemplateId: string, surfaceId: SurfaceId): string {
  const found = getRoomSurfaces(roomTemplateId).find((s) => s.id === surfaceId);
  return found?.label ?? surfaceId;
}
