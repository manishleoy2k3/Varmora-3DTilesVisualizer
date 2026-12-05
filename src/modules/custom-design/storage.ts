import { createCustomRoomDesign } from './roomGeometry';
import { CustomDesignConfig } from './types';

const ACTIVE_CUSTOM_DESIGN_KEY = 'varmora-custom-design-active-v1';
const SAVED_CUSTOM_DESIGNS_KEY = 'varmora-custom-design-saved-list-v1';

export function loadActiveCustomDesign(): CustomDesignConfig {
  if (typeof window === 'undefined') {
    return createCustomRoomDesign('bathroom');
  }
  try {
    const raw = window.localStorage.getItem(ACTIVE_CUSTOM_DESIGN_KEY);
    if (!raw) return createCustomRoomDesign('bathroom');
    const parsed = JSON.parse(raw) as CustomDesignConfig;
    if (parsed && parsed.moduleType === 'custom_design' && Array.isArray(parsed.walls)) {
      return parsed;
    }
  } catch {
    // ignore malformed localStorage
  }
  return createCustomRoomDesign('bathroom');
}

export function saveActiveCustomDesign(design: CustomDesignConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACTIVE_CUSTOM_DESIGN_KEY, JSON.stringify(design));
  } catch {
    // ignore quota errors
  }
}

export function listSavedCustomDesigns(): CustomDesignConfig[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_CUSTOM_DESIGNS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CustomDesignConfig[];
    return Array.isArray(parsed)
      ? parsed.filter((d) => d && d.moduleType === 'custom_design' && Array.isArray(d.walls))
      : [];
  } catch {
    return [];
  }
}

export function saveCustomDesignToLibrary(design: CustomDesignConfig): CustomDesignConfig[] {
  const existing = listSavedCustomDesigns();
  const nextItem: CustomDesignConfig = {
    ...design,
    moduleType: 'custom_design',
    updatedAt: new Date().toISOString(),
  };
  const idx = existing.findIndex((d) => d.id === nextItem.id);
  const nextList =
    idx >= 0
      ? existing.map((d, i) => (i === idx ? nextItem : d))
      : [nextItem, ...existing];

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SAVED_CUSTOM_DESIGNS_KEY, JSON.stringify(nextList));
    } catch {
      // ignore quota errors
    }
  }
  return nextList;
}

export function deleteSavedCustomDesign(id: string): CustomDesignConfig[] {
  const nextList = listSavedCustomDesigns().filter((d) => d.id !== id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SAVED_CUSTOM_DESIGNS_KEY, JSON.stringify(nextList));
    } catch {
      // ignore
    }
  }
  return nextList;
}
