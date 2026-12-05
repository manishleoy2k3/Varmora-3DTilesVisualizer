'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  loadManagedAssets,
  saveManagedAssets,
  validateAssetMetadata,
  validateGlbBuffer,
} from '@/lib/assets/assetStore';
import {
  AssetCategory,
  AssetMetadata,
  AssetSubCategory,
  QualityTier,
} from '@/types/asset';

const AssetPreview3D = dynamic(
  () => import('@/components/admin/AssetPreview3D').then((m) => m.AssetPreview3D),
  { ssr: false }
);

const CATEGORIES: AssetCategory[] = [
  'bathroom',
  'bedroom',
  'living',
  'lighting',
  'architectural',
  'decorative',
];

const SUBCATEGORIES: AssetSubCategory[] = [
  'bathtub',
  'shower_system',
  'shower_enclosure',
  'faucet',
  'washbasin',
  'commode',
  'vanity',
  'mirror',
  'towel_rack',
  'accessories',
  'shower_bench',
  'bed',
  'bedside_table',
  'wardrobe',
  'dressing_table',
  'bench',
  'sofa',
  'armchair',
  'coffee_table',
  'side_table',
  'tv_console',
  'display_cabinet',
  'chandelier',
  'pendant_light',
  'wall_light',
  'window',
  'plant',
  'rug',
];

function createBlankDraft(): AssetMetadata {
  return {
    assetId: `custom-asset-${Date.now().toString(36)}`,
    assetName: '',
    category: 'bathroom',
    subCategory: 'bathtub',
    roomTypes: ['bathroom'],
    styleTags: ['luxury'],
    assetUrl: '',
    thumbnailUrl: '',
    manufacturer: 'Varmora Atelier',
    licenseType: 'Commercial Original',
    width: 1.0,
    height: 0.8,
    depth: 0.6,
    defaultPosition: [0, 0, 0],
    defaultRotation: [0, 0, 0],
    defaultScale: [1, 1, 1],
    collisionEnabled: true,
    materialVariants: { metal: ['metal_brushed_gold', 'metal_matte_black', 'metal_chrome'] },
    defaultVariantIds: { metal: 'metal_brushed_gold' },
    qualityTier: 'luxury',
    isActive: true,
  };
}

export default function AdminAssetsPage() {
  const [assets, setAssets] = useState<AssetMetadata[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<AssetMetadata>(createBlankDraft);
  const [glbValid, setGlbValid] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    const loaded = loadManagedAssets();
    setAssets(loaded);
    if (loaded.length > 0) {
      setSelectedId(loaded[0].assetId);
      setDraft(loaded[0]);
    }
  }, []);

  const filtered = useMemo(() => {
    return assets.filter((a) => {
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          a.assetName.toLowerCase().includes(q) ||
          a.assetId.toLowerCase().includes(q) ||
          a.subCategory.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [assets, categoryFilter, search]);

  const validation = useMemo(() => validateAssetMetadata(draft, glbValid), [draft, glbValid]);

  const handleGlbUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const buf = await file.arrayBuffer();
    const check = validateGlbBuffer(buf);
    setGlbValid(check.valid);
    if (!check.valid) {
      setStatusMessage(check.reason ?? 'Invalid GLB file');
      return;
    }
    const blobUrl = URL.createObjectURL(file);
    setDraft((prev) => ({
      ...prev,
      assetUrl: blobUrl,
      assetName: prev.assetName || file.name.replace(/\.(glb|gltf)$/i, ''),
    }));
    setStatusMessage(`Validated GLB binary (${(file.size / 1024).toFixed(1)} KB). Ready to preview & publish.`);
  };

  const handleThumbnailUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({ ...prev, thumbnailUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveDraft = () => {
    if (!validation.valid) return;
    const exists = assets.some((a) => a.assetId === draft.assetId);
    const next = exists
      ? assets.map((a) => (a.assetId === draft.assetId ? draft : a))
      : [draft, ...assets];
    setAssets(next);
    saveManagedAssets(next);
    setSelectedId(draft.assetId);
    setStatusMessage(`Saved "${draft.assetName}" to the Varmora 3D Asset Library.`);
  };

  const handleToggleActive = (assetId: string) => {
    const next = assets.map((a) =>
      a.assetId === assetId ? { ...a, isActive: !a.isActive } : a
    );
    setAssets(next);
    saveManagedAssets(next);
    if (draft.assetId === assetId) {
      setDraft((prev) => ({ ...prev, isActive: !prev.isActive }));
    }
  };

  const handleDelete = (assetId: string) => {
    const next = assets.filter((a) => a.assetId !== assetId);
    setAssets(next);
    saveManagedAssets(next);
    if (selectedId === assetId) {
      setSelectedId(next[0]?.assetId ?? null);
      if (next[0]) setDraft(next[0]);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0e11] text-zinc-100 flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-zinc-800 px-6 py-3.5 bg-[#121418]">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-amber-500/60"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to 3D Studio
          </Link>
          <div>
            <h1 className="text-sm font-semibold tracking-wide text-zinc-100">
              Varmora 3D — Admin Asset Library Management
            </h1>
            <p className="text-[11px] text-zinc-400">
              {assets.length} total assets · Upload GLB models, validate geometry & license, preview in 3D, and publish without code changes
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            const blank = createBlankDraft();
            setSelectedId(blank.assetId);
            setDraft(blank);
            setGlbValid(true);
            setStatusMessage(null);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" /> New GLB Asset
        </button>
      </header>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 p-6">
        {/* Left: Asset Library List */}
        <section className="lg:col-span-4 rounded-xl border border-zinc-800 bg-[#121418] p-4 flex flex-col gap-3 max-h-[calc(100vh-120px)]">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search assets by name or ID…"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-2 pl-8 pr-3 text-xs text-zinc-100 focus:border-amber-400/60 focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {['all', ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-md px-2 py-1 text-[10px] font-medium capitalize cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                    : 'bg-zinc-900 text-zinc-400 border border-zinc-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            {filtered.map((a) => {
              const active = a.assetId === selectedId;
              return (
                <div
                  key={a.assetId}
                  onClick={() => {
                    setSelectedId(a.assetId);
                    setDraft(a);
                    setGlbValid(true);
                    setStatusMessage(null);
                  }}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 cursor-pointer transition ${
                    active
                      ? 'border-amber-500/70 bg-amber-500/10'
                      : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <p className="truncate text-xs font-medium text-zinc-100">{a.assetName}</p>
                    <p className="text-[10px] text-zinc-400">
                      {a.category} · {a.subCategory} · {a.width}×{a.depth}×{a.height}m
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleActive(a.assetId);
                      }}
                      title={a.isActive ? 'Deactivate asset' : 'Activate asset'}
                      className={`p-1 rounded ${a.isActive ? 'text-emerald-400' : 'text-zinc-500'}`}
                    >
                      {a.isActive ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(a.assetId);
                      }}
                      title="Delete asset"
                      className="p-1 rounded text-zinc-500 hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Center: 3D Live Preview & Validation */}
        <section className="lg:col-span-4 flex flex-col gap-4">
          <div className="h-80 lg:h-[420px]">
            <AssetPreview3D assetUrl={draft.assetUrl} />
          </div>

          <div className="rounded-xl border border-zinc-800 bg-[#121418] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-200">Pre-Publish Validation</span>
              {validation.valid ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Ready to Publish
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-400">
                  <AlertTriangle className="h-3.5 w-3.5" /> Needs Attention
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2 text-[10px]">
              <div className={`rounded border p-2 ${validation.glbValid ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-300' : 'border-red-500/40 text-red-300'}`}>
                GLB Binary: {validation.glbValid ? 'Valid' : 'Invalid'}
              </div>
              <div className={`rounded border p-2 ${validation.dimensionsValid ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-300' : 'border-red-500/40 text-red-300'}`}>
                Dimensions: {validation.dimensionsValid ? 'Valid' : 'Invalid'}
              </div>
              <div className={`rounded border p-2 ${validation.licenseValid ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-300' : 'border-red-500/40 text-red-300'}`}>
                License: {validation.licenseValid ? 'Verified' : 'Missing'}
              </div>
            </div>
            {validation.errors.length > 0 && (
              <ul className="text-[11px] text-amber-300 list-disc pl-4 space-y-0.5">
                {validation.errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            )}
            {statusMessage && (
              <p className="text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-2.5 py-1.5">
                {statusMessage}
              </p>
            )}
          </div>
        </section>

        {/* Right: Metadata & Upload Form */}
        <section className="lg:col-span-4 rounded-xl border border-zinc-800 bg-[#121418] p-4 space-y-3 overflow-y-auto max-h-[calc(100vh-120px)]">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Asset Metadata & Upload
          </h2>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-zinc-700 bg-zinc-900/60 p-3 text-[11px] text-zinc-300 hover:border-amber-500/60 cursor-pointer">
              <Upload className="h-4 w-4 text-amber-400" />
              <span>Upload .GLB Model</span>
              <input type="file" accept=".glb,.gltf" onChange={handleGlbUpload} className="hidden" />
            </label>
            <label className="flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-zinc-700 bg-zinc-900/60 p-3 text-[11px] text-zinc-300 hover:border-amber-500/60 cursor-pointer">
              <Upload className="h-4 w-4 text-zinc-400" />
              <span>Upload Thumbnail</span>
              <input type="file" accept="image/*" onChange={handleThumbnailUpload} className="hidden" />
            </label>
          </div>

          <div className="space-y-2 text-xs">
            <label className="block">
              <span className="text-[11px] text-zinc-400">Asset Name</span>
              <input
                type="text"
                value={draft.assetName}
                onChange={(e) => setDraft({ ...draft, assetName: e.target.value })}
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-zinc-100"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-[11px] text-zinc-400">Category</span>
                <select
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value as AssetCategory })}
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-zinc-100"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-[11px] text-zinc-400">Subcategory</span>
                <select
                  value={draft.subCategory}
                  onChange={(e) => setDraft({ ...draft, subCategory: e.target.value as AssetSubCategory })}
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-zinc-100"
                >
                  {SUBCATEGORIES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="block">
                <span className="text-[11px] text-zinc-400">Width (m)</span>
                <input
                  type="number"
                  step={0.05}
                  value={draft.width}
                  onChange={(e) => setDraft({ ...draft, width: parseFloat(e.target.value) || 0 })}
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-zinc-100"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-zinc-400">Depth (m)</span>
                <input
                  type="number"
                  step={0.05}
                  value={draft.depth}
                  onChange={(e) => setDraft({ ...draft, depth: parseFloat(e.target.value) || 0 })}
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-zinc-100"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-zinc-400">Height (m)</span>
                <input
                  type="number"
                  step={0.05}
                  value={draft.height}
                  onChange={(e) => setDraft({ ...draft, height: parseFloat(e.target.value) || 0 })}
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-zinc-100"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-[11px] text-zinc-400">License Type</span>
                <input
                  type="text"
                  value={draft.licenseType}
                  onChange={(e) => setDraft({ ...draft, licenseType: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-zinc-100"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-zinc-400">Quality Tier</span>
                <select
                  value={draft.qualityTier}
                  onChange={(e) => setDraft({ ...draft, qualityTier: e.target.value as QualityTier })}
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-zinc-100"
                >
                  <option value="standard">standard</option>
                  <option value="luxury">luxury</option>
                  <option value="ultra_luxury">ultra_luxury</option>
                </select>
              </label>
            </div>

            <label className="block">
              <span className="text-[11px] text-zinc-400">GLB Asset URL</span>
              <input
                type="text"
                value={draft.assetUrl}
                onChange={(e) => setDraft({ ...draft, assetUrl: e.target.value })}
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-zinc-100"
              />
            </label>

            <label className="flex items-center gap-2 pt-1 text-[11px] text-zinc-300">
              <input
                type="checkbox"
                checked={draft.collisionEnabled}
                onChange={(e) => setDraft({ ...draft, collisionEnabled: e.target.checked })}
                className="accent-amber-400"
              />
              Enable room collision boundary
            </label>

            <button
              type="button"
              disabled={!validation.valid}
              onClick={handleSaveDraft}
              className="w-full mt-2 rounded-lg bg-amber-500 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-40 cursor-pointer"
            >
              Save & Publish Asset
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
