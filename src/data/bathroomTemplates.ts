import { PlacedAsset } from '@/types/asset';
import { SurfaceId } from '@/types/scene';

export interface TileCombinationPreset {
  id: string;
  name: string;
  subtitle: string;
  surfaces: Record<SurfaceId, { tileId: string; widthMm: number; heightMm: number; groutColor: string }>;
}

export const BATHROOM_TILE_COMBINATIONS: TileCombinationPreset[] = [
  {
    id: 'combo-calacatta-royal',
    name: 'Calacatta Oro Royal',
    subtitle: 'Four Seasons signature warm gold-veined marble slabs',
    surfaces: {
      floor: { tileId: 'vrm-calacatta-oro', widthMm: 1200, heightMm: 1200, groutColor: '#eae6df' },
      back_wall: { tileId: 'vrm-calacatta-oro', widthMm: 1200, heightMm: 2400, groutColor: '#eae6df' },
      shower_wall: { tileId: 'vrm-calacatta-oro', widthMm: 1200, heightMm: 2400, groutColor: '#eae6df' },
      left_wall: { tileId: 'vrm-calacatta-oro', widthMm: 1200, heightMm: 2400, groutColor: '#eae6df' },
      right_wall: { tileId: 'vrm-calacatta-oro', widthMm: 1200, heightMm: 2400, groutColor: '#eae6df' },
      front_wall: { tileId: 'vrm-calacatta-oro', widthMm: 1200, heightMm: 2400, groutColor: '#eae6df' },
    },
  },
  {
    id: 'combo-statuario-sage',
    name: 'Statuario & Fluted Sage',
    subtitle: 'Crisp Statuario marble with 3D fluted sage shower accent',
    surfaces: {
      floor: { tileId: 'vrm-pietra-grey', widthMm: 800, heightMm: 1600, groutColor: '#63686e' },
      back_wall: { tileId: 'vrm-statuario-venato', widthMm: 800, heightMm: 1600, groutColor: '#eae6df' },
      shower_wall: { tileId: 'vrm-fluted-sage', widthMm: 300, heightMm: 450, groutColor: '#586458' },
      left_wall: { tileId: 'vrm-statuario-venato', widthMm: 800, heightMm: 1600, groutColor: '#eae6df' },
      right_wall: { tileId: 'vrm-statuario-venato', widthMm: 800, heightMm: 1600, groutColor: '#eae6df' },
      front_wall: { tileId: 'vrm-statuario-venato', widthMm: 800, heightMm: 1600, groutColor: '#eae6df' },
    },
  },
  {
    id: 'combo-italian-travertine',
    name: 'Italian Roman Travertine',
    subtitle: 'Warm Aman-inspired travertine walls with Pietra Grey floor',
    surfaces: {
      floor: { tileId: 'vrm-pietra-grey', widthMm: 600, heightMm: 1200, groutColor: '#3b3e42' },
      back_wall: { tileId: 'vrm-roman-travertine', widthMm: 600, heightMm: 1200, groutColor: '#cfc5b4' },
      shower_wall: { tileId: 'vrm-roman-travertine', widthMm: 600, heightMm: 1200, groutColor: '#cfc5b4' },
      left_wall: { tileId: 'vrm-roman-travertine', widthMm: 600, heightMm: 1200, groutColor: '#cfc5b4' },
      right_wall: { tileId: 'vrm-roman-travertine', widthMm: 600, heightMm: 1200, groutColor: '#cfc5b4' },
      front_wall: { tileId: 'vrm-roman-travertine', widthMm: 600, heightMm: 1200, groutColor: '#cfc5b4' },
    },
  },
  {
    id: 'combo-dark-royal',
    name: 'Dark Royal Pietra',
    subtitle: 'Moody Pietra Grey slabs paired with Statuario feature wall',
    surfaces: {
      floor: { tileId: 'vrm-pietra-grey', widthMm: 1200, heightMm: 1200, groutColor: '#2b2d30' },
      back_wall: { tileId: 'vrm-pietra-grey', widthMm: 800, heightMm: 1600, groutColor: '#2b2d30' },
      shower_wall: { tileId: 'vrm-statuario-venato', widthMm: 1200, heightMm: 2400, groutColor: '#eae6df' },
      left_wall: { tileId: 'vrm-pietra-grey', widthMm: 800, heightMm: 1600, groutColor: '#2b2d30' },
      right_wall: { tileId: 'vrm-pietra-grey', widthMm: 800, heightMm: 1600, groutColor: '#2b2d30' },
      front_wall: { tileId: 'vrm-pietra-grey', widthMm: 800, heightMm: 1600, groutColor: '#2b2d30' },
    },
  },
];

function buildRoyalMarbleSpaLayout(
  W: number,
  D: number,
  opts: {
    metal: string;
    wood: string;
    stone: string;
    ceramic: string;
    tubAsset?: string;
    mirrorAsset?: string;
    basinAsset?: string;
    faucetAsset?: string;
    sconces?: boolean;
  }
): PlacedAsset[] {
  const halfW = W / 2;
  const halfD = D / 2;
  const backZ = -halfD + 0.01;
  const vanityX = 0.3;
  const vanityZ = -halfD + 0.28;
  const counterTopY = 0.845;

  const items: PlacedAsset[] = [
    // Shower system on left-back wet zone
    {
      instanceId: 'shower-system-1',
      assetId: 'bath-shower-system-rain',
      label: 'Rainfall Shower System',
      position: [-halfW + 0.68, 0, backZ],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { metal: opts.metal },
    },
    // Frameless glass enclosure dividing shower & vanity
    {
      instanceId: 'shower-glass-1',
      assetId: 'bath-shower-enclosure-frameless',
      label: 'Frameless Glass Enclosure',
      position: [-halfW + 1.38, 0, backZ],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { metal: opts.metal },
    },
    // Freestanding bathtub along left wall overlooking center floor
    {
      instanceId: 'bathtub-1',
      assetId: opts.tubAsset ?? 'bath-tub-oval-freestanding',
      label: 'Freestanding Bathtub',
      position: [-halfW + 0.66, 0, 0.36],
      rotation: [0, Math.PI / 2, 0],
      scale: [1, 1, 1],
      variants: { ceramic: opts.ceramic, metal: opts.metal, wood: opts.wood },
    },
    // Floor-mounted tub mixer beside tub head
    {
      instanceId: 'tub-mixer-1',
      assetId: 'bath-tub-mixer-floor',
      label: 'Floor Tub Mixer',
      position: [-halfW + 0.25, 0, -0.42],
      rotation: [0, 0.65, 0],
      scale: [1, 1, 1],
      variants: { metal: opts.metal },
    },
    // Woven bath mat & slippers beside tub
    {
      instanceId: 'bath-mat-1',
      assetId: 'bath-mat-slippers',
      label: 'Bath Mat & Slippers',
      position: [-halfW + 1.36, 0.004, 0.36],
      rotation: [0, Math.PI / 2, 0],
      scale: [1, 1, 1],
      variants: {},
    },
    // Double fluted floating vanity
    {
      instanceId: 'vanity-1',
      assetId: 'bath-vanity-double-fluted',
      label: 'Double Fluted Vanity',
      position: [vanityX, 0.58, vanityZ],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { wood: opts.wood, stone: opts.stone, metal: opts.metal },
    },
    // Left & right washbasins
    {
      instanceId: 'basin-left',
      assetId: opts.basinAsset ?? 'bath-basin-vessel-oval',
      label: 'Left Washbasin',
      position: [vanityX - 0.46, counterTopY, vanityZ + 0.03],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { ceramic: opts.ceramic, metal: opts.metal },
    },
    {
      instanceId: 'basin-right',
      assetId: opts.basinAsset ?? 'bath-basin-vessel-oval',
      label: 'Right Washbasin',
      position: [vanityX + 0.46, counterTopY, vanityZ + 0.03],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { ceramic: opts.ceramic, metal: opts.metal },
    },
    // Left & right faucets
    {
      instanceId: 'faucet-left',
      assetId: opts.faucetAsset ?? 'bath-faucet-wall-mounted',
      label: 'Left Basin Faucet',
      position: [vanityX - 0.46, 1.08, backZ],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { metal: opts.metal },
    },
    {
      instanceId: 'faucet-right',
      assetId: opts.faucetAsset ?? 'bath-faucet-wall-mounted',
      label: 'Right Basin Faucet',
      position: [vanityX + 0.46, 1.08, backZ],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { metal: opts.metal },
    },
    // Dual backlit mirrors
    {
      instanceId: 'mirror-left',
      assetId: opts.mirrorAsset ?? 'bath-mirror-pill-backlit',
      label: 'Left Backlit Mirror',
      position: [vanityX - 0.46, 1.86, backZ],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { metal: opts.metal },
    },
    {
      instanceId: 'mirror-right',
      assetId: opts.mirrorAsset ?? 'bath-mirror-pill-backlit',
      label: 'Right Backlit Mirror',
      position: [vanityX + 0.46, 1.86, backZ],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { metal: opts.metal },
    },
    // Spa tray + amber dispensers between basins
    {
      instanceId: 'spa-tray-1',
      assetId: 'bath-accessories-spa-set',
      label: 'Spa Vanity Accessories',
      position: [vanityX, counterTopY, vanityZ + 0.02],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { stone: opts.stone, metal: opts.metal },
    },
    // Ceramic orchid / calla lily vase on right of vanity
    {
      instanceId: 'vase-1',
      assetId: 'bath-plant-orchid-vase',
      label: 'Botanical Ceramic Vase',
      position: [vanityX + 0.8, counterTopY, vanityZ - 0.04],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { ceramic: opts.ceramic },
    },
    // Brass pendant flanking left mirror
    {
      instanceId: 'pendant-1',
      assetId: 'bath-ceiling-pendant-brass',
      label: 'Vanity Pendant Light',
      position: [vanityX - 0.94, 2.08, vanityZ + 0.04],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { metal: opts.metal },
    },
    // Wall-hung designer commode on right-back zone
    {
      instanceId: 'commode-1',
      assetId: 'bath-commode-wall-hung',
      label: 'Wall-Hung Designer Commode',
      position: [halfW - 0.48, 0, backZ],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { ceramic: opts.ceramic, metal: opts.metal },
    },
    // Heated towel rack on right wall
    {
      instanceId: 'towel-rack-1',
      assetId: 'bath-towel-rack-heated',
      label: 'Heated Towel Rack',
      position: [halfW - 0.01, 1.28, -0.55],
      rotation: [0, -Math.PI / 2, 0],
      scale: [1, 1, 1],
      variants: { metal: opts.metal },
    },
    // Robe hooks + bathrobe on left wall near shower
    {
      instanceId: 'robe-hooks-1',
      assetId: 'bath-robe-hooks-set',
      label: 'Robe Hooks & Bathrobe',
      position: [-halfW + 0.01, 1.38, -1.25],
      rotation: [0, Math.PI / 2, 0],
      scale: [1, 1, 1],
      variants: { metal: opts.metal },
    },
    // Slatted teak spa bench in front-right corner
    {
      instanceId: 'spa-bench-1',
      assetId: 'bath-stool-bench-teak',
      label: 'Teak Spa Bench',
      position: [halfW - 0.65, 0, halfD - 0.45],
      rotation: [0, -Math.PI / 5, 0],
      scale: [1, 1, 1],
      variants: { wood: opts.wood },
    },
  ];

  if (opts.sconces) {
    items.push(
      {
        instanceId: 'sconce-left',
        assetId: 'bath-wall-sconce-luxury',
        label: 'Left Mirror Wall Sconce',
        position: [vanityX - 0.94, 1.86, backZ],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        variants: { metal: opts.metal },
      },
      {
        instanceId: 'sconce-right',
        assetId: 'bath-wall-sconce-luxury',
        label: 'Right Mirror Wall Sconce',
        position: [vanityX + 0.94, 1.86, backZ],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        variants: { metal: opts.metal },
      }
    );
  }

  return items;
}

function buildCompactBathroomLayout(W: number, D: number): PlacedAsset[] {
  const halfW = W / 2;
  const halfD = D / 2;
  const backZ = -halfD + 0.01;
  const vanityX = 0.25;
  const vanityZ = -halfD + 0.27;

  return [
    {
      instanceId: 'shower-system-1',
      assetId: 'bath-shower-system-rain',
      label: 'Rainfall Shower System',
      position: [-halfW + 0.56, 0, backZ],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { metal: 'metal_matte_black' },
    },
    {
      instanceId: 'shower-glass-1',
      assetId: 'bath-shower-enclosure-frameless',
      label: 'Frameless Glass Enclosure',
      position: [-halfW + 1.15, 0, backZ],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { metal: 'metal_matte_black' },
    },
    {
      instanceId: 'vanity-1',
      assetId: 'bath-vanity-single-floating',
      label: 'Compact Floating Vanity',
      position: [vanityX, 0.58, vanityZ],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { wood: 'wood_natural_oak', stone: 'stone_calacatta', metal: 'metal_matte_black' },
    },
    {
      instanceId: 'basin-1',
      assetId: 'bath-basin-rect-modern',
      label: 'Modern Rectangular Basin',
      position: [vanityX, 0.84, vanityZ + 0.03],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { ceramic: 'ceramic_gloss_white', metal: 'metal_matte_black' },
    },
    {
      instanceId: 'faucet-1',
      assetId: 'bath-faucet-wall-mounted',
      label: 'Wall-Mounted Faucet',
      position: [vanityX, 1.07, backZ],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { metal: 'metal_matte_black' },
    },
    {
      instanceId: 'mirror-1',
      assetId: 'bath-mirror-pill-backlit',
      label: 'Backlit LED Mirror',
      position: [vanityX, 1.82, backZ],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { metal: 'metal_matte_black' },
    },
    {
      instanceId: 'spa-tray-1',
      assetId: 'bath-accessories-spa-set',
      label: 'Spa Vanity Accessories',
      position: [vanityX + 0.36, 0.84, vanityZ + 0.02],
      rotation: [0, 0, 0],
      scale: [0.85, 0.85, 0.85],
      variants: { stone: 'stone_calacatta', metal: 'metal_matte_black' },
    },
    {
      instanceId: 'commode-1',
      assetId: 'bath-commode-wall-hung',
      label: 'Wall-Hung Designer Commode',
      position: [halfW - 0.42, 0, backZ],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      variants: { ceramic: 'ceramic_gloss_white', metal: 'metal_matte_black' },
    },
    {
      instanceId: 'towel-rack-1',
      assetId: 'bath-towel-rack-heated',
      label: 'Heated Towel Rack',
      position: [halfW - 0.01, 1.25, -0.45],
      rotation: [0, -Math.PI / 2, 0],
      scale: [1, 1, 1],
      variants: { metal: 'metal_matte_black' },
    },
  ];
}

export function getBathroomFurnitureForTemplate(roomTemplateId: string): PlacedAsset[] {
  switch (roomTemplateId) {
    case 'royal-marble-spa':
      return buildRoyalMarbleSpaLayout(4.4, 3.8, {
        metal: 'metal_brushed_gold',
        wood: 'wood_walnut',
        stone: 'stone_calacatta',
        ceramic: 'ceramic_gloss_white',
        tubAsset: 'bath-tub-oval-freestanding',
        mirrorAsset: 'bath-mirror-pill-backlit',
        basinAsset: 'bath-basin-vessel-oval',
        faucetAsset: 'bath-faucet-wall-mounted',
      });

    case 'contemporary-luxury-bathroom':
      return buildRoyalMarbleSpaLayout(4.0, 3.4, {
        metal: 'metal_matte_black',
        wood: 'wood_natural_oak',
        stone: 'stone_calacatta',
        ceramic: 'ceramic_matte_white',
        tubAsset: 'bath-tub-oval-freestanding',
        mirrorAsset: 'bath-mirror-pill-backlit',
        basinAsset: 'bath-basin-rect-modern',
        faucetAsset: 'bath-faucet-wall-mounted',
      });

    case 'italian-stone-luxury':
      return buildRoyalMarbleSpaLayout(4.2, 3.6, {
        metal: 'metal_brushed_gold',
        wood: 'wood_walnut',
        stone: 'stone_travertine',
        ceramic: 'ceramic_gloss_white',
        tubAsset: 'bath-tub-oval-freestanding',
        mirrorAsset: 'bath-mirror-pill-backlit',
        basinAsset: 'bath-basin-vessel-oval',
        faucetAsset: 'bath-faucet-deck-tall',
      });

    case 'dark-royal-bathroom':
      return buildRoyalMarbleSpaLayout(4.2, 3.6, {
        metal: 'metal_brushed_bronze',
        wood: 'wood_matte_black',
        stone: 'stone_nero',
        ceramic: 'ceramic_matte_white',
        tubAsset: 'bath-tub-oval-freestanding',
        mirrorAsset: 'bath-mirror-beveled-octagonal',
        basinAsset: 'bath-basin-rect-modern',
        faucetAsset: 'bath-faucet-wall-mounted',
        sconces: true,
      });

    case 'presidential-suite-bathroom':
      return buildRoyalMarbleSpaLayout(5.0, 4.2, {
        metal: 'metal_brushed_gold',
        wood: 'wood_espresso',
        stone: 'stone_calacatta',
        ceramic: 'ceramic_gloss_white',
        tubAsset: 'bath-tub-clawfoot-royal',
        mirrorAsset: 'bath-mirror-beveled-octagonal',
        basinAsset: 'bath-basin-vessel-oval',
        faucetAsset: 'bath-faucet-deck-tall',
        sconces: true,
      });

    case 'premium-compact-bathroom':
      return buildCompactBathroomLayout(3.2, 2.8);

    default:
      return buildRoyalMarbleSpaLayout(4.4, 3.8, {
        metal: 'metal_brushed_gold',
        wood: 'wood_walnut',
        stone: 'stone_calacatta',
        ceramic: 'ceramic_gloss_white',
      });
  }
}
