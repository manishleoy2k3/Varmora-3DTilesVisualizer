'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Plus,
  RefreshCw,
  RotateCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  getVariantOption,
} from '@/data/assets';
import { getManagedAssetById, loadManagedAssets } from '@/lib/assets/assetStore';
import { getRoomTemplateById } from '@/data/rooms';
import { AssetMetadata, PlacedAsset } from '@/types/asset';

interface FurniturePanelProps {
  roomTemplateId: string;
  furniture: PlacedAsset[];
  selectedInstanceId: string | null;
  onSelectInstance: (instanceId: string | null) => void;
  onUpdateFurniture: (next: PlacedAsset[]) => void;
}

const FILTER_GROUPS: { id: string; label: string; subCategories?: string[] }[] = [
  { id: 'all', label: 'All' },
  { id: 'bathtub', label: 'Tubs', subCategories: ['bathtub'] },
  { id: 'shower', label: 'Showers', subCategories: ['shower_system', 'shower_enclosure'] },
  { id: 'vanity', label: 'Vanities', subCategories: ['vanity', 'washbasin', 'faucet'] },
  { id: 'mirror', label: 'Mirrors', subCategories: ['mirror'] },
  { id: 'commode', label: 'WC', subCategories: ['commode'] },
  { id: 'decor', label: 'Decor & Light', subCategories: ['accessories', 'towel_rack', 'shower_bench', 'plant', 'rug', 'pendant_light', 'wall_light'] },
];

export function FurniturePanel({
  roomTemplateId,
  furniture,
  selectedInstanceId,
  onSelectInstance,
  onUpdateFurniture,
}: FurniturePanelProps) {
  const [search, setSearch] = useState('');
  const [filterGroup, setFilterGroup] = useState('all');

  const template = getRoomTemplateById(roomTemplateId);
  const halfW = template.dimensionsM.width / 2;
  const halfD = template.dimensionsM.depth / 2;

  const selectedItem = useMemo(
    () => furniture.find((f) => f.instanceId === selectedInstanceId) ?? null,
    [furniture, selectedInstanceId]
  );
  const selectedMeta = selectedItem ? getManagedAssetById(selectedItem.assetId) : undefined;
  const allAssets = useMemo(() => loadManagedAssets(), []);

  const replacementOptions = useMemo(() => {
    if (!selectedMeta) return [];
    return allAssets.filter(
      (a) => a.isActive && a.subCategory === selectedMeta.subCategory && a.assetId !== selectedMeta.assetId
    );
  }, [allAssets, selectedMeta]);

  const catalogAssets = useMemo(() => {
    const group = FILTER_GROUPS.find((g) => g.id === filterGroup);
    return allAssets.filter((a) => {
      if (!a.isActive) return false;
      if (group?.subCategories && !group.subCategories.includes(a.subCategory)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          a.assetName.toLowerCase().includes(q) ||
          a.subCategory.toLowerCase().includes(q) ||
          a.styleTags.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [filterGroup, search]);

  const updateSelected = (updater: (item: PlacedAsset) => PlacedAsset) => {
    if (!selectedItem) return;
    onUpdateFurniture(
      furniture.map((f) => (f.instanceId === selectedItem.instanceId ? updater(f) : f))
    );
  };

  const handleReplaceAsset = (nextAsset: AssetMetadata) => {
    if (!selectedItem) return;
    updateSelected((item) => ({
      ...item,
      assetId: nextAsset.assetId,
      label: nextAsset.assetName,
      variants: { ...nextAsset.defaultVariantIds },
    }));
  };

  const handleAddAsset = (asset: AssetMetadata) => {
    const newId = `${asset.assetId}-${Date.now().toString(36)}`;
    const newItem: PlacedAsset = {
      instanceId: newId,
      assetId: asset.assetId,
      label: asset.assetName,
      position: [...asset.defaultPosition],
      rotation: [...asset.defaultRotation],
      scale: [...asset.defaultScale],
      variants: { ...asset.defaultVariantIds },
    };
    onUpdateFurniture([...furniture, newItem]);
    onSelectInstance(newId);
  };

  const handleRemoveSelected = () => {
    if (!selectedItem) return;
    onUpdateFurniture(furniture.filter((f) => f.instanceId !== selectedItem.instanceId));
    onSelectInstance(null);
  };

  const renderVariantSwatches = (
    title: string,
    slotKey: 'metal' | 'wood' | 'ceramic' | 'stone',
    variantIds?: string[]
  ) => {
    if (!variantIds || variantIds.length === 0 || !selectedItem) return null;
    const currentId = selectedItem.variants[slotKey];
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-zinc-400">{title}</span>
          <span className="text-zinc-200 font-medium">
            {getVariantOption(currentId)?.label ?? 'Default'}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {variantIds.map((vid) => {
            const opt = getVariantOption(vid);
            if (!opt) return null;
            const active = currentId === vid;
            return (
              <button
                key={vid}
                type="button"
                title={opt.label}
                onClick={() =>
                  updateSelected((item) => ({
                    ...item,
                    variants: { ...item.variants, [slotKey]: vid },
                  }))
                }
                className={`h-6 w-6 rounded-full border transition flex items-center justify-center cursor-pointer ${
                  active
                    ? 'border-amber-400 ring-2 ring-amber-400/40 scale-105'
                    : 'border-zinc-700 hover:border-zinc-500'
                }`}
                style={{ backgroundColor: opt.colorHex }}
              >
                {active && <Check className="h-3 w-3 text-amber-300 drop-shadow" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Room Fixtures Selector */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          In Room ({furniture.length} Fixtures)
        </p>
        <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
          {furniture.map((item) => {
            const active = item.instanceId === selectedInstanceId;
            return (
              <button
                key={item.instanceId}
                type="button"
                onClick={() => onSelectInstance(active ? null : item.instanceId)}
                className={`w-full flex items-center justify-between rounded-md border px-2.5 py-1.5 text-left text-xs transition cursor-pointer ${
                  active
                    ? 'border-amber-500/70 bg-amber-500/10 text-amber-200'
                    : 'border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                <span className="truncate">{item.label}</span>
                <span className="text-[10px] text-zinc-500 ml-2 shrink-0">
                  {active ? 'Selected' : 'Edit'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Fixture Editor */}
      {selectedItem && selectedMeta && (
        <div className="rounded-xl border border-amber-500/30 bg-zinc-900/70 p-3 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-zinc-100">{selectedItem.label}</p>
              <p className="text-[10px] text-zinc-400">
                {selectedMeta.width.toFixed(2)}m × {selectedMeta.depth.toFixed(2)}m × {selectedMeta.height.toFixed(2)}m
                {selectedMeta.plumbingConstrained ? ' • Plumbing Zone' : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={handleRemoveSelected}
              title="Remove fixture"
              className="rounded-md p-1.5 text-zinc-400 hover:bg-red-500/15 hover:text-red-400 transition cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Material Variants */}
          {renderVariantSwatches('Metal Finish', 'metal', selectedMeta.materialVariants.metal)}
          {renderVariantSwatches('Cabinet / Wood', 'wood', selectedMeta.materialVariants.wood)}
          {renderVariantSwatches('Ceramic / Tub', 'ceramic', selectedMeta.materialVariants.ceramic)}
          {renderVariantSwatches('Countertop Stone', 'stone', selectedMeta.materialVariants.stone)}

          {/* Replace Model */}
          {replacementOptions.length > 0 && (
            <div className="space-y-1.5 pt-1 border-t border-zinc-800">
              <p className="text-[11px] text-zinc-400 flex items-center gap-1">
                <RefreshCw className="h-3 w-3" /> Replace Model Style
              </p>
              <div className="space-y-1">
                {replacementOptions.map((alt) => (
                  <button
                    key={alt.assetId}
                    type="button"
                    onClick={() => handleReplaceAsset(alt)}
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950/60 px-2.5 py-1.5 text-left text-[11px] text-zinc-200 hover:border-amber-500/50 transition cursor-pointer"
                  >
                    {alt.assetName}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Position & Rotation (clamped inside room walls) */}
          <div className="space-y-2 pt-1 border-t border-zinc-800">
            <div className="flex items-center justify-between text-[11px] text-zinc-400">
              <span>Position (X / Z)</span>
              <button
                type="button"
                onClick={() =>
                  updateSelected((item) => ({
                    ...item,
                    rotation: [
                      item.rotation[0],
                      item.rotation[1] + Math.PI / 4,
                      item.rotation[2],
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 rounded border border-zinc-700 px-1.5 py-0.5 text-[10px] text-zinc-200 hover:border-amber-500/60 cursor-pointer"
              >
                <RotateCw className="h-2.5 w-2.5" /> +45°
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[10px] text-zinc-400">
                X ({selectedItem.position[0].toFixed(2)}m)
                <input
                  type="range"
                  min={-halfW + 0.2}
                  max={halfW - 0.2}
                  step={0.04}
                  value={selectedItem.position[0]}
                  onChange={(e) => {
                    const nx = parseFloat(e.target.value);
                    updateSelected((item) => ({
                      ...item,
                      position: [nx, item.position[1], item.position[2]],
                    }));
                  }}
                  className="w-full accent-amber-400"
                />
              </label>
              <label className="text-[10px] text-zinc-400">
                Z ({selectedItem.position[2].toFixed(2)}m)
                <input
                  type="range"
                  min={-halfD + 0.01}
                  max={halfD - 0.25}
                  step={0.04}
                  value={selectedItem.position[2]}
                  onChange={(e) => {
                    const nz = parseFloat(e.target.value);
                    updateSelected((item) => ({
                      ...item,
                      position: [item.position[0], item.position[1], nz],
                    }));
                  }}
                  className="w-full accent-amber-400"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Browse & Add Asset Library */}
      <div className="space-y-2.5 pt-2 border-t border-zinc-800/80">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          Add from Luxury Asset Library
        </p>
        <div className="relative">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search bathtub, faucet, mirror…"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-1.5 pl-8 pr-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400/60 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {FILTER_GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setFilterGroup(g.id)}
              className={`rounded-md px-2 py-1 text-[10px] font-medium transition cursor-pointer ${
                filterGroup === g.id
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                  : 'bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-zinc-200'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
        <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
          {catalogAssets.map((asset) => (
            <div
              key={asset.assetId}
              className="flex items-center justify-between rounded-lg border border-zinc-800/90 bg-zinc-900/50 px-2.5 py-2"
            >
              <div className="min-w-0 pr-2">
                <p className="truncate text-xs font-medium text-zinc-200">{asset.assetName}</p>
                <p className="text-[10px] text-zinc-500">
                  {asset.width.toFixed(2)}×{asset.depth.toFixed(2)}m • {asset.qualityTier.replace('_', ' ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleAddAsset(asset)}
                className="shrink-0 inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[10px] font-semibold text-amber-300 hover:bg-amber-500/20 cursor-pointer"
              >
                <Plus className="h-3 w-3" /> Add
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
