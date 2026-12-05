import { ASSET_LIBRARY } from '@/data/assets';
import { AssetMetadata } from '@/types/asset';

const ADMIN_ASSETS_STORAGE_KEY = 'varmora-admin-assets-v1';

export interface AssetValidationResult {
  valid: boolean;
  glbValid: boolean;
  dimensionsValid: boolean;
  licenseValid: boolean;
  errors: string[];
}

/**
 * Validates binary GLB magic header ('glTF' = 0x46546C67) and version 2.
 */
export function validateGlbBuffer(buffer: ArrayBuffer): { valid: boolean; reason?: string } {
  if (buffer.byteLength < 12) {
    return { valid: false, reason: 'File is smaller than 12-byte GLB header.' };
  }
  const view = new DataView(buffer);
  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);
  if (magic !== 0x46546c67) {
    return { valid: false, reason: 'Invalid GLB binary magic header (expected glTF).' };
  }
  if (version !== 2) {
    return { valid: false, reason: `Unsupported glTF version ${version} (expected 2).` };
  }
  return { valid: true };
}

export function validateAssetMetadata(
  asset: Partial<AssetMetadata>,
  glbCheckedValid = true
): AssetValidationResult {
  const errors: string[] = [];
  const dimensionsValid =
    typeof asset.width === 'number' &&
    asset.width > 0 &&
    typeof asset.height === 'number' &&
    asset.height > 0 &&
    typeof asset.depth === 'number' &&
    asset.depth > 0;

  if (!dimensionsValid) {
    errors.push('Width, height, and depth must all be greater than 0m.');
  }
  if (!asset.assetName?.trim()) {
    errors.push('Asset name is required.');
  }
  if (!asset.assetUrl?.trim()) {
    errors.push('GLB asset file or URL is required.');
  }
  const licenseValid = Boolean(asset.licenseType?.trim());
  if (!licenseValid) {
    errors.push('Commercial license type metadata is required.');
  }
  if (!glbCheckedValid) {
    errors.push('Uploaded file failed binary GLB header validation.');
  }

  return {
    valid: errors.length === 0,
    glbValid: glbCheckedValid,
    dimensionsValid,
    licenseValid,
    errors,
  };
}

export function loadManagedAssets(): AssetMetadata[] {
  if (typeof window === 'undefined') return ASSET_LIBRARY;
  try {
    const raw = window.localStorage.getItem(ADMIN_ASSETS_STORAGE_KEY);
    if (!raw) return ASSET_LIBRARY;
    const overrides = JSON.parse(raw) as AssetMetadata[];
    if (!Array.isArray(overrides)) return ASSET_LIBRARY;

    const map = new Map<string, AssetMetadata>();
    for (const base of ASSET_LIBRARY) map.set(base.assetId, base);
    for (const custom of overrides) map.set(custom.assetId, custom);
    return Array.from(map.values());
  } catch {
    return ASSET_LIBRARY;
  }
}

export function saveManagedAssets(assets: AssetMetadata[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ADMIN_ASSETS_STORAGE_KEY, JSON.stringify(assets));
  } catch {
    // Ignore storage quota errors for large inline data URLs
  }
}

export function getManagedAssetById(assetId: string): AssetMetadata | undefined {
  return loadManagedAssets().find((a) => a.assetId === assetId);
}
