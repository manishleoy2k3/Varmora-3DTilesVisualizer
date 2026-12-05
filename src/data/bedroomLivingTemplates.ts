import { PlacedAsset } from '@/types/asset';
import { getBathroomFurnitureForTemplate } from './bathroomTemplates';
import { getRoomTemplateById } from './rooms';

function buildBedroomLayout(
  W: number,
  D: number,
  H: number,
  opts: {
    bedAsset: string;
    wardrobeAsset: string;
    wood: string;
    metal: string;
    stone: string;
    includeTv?: boolean;
    includeDressing?: boolean;
    includeLounge?: boolean;
    includeChandelier?: boolean;
  }
): PlacedAsset[] {
  const halfW = W / 2;
  const halfD = D / 2;
  const backZ = -halfD + 0.01;

  const items: PlacedAsset[] = [
    {
      instanceId: 'bed-1',
      assetId: opts.bedAsset,
      label: 'Luxury King / Queen Bed',
      position: [0, 0, backZ],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { wood: opts.wood, metal: opts.metal },
    },
    {
      instanceId: 'nightstand-left',
      assetId: 'bedside-table-luxury',
      label: 'Left Bedside Table',
      position: [-1.72, 0, backZ + 0.28],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { wood: opts.wood, stone: opts.stone, metal: opts.metal },
    },
    {
      instanceId: 'nightstand-right',
      assetId: 'bedside-table-luxury',
      label: 'Right Bedside Table',
      position: [1.72, 0, backZ + 0.28],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { wood: opts.wood, stone: opts.stone, metal: opts.metal },
    },
    {
      instanceId: 'lamp-left',
      assetId: 'bedside-lamp-designer',
      label: 'Left Bedside Lamp',
      position: [-1.72, 0.54, backZ + 0.28],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { ceramic: 'ceramic_gloss_white', metal: opts.metal },
    },
    {
      instanceId: 'lamp-right',
      assetId: 'bedside-lamp-designer',
      label: 'Right Bedside Lamp',
      position: [1.72, 0.54, backZ + 0.28],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { ceramic: 'ceramic_gloss_white', metal: opts.metal },
    },
    {
      instanceId: 'bench-1',
      assetId: 'bedroom-bench-tufted',
      label: 'End-of-Bed Bench',
      position: [0, 0, backZ + 2.52],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { metal: opts.metal },
    },
    {
      instanceId: 'wardrobe-1',
      assetId: opts.wardrobeAsset,
      label: 'Suite Wardrobe',
      position: [halfW - 0.02, 0, -0.55],
      rotation: [0, -Math.PI / 2, 0],
      scale: [1, 1, 1],
      variants: { wood: opts.wood, metal: opts.metal },
    },
    {
      instanceId: 'curtains-1',
      assetId: 'curtains-floor-to-ceiling',
      label: 'Floor-to-Ceiling Curtains',
      position: [-halfW + 0.08, 0, 0.15],
      rotation: [0, Math.PI / 2, 0],
      scale: [1, H / 2.9, 1],
      variants: {},
    },
    {
      instanceId: 'rug-1',
      assetId: 'rug-luxury-woven',
      label: 'Woven Suite Area Rug',
      position: [0, 0.004, backZ + 1.45],
      rotation: [0, 0, 0],
      scale: [1.05, 1, 0.95],
      variants: {},
    },
    {
      instanceId: 'plant-1',
      assetId: 'plant-fiddle-fig',
      label: 'Indoor Ficus Planter',
      position: [-halfW + 0.52, 0, -halfD + 0.52],
      rotation: [0, 0, 0],
      scale: [0.9, 0.9, 0.9],
      variants: { ceramic: 'ceramic_matte_white' },
    },
  ];

  if (opts.includeChandelier) {
    items.push({
      instanceId: 'chandelier-1',
      assetId: 'chandelier-hotel-crystal',
      label: 'Suite Chandelier',
      position: [0, H - 0.58, 0.1],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { metal: opts.metal },
    });
  }

  if (opts.includeTv) {
    items.push({
      instanceId: 'tv-console-1',
      assetId: 'tv-console-fluted',
      label: 'Media Console & OLED TV',
      position: [0, 0, halfD - 0.02],
      rotation: [0, Math.PI, 0],
      scale: [0.92, 0.92, 0.92],
      variants: { wood: opts.wood, stone: opts.stone },
    });
  }

  if (opts.includeDressing) {
    items.push(
      {
        instanceId: 'dressing-1',
        assetId: 'dressing-table-vanity',
        label: 'Dressing Table & Stool',
        position: [-1.15, 0, halfD - 0.28],
        rotation: [0, Math.PI, 0],
        scale: [1, 1, 1],
        variants: { wood: opts.wood, stone: opts.stone, metal: opts.metal },
      },
      {
        instanceId: 'mirror-full-1',
        assetId: 'mirror-full-length',
        label: 'Full-Length Mirror',
        position: [1.45, 0.98, halfD - 0.03],
        rotation: [0, Math.PI, 0],
        scale: [1, 1, 1],
        variants: { metal: opts.metal },
      }
    );
  }

  if (opts.includeLounge) {
    items.push(
      {
        instanceId: 'lounge-chair-1',
        assetId: 'armchair-lounge-designer',
        label: 'Bedroom Lounge Chair',
        position: [-halfW + 0.85, 0, halfD - 0.85],
        rotation: [0, Math.PI * 0.75, 0],
        scale: [1, 1, 1],
        variants: { metal: opts.metal },
      },
      {
        instanceId: 'side-table-1',
        assetId: 'side-table-brass',
        label: 'Lounge Side Table',
        position: [-halfW + 1.55, 0, halfD - 0.72],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        variants: { stone: opts.stone, metal: opts.metal },
      }
    );
  }

  return items;
}

function buildLivingLayout(
  W: number,
  D: number,
  H: number,
  opts: {
    sofaAsset: string;
    wood: string;
    metal: string;
    stone: string;
    includeDisplay?: boolean;
    includeChandelier?: boolean;
    includeArmchairs?: boolean;
  }
): PlacedAsset[] {
  const halfW = W / 2;
  const halfD = D / 2;

  const items: PlacedAsset[] = [
    {
      instanceId: 'tv-console-1',
      assetId: 'tv-console-fluted',
      label: 'Fluted Media Console & TV',
      position: [0, 0, -halfD + 0.02],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { wood: opts.wood, stone: opts.stone },
    },
    {
      instanceId: 'sofa-1',
      assetId: opts.sofaAsset,
      label: 'Luxury Living Sofa',
      position: [0, 0, 1.05],
      rotation: [0, Math.PI, 0],
      scale: [1, 1, 1],
      variants: { wood: opts.wood, metal: opts.metal },
    },
    {
      instanceId: 'coffee-table-1',
      assetId: 'coffee-table-marble',
      label: 'Marble Plinth Coffee Table',
      position: [0, 0, -0.15],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { stone: opts.stone, metal: opts.metal },
    },
    {
      instanceId: 'side-table-1',
      assetId: 'side-table-brass',
      label: 'Brass Side Table',
      position: [1.62, 0, 1.0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { stone: opts.stone, metal: opts.metal },
    },
    {
      instanceId: 'rug-1',
      assetId: 'rug-luxury-woven',
      label: 'Woven Area Rug',
      position: [0, 0.004, 0.2],
      rotation: [0, 0, 0],
      scale: [1.05, 1, 1.0],
      variants: {},
    },
    {
      instanceId: 'curtains-1',
      assetId: 'curtains-floor-to-ceiling',
      label: 'Balcony Curtains',
      position: [-halfW + 0.08, 0, 0],
      rotation: [0, Math.PI / 2, 0],
      scale: [1.1, H / 2.9, 1],
      variants: {},
    },
    {
      instanceId: 'plant-1',
      assetId: 'plant-fiddle-fig',
      label: 'Indoor Ficus Tree',
      position: [halfW - 0.55, 0, -halfD + 0.55],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { ceramic: 'ceramic_matte_white' },
    },
    {
      instanceId: 'floor-lamp-1',
      assetId: 'floor-lamp-arc',
      label: 'Arc Floor Lamp',
      position: [-1.82, 0, 1.45],
      rotation: [0, 0.7, 0],
      scale: [1, 1, 1],
      variants: { metal: opts.metal, stone: opts.stone },
    },
  ];

  if (opts.includeArmchairs) {
    items.push(
      {
        instanceId: 'armchair-left',
        assetId: 'armchair-lounge-designer',
        label: 'Left Lounge Armchair',
        position: [-1.72, 0, -0.25],
        rotation: [0, Math.PI * 0.35, 0],
        scale: [1, 1, 1],
        variants: { metal: opts.metal },
      },
      {
        instanceId: 'armchair-right',
        assetId: 'armchair-lounge-designer',
        label: 'Right Lounge Armchair',
        position: [1.72, 0, -0.25],
        rotation: [0, -Math.PI * 0.35, 0],
        scale: [1, 1, 1],
        variants: { metal: opts.metal },
      }
    );
  }

  if (opts.includeDisplay) {
    items.push({
      instanceId: 'display-1',
      assetId: 'display-cabinet-illuminated',
      label: 'Illuminated Display Cabinet',
      position: [-halfW + 0.85, 0, -halfD + 0.02],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { wood: opts.wood, metal: opts.metal },
    });
  }

  if (opts.includeChandelier) {
    items.push({
      instanceId: 'chandelier-1',
      assetId: 'chandelier-hotel-crystal',
      label: 'Architectural Chandelier',
      position: [0, H - 0.58, 0.05],
      rotation: [0, 0, 0],
      scale: [1.1, 1.1, 1.1],
      variants: { metal: opts.metal },
    });
  }

  return items;
}

export function getFurnitureForTemplate(roomTemplateId: string): PlacedAsset[] {
  const tmpl = getRoomTemplateById(roomTemplateId);
  const { width: W, depth: D, height: H } = tmpl.dimensionsM;

  if (tmpl.category === 'bathroom') {
    return getBathroomFurnitureForTemplate(roomTemplateId);
  }

  switch (roomTemplateId) {
    // 6 Bedroom Templates
    case 'presidential-suite-bedroom':
      return buildBedroomLayout(W, D, H, {
        bedAsset: 'bed-king-upholstered',
        wardrobeAsset: 'wardrobe-full-height',
        wood: 'wood_walnut',
        metal: 'metal_brushed_gold',
        stone: 'stone_calacatta',
        includeChandelier: true,
        includeTv: true,
      });

    case 'contemporary-luxury-bedroom':
      return buildBedroomLayout(W, D, H, {
        bedAsset: 'bed-king-upholstered',
        wardrobeAsset: 'wardrobe-full-height',
        wood: 'wood_natural_oak',
        metal: 'metal_matte_black',
        stone: 'stone_calacatta',
        includeTv: true,
      });

    case 'minimalist-elegance-bedroom':
      return buildBedroomLayout(W, D, H, {
        bedAsset: 'bed-queen-minimalist',
        wardrobeAsset: 'wardrobe-full-height',
        wood: 'wood_white_lacquer',
        metal: 'metal_brushed_nickel',
        stone: 'stone_travertine',
      });

    case 'dark-royal-bedroom':
      return buildBedroomLayout(W, D, H, {
        bedAsset: 'bed-king-dark-royal',
        wardrobeAsset: 'wardrobe-full-height',
        wood: 'wood_espresso',
        metal: 'metal_brushed_bronze',
        stone: 'stone_nero',
        includeChandelier: true,
      });

    case 'walkin-wardrobe-bedroom':
      return buildBedroomLayout(W, D, H, {
        bedAsset: 'bed-king-upholstered',
        wardrobeAsset: 'wardrobe-walkin-glass',
        wood: 'wood_espresso',
        metal: 'metal_brushed_gold',
        stone: 'stone_calacatta',
        includeDressing: true,
      });

    case 'grand-luxury-bedroom':
      return buildBedroomLayout(W, D, H, {
        bedAsset: 'bed-king-upholstered',
        wardrobeAsset: 'wardrobe-walkin-glass',
        wood: 'wood_walnut',
        metal: 'metal_brushed_gold',
        stone: 'stone_calacatta',
        includeChandelier: true,
        includeDressing: true,
        includeLounge: true,
      });

    // 4 Living Room Templates
    case 'presidential-living-room':
      return buildLivingLayout(W, D, H, {
        sofaAsset: 'sofa-sectional-luxury',
        wood: 'wood_walnut',
        metal: 'metal_brushed_gold',
        stone: 'stone_calacatta',
        includeArmchairs: true,
        includeDisplay: true,
        includeChandelier: true,
      });

    case 'contemporary-living-room':
      return buildLivingLayout(W, D, H, {
        sofaAsset: 'sofa-sectional-luxury',
        wood: 'wood_natural_oak',
        metal: 'metal_matte_black',
        stone: 'stone_pietra',
        includeArmchairs: true,
      });

    case 'italian-royal-living':
      return buildLivingLayout(W, D, H, {
        sofaAsset: 'sofa-three-seater-royal',
        wood: 'wood_espresso',
        metal: 'metal_brushed_gold',
        stone: 'stone_travertine',
        includeArmchairs: true,
        includeDisplay: true,
        includeChandelier: true,
      });

    case 'modern-minimalist-living':
      return buildLivingLayout(W, D, H, {
        sofaAsset: 'sofa-three-seater-royal',
        wood: 'wood_natural_oak',
        metal: 'metal_matte_black',
        stone: 'stone_calacatta',
      });

    default:
      if (tmpl.category === 'bedroom') {
        return buildBedroomLayout(W, D, H, {
          bedAsset: 'bed-king-upholstered',
          wardrobeAsset: 'wardrobe-full-height',
          wood: 'wood_walnut',
          metal: 'metal_brushed_gold',
          stone: 'stone_calacatta',
          includeTv: true,
        });
      }
      if (tmpl.category === 'living') {
        return buildLivingLayout(W, D, H, {
          sofaAsset: 'sofa-sectional-luxury',
          wood: 'wood_walnut',
          metal: 'metal_brushed_gold',
          stone: 'stone_calacatta',
          includeArmchairs: true,
        });
      }
      return [];
  }
}
