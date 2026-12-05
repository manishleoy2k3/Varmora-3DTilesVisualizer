export type AssetCategory =
  | 'bathroom'
  | 'bedroom'
  | 'living'
  | 'lighting'
  | 'architectural'
  | 'decorative';

export type AssetSubCategory =
  // Bathroom
  | 'bathtub'
  | 'shower_system'
  | 'shower_enclosure'
  | 'faucet'
  | 'washbasin'
  | 'commode'
  | 'bidet'
  | 'vanity'
  | 'mirror'
  | 'towel_rack'
  | 'accessories'
  | 'storage_cabinet'
  | 'shower_bench'
  // Bedroom
  | 'bed'
  | 'headboard'
  | 'bedside_table'
  | 'wardrobe'
  | 'dressing_table'
  | 'lounge_chair'
  | 'bench'
  // Living
  | 'sofa'
  | 'armchair'
  | 'coffee_table'
  | 'side_table'
  | 'tv_console'
  | 'display_cabinet'
  // Lighting & Architectural & Decorative
  | 'chandelier'
  | 'pendant_light'
  | 'wall_light'
  | 'spotlight'
  | 'door'
  | 'window'
  | 'niche'
  | 'plant'
  | 'rug'
  | 'towels'
  | 'tray';

export type QualityTier = 'standard' | 'luxury' | 'ultra_luxury';

export type MaterialSlotName =
  | 'metal_primary'
  | 'metal_accent'
  | 'ceramic_body'
  | 'wood_cabinet'
  | 'stone_counter'
  | 'glass_clear'
  | 'mirror_surface'
  | 'led_emissive'
  | 'fabric_linen'
  | 'accent_amber';

export interface MaterialVariantOption {
  id: string;
  label: string;
  slot: MaterialSlotName;
  colorHex: string;
  metalness: number;
  roughness: number;
  clearcoat?: number;
  emissiveHex?: string;
  emissiveIntensity?: number;
}

export interface AssetMetadata {
  assetId: string;
  assetName: string;
  category: AssetCategory;
  subCategory: AssetSubCategory;
  roomTypes: ('bathroom' | 'bedroom' | 'living' | 'kitchen' | 'commercial')[];
  styleTags: string[];
  assetUrl: string;
  thumbnailUrl: string;
  manufacturer: string;
  licenseType: string;
  width: number;
  height: number;
  depth: number;
  defaultPosition: [number, number, number];
  defaultRotation: [number, number, number];
  defaultScale: [number, number, number];
  collisionEnabled: boolean;
  /** True for plumbing fixtures that should stay snapped to wall/floor zones */
  plumbingConstrained?: boolean;
  /** Allowed material variant IDs per slot */
  materialVariants: {
    metal?: string[];
    wood?: string[];
    ceramic?: string[];
    stone?: string[];
  };
  defaultVariantIds: {
    metal?: string;
    wood?: string;
    ceramic?: string;
    stone?: string;
  };
  qualityTier: QualityTier;
  isActive: boolean;
}

export interface PlacedAsset {
  instanceId: string;
  assetId: string;
  label: string;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  variants: {
    metal?: string;
    wood?: string;
    ceramic?: string;
    stone?: string;
  };
  locked?: boolean;
}
