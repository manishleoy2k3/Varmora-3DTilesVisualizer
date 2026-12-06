import { getAssetById } from '@/data/assets';
import { computePolygonBounds, createDefaultSurfaceConfig, getEffectiveFloorPolygon, snapToGrid } from './roomGeometry';
import { getStylePresetById, getStylesForRoomType, RoomStylePreset } from './styles';
import { CustomDesignConfig, CustomFurnitureItem, CustomOpening } from './types';

interface CandidateItem {
  assetId: string;
  label: string;
  x: number;
  z: number;
  y?: number;
  rotationYDeg: number;
  scale?: number;
  attachment?: 'floor' | 'wall' | 'ceiling';
  /** Approximate footprint for collision checks when asset is procedural */
  footprintW?: number;
  footprintD?: number;
  /** Skip collision check (e.g., ceiling lights, rugs, wall mirrors/curtains, countertop sink/faucet) */
  ignoreCollision?: boolean;
  /** Minimum room width & depth required to include this item */
  minWidthM?: number;
  minDepthM?: number;
}

function getFootprint(candidate: CandidateItem, scale: number): { hw: number; hd: number } {
  const meta = getAssetById(candidate.assetId);
  const rawW = candidate.footprintW ?? meta?.width ?? 0.6;
  const rawD = candidate.footprintD ?? meta?.depth ?? 0.6;
  const rot = Math.abs(candidate.rotationYDeg % 180);
  const swapped = rot > 45 && rot < 135;
  const w = (swapped ? rawD : rawW) * scale;
  const d = (swapped ? rawW : rawD) * scale;
  return { hw: w / 2, hd: d / 2 };
}

function hasFloorOverlap(
  x: number,
  z: number,
  hw: number,
  hd: number,
  placed: Array<{ x: number; z: number; hw: number; hd: number }>
): boolean {
  for (const p of placed) {
    const overlapX = Math.abs(x - p.x) < hw + p.hw - 0.04;
    const overlapZ = Math.abs(z - p.z) < hd + p.hd - 0.04;
    if (overlapX && overlapZ) return true;
  }
  return false;
}

function buildDefaultOpenings(design: CustomDesignConfig): CustomOpening[] {
  if (design.openings.length > 0) return design.openings;

  const southWall = design.walls.find((w) => w.id === 'wall-south') ?? design.walls[2];
  const eastWall = design.walls.find((w) => w.id === 'wall-east') ?? design.walls[1];
  const openings: CustomOpening[] = [];

  if (southWall) {
    const len = Math.hypot(southWall.x2 - southWall.x1, southWall.y2 - southWall.y1);
    openings.push({
      id: 'opening-entry-door',
      type: 'single_door',
      wallId: southWall.id,
      offsetAlongWallM: Math.min(len * 0.25, Math.max(0.65, len - 0.65)),
      widthM: Math.min(0.9, len * 0.35),
      heightM: Math.min(2.1, design.heightM - 0.15),
      sillHeightM: 0,
      swingDirection: 'inward',
    });
  }

  if (eastWall && design.roomType !== 'bathroom') {
    const len = Math.hypot(eastWall.x2 - eastWall.x1, eastWall.y2 - eastWall.y1);
    if (len >= 2.2) {
      openings.push({
        id: 'opening-main-window',
        type: 'window',
        wallId: eastWall.id,
        offsetAlongWallM: len * 0.5,
        widthM: Math.min(1.4, len * 0.45),
        heightM: Math.min(1.2, design.heightM - 1.25),
        sillHeightM: 0.95,
      });
    }
  }

  return openings;
}

function buildBathroomCandidates(
  W: number,
  D: number,
  H: number,
  style: RoomStylePreset
): CandidateItem[] {
  const halfW = W / 2;
  const halfD = D / 2;
  const wallNorthZ = -halfD;
  const wallWestX = -halfW;
  const wallEastX = halfW;

  const isRoyal = style.furnishingMood === 'royal';
  const isSpa = style.furnishingMood === 'spa';
  const isCompact = W < 2.8 || D < 2.5;

  const vanityAsset =
    isRoyal && W >= 3.2 ? 'bath-vanity-double-fluted' : 'bath-vanity-single-floating';
  const basinAsset = isSpa || isRoyal ? 'bath-basin-vessel-oval' : 'bath-basin-rect-modern';
  const mirrorAsset = isRoyal ? 'bath-mirror-beveled-octagonal' : 'bath-mirror-pill-backlit';
  const tubAsset = isRoyal ? 'bath-tub-clawfoot-royal' : 'bath-tub-oval-freestanding';

  const vanityZ = wallNorthZ + 0.36;
  const vanityX = isCompact ? -0.1 : -halfW * 0.22;

  const items: CandidateItem[] = [
    // Shower enclosure in North-East corner
    {
      assetId: 'bath-shower-enclosure-frameless',
      label: 'Shower Enclosure',
      x: wallEastX - 0.58,
      z: wallNorthZ + 0.58,
      rotationYDeg: 0,
      scale: isCompact ? 0.85 : 1,
    },
    {
      assetId: 'bath-shower-system-rain',
      label: 'Rainfall Shower',
      x: wallEastX - 0.14,
      z: wallNorthZ + 0.58,
      y: 0.15,
      rotationYDeg: -90,
      attachment: 'wall',
      ignoreCollision: true,
    },
    // Vanity + Washbasin + Faucet + Mirror on North wall
    {
      assetId: vanityAsset,
      label: 'Vanity Cabinet',
      x: vanityX,
      z: vanityZ,
      rotationYDeg: 0,
      scale: isCompact ? 0.85 : 1,
    },
    {
      assetId: basinAsset,
      label: 'Washbasin',
      x: vanityX,
      z: vanityZ,
      y: 0.84,
      rotationYDeg: 0,
      ignoreCollision: true,
    },
    {
      assetId: 'bath-faucet-deck-tall',
      label: 'Basin Faucet',
      x: vanityX,
      z: vanityZ - 0.14,
      y: 0.85,
      rotationYDeg: 0,
      ignoreCollision: true,
    },
    {
      assetId: mirrorAsset,
      label: 'Backlit Mirror',
      x: vanityX,
      z: wallNorthZ + 0.08,
      y: 1.52,
      rotationYDeg: 0,
      attachment: 'wall',
      ignoreCollision: true,
    },
    // Wall-hung Commode on West wall
    {
      assetId: 'bath-commode-wall-hung',
      label: 'Wall-Hung Commode',
      x: wallWestX + 0.36,
      z: Math.min(0.45, halfD - 0.7),
      rotationYDeg: 90,
    },
    // Towel holder near vanity/shower
    {
      assetId: 'bath-towel-rack-heated',
      label: 'Heated Towel Holder',
      x: wallEastX - 0.09,
      z: 0.45,
      y: 1.15,
      rotationYDeg: -90,
      attachment: 'wall',
      ignoreCollision: true,
    },
    // Bathroom lighting
    {
      assetId: 'bath-ceiling-pendant-brass',
      label: 'Bathroom Pendant Light',
      x: vanityX,
      z: vanityZ + 0.15,
      y: Math.max(2.1, H - 0.65),
      rotationYDeg: 0,
      attachment: 'ceiling',
      ignoreCollision: true,
    },
    {
      assetId: 'bath-wall-sconce-luxury',
      label: 'Vanity Wall Sconce',
      x: vanityX + (isCompact ? 0.45 : 0.65),
      z: wallNorthZ + 0.09,
      y: 1.65,
      rotationYDeg: 0,
      attachment: 'wall',
      ignoreCollision: true,
    },
    // Accessories
    {
      assetId: 'bath-accessories-spa-set',
      label: 'Bath Accessories',
      x: vanityX + 0.28,
      z: vanityZ,
      y: 0.85,
      rotationYDeg: 0,
      ignoreCollision: true,
    },
    {
      assetId: 'bath-mat-slippers',
      label: 'Bath Mat',
      x: vanityX,
      z: vanityZ + 0.65,
      y: 0.01,
      rotationYDeg: 0,
      ignoreCollision: true,
    },
  ];

  // Freestanding tub + floor mixer when room has space
  if (W >= 3.2 && D >= 2.6) {
    items.push(
      {
        assetId: tubAsset,
        label: 'Freestanding Bathtub',
        x: wallWestX + 0.92,
        z: wallNorthZ + 0.56,
        rotationYDeg: 0,
        scale: W >= 3.6 ? 1 : 0.86,
        minWidthM: 3.2,
        minDepthM: 2.6,
      },
      {
        assetId: 'bath-tub-mixer-floor',
        label: 'Tub Floor Mixer',
        x: wallWestX + 0.35,
        z: wallNorthZ + 0.56,
        rotationYDeg: 90,
        ignoreCollision: true,
        minWidthM: 3.2,
        minDepthM: 2.6,
      }
    );
  }

  if (isSpa || W >= 3.4) {
    items.push({
      assetId: 'bath-plant-orchid-vase',
      label: 'Spa Orchid Decor',
      x: wallEastX - 0.35,
      z: halfD - 0.42,
      rotationYDeg: 0,
    });
  }

  return items;
}

function buildBedroomCandidates(
  W: number,
  D: number,
  H: number,
  style: RoomStylePreset
): CandidateItem[] {
  const halfW = W / 2;
  const halfD = D / 2;
  const wallNorthZ = -halfD;
  const wallWestX = -halfW;
  const wallEastX = halfW;

  const bedAsset =
    style.furnishingMood === 'minimalist'
      ? 'bed-queen-minimalist'
      : style.id === 'bed-royal-elegance'
        ? 'bed-king-dark-royal'
        : 'bed-king-upholstered';

  const wardrobeAsset =
    style.furnishingMood === 'royal' ? 'wardrobe-walkin-glass' : 'wardrobe-full-height';

  const isCompact = W < 3.4 || D < 3.4;
  const bedScale = isCompact ? 0.86 : 1;
  const bedCenterZ = wallNorthZ + (isCompact ? 1.05 : 1.18);

  const items: CandidateItem[] = [
    // Luxury Bed centered on North wall
    {
      assetId: bedAsset,
      label: 'Luxury Bed',
      x: 0,
      z: bedCenterZ,
      rotationYDeg: 0,
      scale: bedScale,
    },
    // Bedside tables & lamps
    {
      assetId: 'bedside-table-luxury',
      label: 'Left Bedside Table',
      x: -(isCompact ? 1.15 : 1.32),
      z: wallNorthZ + 0.34,
      rotationYDeg: 0,
    },
    {
      assetId: 'bedside-table-luxury',
      label: 'Right Bedside Table',
      x: isCompact ? 1.15 : 1.32,
      z: wallNorthZ + 0.34,
      rotationYDeg: 0,
    },
    {
      assetId: 'bedside-lamp-designer',
      label: 'Bedside Lamp Left',
      x: -(isCompact ? 1.15 : 1.32),
      z: wallNorthZ + 0.34,
      y: 0.56,
      rotationYDeg: 0,
      ignoreCollision: true,
    },
    {
      assetId: 'bedside-lamp-designer',
      label: 'Bedside Lamp Right',
      x: isCompact ? 1.15 : 1.32,
      z: wallNorthZ + 0.34,
      y: 0.56,
      rotationYDeg: 0,
      ignoreCollision: true,
    },
    // Wardrobe on West wall
    {
      assetId: wardrobeAsset,
      label: 'Wardrobe',
      x: wallWestX + 0.36,
      z: Math.min(0.35, halfD - 1.1),
      rotationYDeg: 90,
      scale: isCompact ? 0.85 : 1,
    },
    // Dressing table on East wall
    {
      assetId: 'dressing-table-vanity',
      label: 'Dressing Table',
      x: wallEastX - 0.34,
      z: Math.min(0.3, halfD - 0.9),
      rotationYDeg: -90,
      minWidthM: 3.4,
    },
    // Curtains on East window wall
    {
      assetId: 'curtains-floor-to-ceiling',
      label: 'Floor-to-Ceiling Curtains',
      x: wallEastX - 0.12,
      z: -0.25,
      rotationYDeg: -90,
      attachment: 'wall',
      ignoreCollision: true,
    },
    // Decorative rug under bed
    {
      assetId: 'rug-luxury-woven',
      label: 'Woven Area Rug',
      x: 0,
      z: bedCenterZ + 0.35,
      y: 0.01,
      rotationYDeg: 0,
      ignoreCollision: true,
    },
    // Lighting
    {
      assetId: 'chandelier-hotel-crystal',
      label: 'Bedroom Chandelier',
      x: 0,
      z: 0,
      y: Math.max(2.2, H - 0.55),
      rotationYDeg: 0,
      attachment: 'ceiling',
      ignoreCollision: true,
    },
    // Full-length mirror & bench
    {
      assetId: 'mirror-full-length',
      label: 'Full-Length Mirror',
      x: wallWestX + 0.25,
      z: halfD - 0.45,
      rotationYDeg: 45,
    },
    {
      assetId: 'bedroom-bench-tufted',
      label: 'Tufted Bed Bench',
      x: 0,
      z: bedCenterZ + (isCompact ? 1.2 : 1.38),
      rotationYDeg: 0,
      minDepthM: 3.8,
    },
  ];

  return items;
}

function buildLivingCandidates(
  W: number,
  D: number,
  H: number,
  style: RoomStylePreset
): CandidateItem[] {
  const halfW = W / 2;
  const halfD = D / 2;
  const wallNorthZ = -halfD;
  const wallEastX = halfW;
  const wallWestX = -halfW;

  const isRoyal = style.furnishingMood === 'royal';
  const sofaAsset = isRoyal ? 'sofa-three-seater-royal' : 'sofa-sectional-luxury';
  const isCompact = W < 4.0 || D < 3.6;

  const sofaZ = Math.min(halfD - 1.1, 0.95);

  const items: CandidateItem[] = [
    // TV Console on North feature wall
    {
      assetId: 'tv-console-fluted',
      label: 'Fluted TV Console',
      x: 0,
      z: wallNorthZ + 0.3,
      rotationYDeg: 0,
      scale: isCompact ? 0.85 : 1,
    },
    // Luxury Sofa facing TV console
    {
      assetId: sofaAsset,
      label: 'Luxury Sofa',
      x: 0,
      z: sofaZ,
      rotationYDeg: 180,
      scale: isCompact ? 0.85 : 1,
    },
    // Coffee table in center
    {
      assetId: 'coffee-table-marble',
      label: 'Marble Coffee Table',
      x: 0,
      z: (wallNorthZ + 0.3 + sofaZ) / 2,
      rotationYDeg: 0,
      scale: isCompact ? 0.85 : 1,
    },
    // Woven rug
    {
      assetId: 'rug-luxury-woven',
      label: 'Designer Area Rug',
      x: 0,
      z: (wallNorthZ + 0.3 + sofaZ) / 2 + 0.15,
      y: 0.01,
      rotationYDeg: 0,
      ignoreCollision: true,
    },
    // Decorative lighting
    {
      assetId: 'chandelier-hotel-crystal',
      label: 'Statement Chandelier',
      x: 0,
      z: 0,
      y: Math.max(2.3, H - 0.55),
      rotationYDeg: 0,
      attachment: 'ceiling',
      ignoreCollision: true,
    },
    {
      assetId: 'floor-lamp-arc',
      label: 'Arc Floor Lamp',
      x: Math.min(halfW - 0.45, 1.85),
      z: sofaZ - 0.1,
      rotationYDeg: -135,
    },
    // Curtains on East wall
    {
      assetId: 'curtains-floor-to-ceiling',
      label: 'Luxury Curtains',
      x: wallEastX - 0.12,
      z: 0,
      rotationYDeg: -90,
      attachment: 'wall',
      ignoreCollision: true,
    },
    // Accessories: Fiddle fig plant & side table
    {
      assetId: 'plant-fiddle-fig',
      label: 'Fiddle Fig Plant',
      x: wallWestX + 0.45,
      z: wallNorthZ + 0.48,
      rotationYDeg: 0,
    },
    {
      assetId: 'side-table-brass',
      label: 'Brass Side Table',
      x: Math.max(-halfW + 0.45, -1.65),
      z: sofaZ,
      rotationYDeg: 0,
      minWidthM: 4.2,
    },
    {
      assetId: 'armchair-lounge-designer',
      label: 'Lounge Armchair',
      x: wallWestX + 0.85,
      z: 0,
      rotationYDeg: 90,
      minWidthM: 4.6,
      minDepthM: 3.8,
    },
    {
      assetId: 'display-cabinet-illuminated',
      label: 'Display Cabinet',
      x: wallEastX - 0.38,
      z: wallNorthZ + 0.75,
      rotationYDeg: -90,
      minWidthM: 4.8,
    },
  ];

  return items;
}

function buildKitchenCandidates(W: number, D: number, H: number): CandidateItem[] {
  const halfW = W / 2;
  const halfD = D / 2;
  const wallNorthZ = -halfD;
  const wallWestX = -halfW;
  const isCompact = W < 3.4 || D < 3.0;

  const items: CandidateItem[] = [
    // Base Cabinets & Countertop along North wall
    {
      assetId: 'kitchen-base-counter',
      label: 'Kitchen Base Cabinets & Countertop',
      x: 0.25,
      z: wallNorthZ + 0.36,
      rotationYDeg: 0,
      footprintW: Math.min(2.6, W * 0.62),
      footprintD: 0.65,
      scale: isCompact ? 0.85 : 1,
    },
    // Upper Wall Cabinets
    {
      assetId: 'kitchen-upper-cabinets',
      label: 'Upper Wall Cabinets',
      x: 0.25,
      z: wallNorthZ + 0.22,
      y: 1.55,
      rotationYDeg: 0,
      attachment: 'wall',
      ignoreCollision: true,
    },
    // Sink & Faucet integrated on North countertop
    {
      assetId: 'bath-basin-rect-modern',
      label: 'Kitchen Sink',
      x: -0.35,
      z: wallNorthZ + 0.36,
      y: 0.86,
      rotationYDeg: 0,
      ignoreCollision: true,
    },
    {
      assetId: 'bath-faucet-deck-tall',
      label: 'Kitchen Mixer Faucet',
      x: -0.35,
      z: wallNorthZ + 0.2,
      y: 0.88,
      rotationYDeg: 0,
      ignoreCollision: true,
    },
    // Cooktop & Range Hood
    {
      assetId: 'kitchen-cooktop-hood',
      label: 'Cooktop & Range Hood',
      x: 0.75,
      z: wallNorthZ + 0.36,
      y: 0.88,
      rotationYDeg: 0,
      ignoreCollision: true,
    },
    // Refrigerator in North-West corner
    {
      assetId: 'kitchen-refrigerator',
      label: 'Double-Door Refrigerator',
      x: wallWestX + 0.52,
      z: wallNorthZ + 0.45,
      rotationYDeg: 0,
      footprintW: 0.85,
      footprintD: 0.72,
    },
    // Tall Pantry Cabinet on West wall
    {
      assetId: 'display-cabinet-illuminated',
      label: 'Tall Pantry Cabinet',
      x: wallWestX + 0.36,
      z: 0.4,
      rotationYDeg: 90,
      minDepthM: 3.0,
    },
    // Kitchen Island in center when spacious
    {
      assetId: 'kitchen-island',
      label: 'Marble Kitchen Island',
      x: 0.2,
      z: 0.35,
      rotationYDeg: 0,
      footprintW: 1.5,
      footprintD: 0.75,
      minWidthM: 3.4,
      minDepthM: 3.2,
    },
    // Lighting
    {
      assetId: 'bath-ceiling-pendant-brass',
      label: 'Island Pendant Light',
      x: 0.2,
      z: 0.35,
      y: Math.max(2.15, H - 0.65),
      rotationYDeg: 0,
      attachment: 'ceiling',
      ignoreCollision: true,
    },
    {
      assetId: 'plant-fiddle-fig',
      label: 'Kitchen Corner Plant',
      x: halfW - 0.42,
      z: halfD - 0.45,
      rotationYDeg: 0,
    },
  ];

  return items;
}

/**
 * Automatically populates furniture, fittings, lighting & openings for a room
 * based on its dimensions and selected style, enforcing collision & margin rules.
 */
export function autoFurnishRoom(
  design: CustomDesignConfig,
  styleId?: string
): CustomFurnitureItem[] {
  const style =
    getStylePresetById(styleId) ??
    getStylesForRoomType(design.roomType)[0];

  const bounds = computePolygonBounds(getEffectiveFloorPolygon(design));
  const W = bounds.widthM;
  const D = bounds.depthM;
  const H = design.heightM;

  let candidates: CandidateItem[] = [];
  switch (design.roomType) {
    case 'bathroom':
      candidates = buildBathroomCandidates(W, D, H, style);
      break;
    case 'bedroom':
      candidates = buildBedroomCandidates(W, D, H, style);
      break;
    case 'living':
      candidates = buildLivingCandidates(W, D, H, style);
      break;
    case 'kitchen':
      candidates = buildKitchenCandidates(W, D, H);
      break;
  }

  const placedBoxes: Array<{ x: number; z: number; hw: number; hd: number }> = [];
  const result: CustomFurnitureItem[] = [];

  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    if (c.minWidthM && W < c.minWidthM) continue;
    if (c.minDepthM && D < c.minDepthM) continue;

    const scale = c.scale ?? 1;
    const { hw, hd } = getFootprint(c, scale);

    // Clamp inside room bounds
    const minX = bounds.minX + hw + 0.04;
    const maxX = bounds.maxX - hw - 0.04;
    const minZ = bounds.minY + hd + 0.04;
    const maxZ = bounds.maxY - hd - 0.04;

    if (minX > maxX || minZ > maxZ) continue;

    const x = snapToGrid(Math.max(minX, Math.min(maxX, c.x)), 0.02);
    const z = snapToGrid(Math.max(minZ, Math.min(maxZ, c.z)), 0.02);

    if (!c.ignoreCollision && c.attachment !== 'wall' && c.attachment !== 'ceiling') {
      if (hasFloorOverlap(x, z, hw, hd, placedBoxes)) {
        continue;
      }
      placedBoxes.push({ x, z, hw, hd });
    }

    const meta = getAssetById(c.assetId);
    result.push({
      instanceId: `auto-${c.assetId}-${i}-${Date.now().toString(36).slice(-3)}`,
      assetId: c.assetId,
      label: c.label,
      x,
      z,
      y: c.y ?? meta?.defaultPosition[1] ?? 0,
      rotationYDeg: c.rotationYDeg,
      scale,
      attachment: c.attachment ?? 'floor',
      visible: true,
      variants: { ...style.variants },
    });
  }

  return result;
}

/**
 * Applies a RoomStylePreset to a CustomDesignConfig:
 * configures lighting, wall/floor tiles (unless preserveTiles=true),
 * default architectural openings, and automatic room furnishing.
 */
export function applyStyleToDesign(
  design: CustomDesignConfig,
  styleId: string,
  options?: { preserveTiles?: boolean }
): CustomDesignConfig {
  const style =
    getStylePresetById(styleId) ??
    getStylesForRoomType(design.roomType)[0];

  const preserveTiles = options?.preserveTiles ?? false;

  const floorSurface = preserveTiles
    ? design.floorSurface
    : createDefaultSurfaceConfig(style.floorTileId, 'floor');

  const walls = design.walls.map((wall, idx) => {
    if (preserveTiles) return wall;
    const isFeatureWall = wall.id === 'wall-north' || idx === 0;
    const tileId = isFeatureWall ? style.featureWallTileId : style.mainWallTileId;
    return {
      ...wall,
      surfaceConfig: createDefaultSurfaceConfig(tileId, 'wall'),
    };
  });

  const openings = buildDefaultOpenings(design);
  const nextBase: CustomDesignConfig = {
    ...design,
    styleId: style.id,
    floorSurface,
    walls,
    openings,
    lighting: { ...style.lighting },
    updatedAt: new Date().toISOString(),
  };

  return {
    ...nextBase,
    furniture: autoFurnishRoom(nextBase, style.id),
  };
}
