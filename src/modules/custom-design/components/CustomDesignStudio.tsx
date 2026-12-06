'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  ArrowLeft,
  Camera,
  Check,
  Compass,
  Copy,
  Download,
  Film,
  FolderOpen,
  Footprints,
  Grid3X3,
  Layers,
  LayoutGrid,
  Loader2,
  MessageCircle,
  Plus,
  Route,
  Ruler,
  Save,
  Search,
  Share2,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { AMBIANCE_PRESETS } from '@/data/ambiances';
import { ASSET_LIBRARY, MATERIAL_VARIANTS, getAssetById } from '@/data/assets';
import {
  getFinishMaterialDefaults,
  GROUT_COLOR_PRESETS,
  STANDARD_TILE_DIMENSIONS_MM,
  VARMORA_TILES,
} from '@/data/tiles';
import { generateQrMatrix } from '@/lib/share/qrSvg';
import {
  BookmatchMode,
  LightingPreset,
  SurfaceFinish,
  TileArrangement,
  TileProduct,
  TileRotationDeg,
} from '@/types/scene';
import { calculateTileCuttingSummary } from '@/lib/three/uvAndMaterial';
import { TileUploadModal } from '@/components/studio/TileUploadModal';
import { resolveFixturePlacement } from '../collision';
import {
  computeWallGeometry,
  convertDesignToShape,
  createCustomRoomDesign,
  formatLength,
  resizePerimeterWalls,
} from '../roomGeometry';
import {
  deleteSavedCustomDesign,
  listSavedCustomDesigns,
  loadActiveCustomDesign,
  saveActiveCustomDesign,
  saveCustomDesignToLibrary,
} from '../storage';
import {
  CustomDesignConfig,
  CustomEditorTool,
  CustomFurnitureItem,
  CustomRoomType,
  CustomSurfaceConfig,
  CustomViewMode,
} from '../types';
import { FloorPlan2DEditor } from './FloorPlan2DEditor';
import { SimpleDesignStudio } from './SimpleDesignStudio';

const Custom3DCanvas = dynamic(
  () => import('./Custom3DCanvas').then((m) => m.Custom3DCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#14151a] text-sm text-zinc-400">
        Generating 3D Room Geometry…
      </div>
    ),
  }
);

const Immersive360Viewer = dynamic(
  () => import('@/components/three/Immersive360Viewer').then((m) => m.Immersive360Viewer),
  { ssr: false }
);

type WorkspaceLayoutMode = '2d' | '3d' | 'split';
type SidebarTab = 'layout' | 'tiles' | 'ambiance';

export function CustomDesignStudio() {
  const [design, setDesignState] = useState<CustomDesignConfig>(() => loadActiveCustomDesign());
  const [undoStack, setUndoStack] = useState<CustomDesignConfig[]>([]);
  const [redoStack, setRedoStack] = useState<CustomDesignConfig[]>([]);
  const [savedDesigns, setSavedDesigns] = useState<CustomDesignConfig[]>([]);

  const setDesign = useCallback(
    (updater: CustomDesignConfig | ((prev: CustomDesignConfig) => CustomDesignConfig)) => {
      setDesignState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        if (next !== prev) {
          setUndoStack((u) => [...u.slice(-29), prev]);
          setRedoStack([]);
        }
        return next;
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setUndoStack((u) => {
      if (u.length === 0) return u;
      const previous = u[u.length - 1];
      setDesignState((curr) => {
        setRedoStack((r) => [...r, curr]);
        return previous;
      });
      return u.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const next = r[r.length - 1];
      setDesignState((curr) => {
        setUndoStack((u) => [...u, curr]);
        return next;
      });
      return r.slice(0, -1);
    });
  }, []);
  const [studioMode, setStudioMode] = useState<'simple' | 'advanced'>('simple');
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceLayoutMode>('split');
  const [viewMode, setViewMode] = useState<CustomViewMode>('orbit');
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('layout');
  const [activeTool, setActiveTool] = useState<CustomEditorTool>('select');

  const [selectedSurfaceKey, setSelectedSurfaceKey] = useState<string>('floor');
  const [selectedWallId, setSelectedWallId] = useState<string | null>(null);
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<string | null>(null);
  const [selectedOpeningId, setSelectedOpeningId] = useState<string | null>(null);

  const [tileSearch, setTileSearch] = useState('');
  const [assetSearch, setAssetSearch] = useState('');
  const [customTiles, setCustomTiles] = useState<TileProduct[]>([]);
  const [showTileUpload, setShowTileUpload] = useState(false);
  const [show360Modal, setShow360Modal] = useState(false);
  const [preview360Url, setPreview360Url] = useState<string | null>(null);
  const [renderQuality, setRenderQuality] = useState<'1080p' | '4k' | '8k'>('4k');
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  // Dimension inputs (buffered so typing 3.6 doesn't jump mid-keystroke)
  const [dimW, setDimW] = useState(() => design.widthM.toString());
  const [dimD, setDimD] = useState(() => design.depthM.toString());
  const [dimH, setDimH] = useState(() => design.heightM.toString());

  // Video & Share state
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [walkthroughPlaying, setWalkthroughPlaying] = useState(false);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);
  const [renderJobStatus, setRenderJobStatus] = useState<string | null>(null);

  const [shareOpen, setShareOpen] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);

  useEffect(() => {
    setSavedDesigns(listSavedCustomDesigns());
  }, []);

  useEffect(() => {
    saveActiveCustomDesign(design);
  }, [design]);

  useEffect(() => {
    setDimW(design.widthM.toString());
    setDimD(design.depthM.toString());
    setDimH(design.heightM.toString());
  }, [design.widthM, design.depthM, design.heightM]);

  const handleRoomTypeChange = (roomType: CustomRoomType) => {
    const fresh = createCustomRoomDesign(roomType);
    setDesign(fresh);
    setSelectedSurfaceKey('floor');
    setSelectedWallId(null);
    setSelectedFurnitureId(null);
    setSelectedOpeningId(null);
  };

  const applyDimensions = () => {
    const w = parseFloat(dimW);
    const d = parseFloat(dimD);
    const h = parseFloat(dimH);
    if (Number.isFinite(w) && Number.isFinite(d) && Number.isFinite(h)) {
      setDesign((prev) => resizePerimeterWalls(prev, w, d, h));
    }
  };

  const addFurnitureItem = useCallback(
    (assetId: string, x = 0, z = 0) => {
      const meta = getAssetById(assetId);
      if (!meta) return;
      const placed = resolveFixturePlacement(x, z, assetId, 1, design);
      const item: CustomFurnitureItem = {
        instanceId: `inst-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        assetId: meta.assetId,
        label: meta.assetName,
        x: placed.x,
        z: placed.z,
        y: meta.defaultPosition[1] ?? 0,
        rotationYDeg: 0,
        scale: 1,
        variants: { ...meta.defaultVariantIds },
      };
      setDesign((prev) => ({
        ...prev,
        furniture: [...prev.furniture, item],
        updatedAt: new Date().toISOString(),
      }));
      setSelectedFurnitureId(item.instanceId);
    },
    [design, setDesign]
  );

  const activeSurfaceConfig: CustomSurfaceConfig = useMemo(() => {
    if (selectedSurfaceKey === 'floor') return design.floorSurface;
    const wall = design.walls.find((w) => w.id === selectedSurfaceKey);
    return wall?.surfaceConfig ?? design.floorSurface;
  }, [design.floorSurface, design.walls, selectedSurfaceKey]);

  const updateActiveSurface = (updater: (prev: CustomSurfaceConfig) => CustomSurfaceConfig) => {
    setDesign((prev) => {
      if (selectedSurfaceKey === 'floor') {
        return {
          ...prev,
          floorSurface: updater(prev.floorSurface),
          updatedAt: new Date().toISOString(),
        };
      }
      return {
        ...prev,
        walls: prev.walls.map((w) =>
          w.id === selectedSurfaceKey ? { ...w, surfaceConfig: updater(w.surfaceConfig) } : w
        ),
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleSelectSurfaceFrom3D = (surfaceKey: string) => {
    setSelectedSurfaceKey(surfaceKey);
    setSidebarTab('tiles');
  };

  const handleSaveDesign = () => {
    const nextList = saveCustomDesignToLibrary(design);
    setSavedDesigns(nextList);
    setSaveToast('Saved to Custom Designs');
    setTimeout(() => setSaveToast(null), 2200);
  };

  const handleCaptureStillRender = () => {
    const canvas = glCanvasRef.current;
    if (!canvas) {
      setWorkspaceMode('3d');
      return;
    }
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${design.name.replace(/\s+/g, '_').toLowerCase()}_render.png`;
    a.click();
  };

  const handleRecordWalkthroughVideo = async () => {
    if (workspaceMode === '2d') setWorkspaceMode('3d');
    setViewMode('walkthrough');
    setWalkthroughPlaying(true);
    await new Promise((r) => setTimeout(r, 350));

    const canvas = glCanvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') {
      setRenderJobStatus('MediaRecorder unavailable on this browser.');
      return;
    }

    setIsRecordingVideo(true);
    setRecordedVideoUrl(null);
    const stream = canvas.captureStream(30);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_000_000 });
    const chunks: BlobPart[] = [];

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      setRecordedVideoUrl(URL.createObjectURL(blob));
      setIsRecordingVideo(false);
    };

    recorder.start(250);
    await new Promise((r) => setTimeout(r, 8000));
    recorder.stop();
  };

  const handleQueueCloudVideo = async () => {
    setRenderJobStatus('Queuing Cloud Video Render…');
    try {
      const res = await fetch('/api/render-jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: design.id,
          type: 'video_walkthrough',
          payload: { moduleType: 'custom_design', roomType: design.roomType },
        }),
      });
      const data = await res.json();
      setRenderJobStatus(
        data.jobId ? `Queued Cloud Job: ${data.jobId}` : 'Failed to queue render job'
      );
    } catch {
      setRenderJobStatus('Network error queuing cloud render');
    }
  };

  const handleOpenShare = async () => {
    setShareOpen(true);
    setShareLoading(true);
    setShareUrl(null);
    try {
      const snapshot = glCanvasRef.current ? glCanvasRef.current.toDataURL('image/jpeg', 0.85) : null;
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleType: 'custom_design',
          customDesign: design,
          panoramaDataUrl: snapshot,
        }),
      });
      const data = await res.json();
      if (data.sharePath) {
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        setShareUrl(`${origin}${data.sharePath}`);
      }
    } finally {
      setShareLoading(false);
    }
  };

  const filteredAssets = useMemo(() => {
    const q = assetSearch.trim().toLowerCase();
    return ASSET_LIBRARY.filter((a) => {
      const matchesRoom =
        design.roomType === 'kitchen'
          ? a.roomTypes.includes('kitchen') ||
            a.subCategory === 'faucet' ||
            a.subCategory === 'washbasin' ||
            a.subCategory === 'vanity' ||
            a.subCategory === 'display_cabinet' ||
            a.subCategory === 'coffee_table' ||
            a.category === 'lighting' ||
            a.category === 'decorative'
          : a.roomTypes.includes(design.roomType) || a.category === 'lighting';
      const matchesQuery =
        !q ||
        a.assetName.toLowerCase().includes(q) ||
        a.subCategory.toLowerCase().includes(q);
      return matchesRoom && matchesQuery;
    });
  }, [assetSearch, design.roomType]);

  const filteredTiles = useMemo(() => {
    const q = tileSearch.trim().toLowerCase();
    const pool = [...customTiles, ...VARMORA_TILES];
    return pool.filter((t) => {
      const matchesApp =
        selectedSurfaceKey === 'floor'
          ? t.application === 'floor' || t.application === 'both'
          : t.application === 'wall' || t.application === 'both';
      const matchesQ =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.collection.toLowerCase().includes(q);
      return matchesApp && matchesQ;
    });
  }, [tileSearch, selectedSurfaceKey, customTiles]);

  const activeSurfaceCuttingSummary = useMemo(() => {
    const isFloor = selectedSurfaceKey === 'floor';
    const wall = !isFloor ? design.walls.find((w) => w.id === selectedSurfaceKey) : undefined;
    const widthM = isFloor ? design.widthM : wall ? computeWallGeometry(wall).lengthM : design.widthM;
    const heightM = isFloor ? design.depthM : wall ? wall.heightM : design.heightM;
    return calculateTileCuttingSummary(
      widthM,
      heightM,
      activeSurfaceConfig.dimensionsMm,
      activeSurfaceConfig.rotationDeg,
      activeSurfaceConfig.grout.thicknessMm
    );
  }, [
    selectedSurfaceKey,
    design.walls,
    design.widthM,
    design.depthM,
    design.heightM,
    activeSurfaceConfig.dimensionsMm,
    activeSurfaceConfig.rotationDeg,
    activeSurfaceConfig.grout.thicknessMm,
  ]);

  const qrMatrix = useMemo(() => (shareUrl ? generateQrMatrix(shareUrl) : []), [shareUrl]);

  if (studioMode === 'simple') {
    return (
      <SimpleDesignStudio
        design={design}
        setDesign={setDesign}
        savedDesigns={savedDesigns}
        onSaveDesign={handleSaveDesign}
        onDeleteSavedDesign={(id) => setSavedDesigns(deleteSavedCustomDesign(id))}
        onOpenAdvancedMode={() => setStudioMode('advanced')}
        customTiles={customTiles}
        onAddCustomTile={(tile) => setCustomTiles((prev) => [tile, ...prev])}
      />
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#0e0f13] text-zinc-100">
      {/* Top Studio Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#14151b] px-4 py-2.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setStudioMode('simple')}
            className="inline-flex items-center gap-1 rounded-lg border border-[#d4a359]/40 bg-[#d4a359]/10 px-2.5 py-1.5 text-xs font-medium text-[#d4a359] hover:bg-[#d4a359]/20"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Simple Mode
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-black/30 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-white/10"
          >
            Hub
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-[#d4a359]/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#d4a359]">
                Create Your Own Space
              </span>
              <input
                type="text"
                value={design.name}
                onChange={(e) =>
                  setDesign((prev) => ({
                    ...prev,
                    name: e.target.value,
                    updatedAt: new Date().toISOString(),
                  }))
                }
                aria-label="Custom design name"
                className="border-b border-transparent bg-transparent text-sm font-semibold text-zinc-100 outline-none focus:border-[#d4a359]"
              />
            </div>
          </div>
        </div>

        {/* Workspace View Switcher (2D / 3D / Split) */}
        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-black/40 p-1 text-xs">
          {(
            [
              { id: '2d', label: '2D Floorplan' },
              { id: 'split', label: 'Split 2D + 3D' },
              { id: '3d', label: '3D Room' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setWorkspaceMode(m.id)}
              className={`rounded-lg px-3 py-1 font-medium transition ${
                workspaceMode === m.id
                  ? 'bg-[#d4a359] text-black'
                  : 'text-zinc-300 hover:bg-white/5'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Camera & Actions */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {workspaceMode !== '2d' && (
            <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-black/40 p-0.5">
              <button
                type="button"
                onClick={() => {
                  setViewMode('orbit');
                  setWalkthroughPlaying(false);
                }}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 ${
                  viewMode === 'orbit' ? 'bg-white/15 text-white' : 'text-zinc-400'
                }`}
              >
                <Compass className="h-3.5 w-3.5" />
                360°
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('first_person');
                  setWalkthroughPlaying(false);
                }}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 ${
                  viewMode === 'first_person' ? 'bg-white/15 text-white' : 'text-zinc-400'
                }`}
              >
                <Footprints className="h-3.5 w-3.5" />
                Walk
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('walkthrough');
                  setWalkthroughPlaying(true);
                }}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 ${
                  viewMode === 'walkthrough' ? 'bg-white/15 text-white' : 'text-zinc-400'
                }`}
              >
                <Route className="h-3.5 w-3.5" />
                Tour
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleSaveDesign}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 font-medium text-zinc-200 hover:bg-white/10"
          >
            <Save className="h-3.5 w-3.5 text-[#d4a359]" />
            {saveToast ?? 'Save'}
          </button>

          <button
            type="button"
            onClick={() => setShowSavedDrawer(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 font-medium text-zinc-200 hover:bg-white/10"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            Saved ({savedDesigns.length})
          </button>

          <button
            type="button"
            onClick={handleOpenShare}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4a359] px-3 py-1.5 font-semibold text-black hover:bg-[#e2b56c]"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share
          </button>

          <Link
            href="/3d-experience/templates"
            className="hidden items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-zinc-400 hover:bg-white/5 hover:text-zinc-200 xl:inline-flex"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Pre-Designed
          </Link>
        </div>
      </header>

      {/* Main Studio Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Control Sidebar */}
        <aside className="flex w-80 shrink-0 flex-col border-r border-white/10 bg-[#14151b]">
          {/* Sidebar Tabs */}
          <div className="grid grid-cols-3 border-b border-white/10 text-xs">
            {[
              { id: 'layout' as const, label: 'Room & Items', icon: Ruler },
              { id: 'tiles' as const, label: 'Varmora Tiles', icon: Grid3X3 },
              { id: 'ambiance' as const, label: 'Light & Video', icon: Sparkles },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSidebarTab(t.id)}
                  className={`flex items-center justify-center gap-1.5 py-2.5 font-medium transition ${
                    sidebarTab === t.id
                      ? 'border-b-2 border-[#d4a359] bg-white/5 text-[#d4a359]'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Tab Contents */}
          <div className="flex-1 space-y-4 overflow-y-auto p-3.5 text-xs">
            {sidebarTab === 'layout' && (
              <>
                {/* Room Type */}
                <section className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Room Type
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['bathroom', 'bedroom', 'living', 'kitchen'] as CustomRoomType[]).map((rt) => (
                      <button
                        key={rt}
                        type="button"
                        onClick={() => handleRoomTypeChange(rt)}
                        className={`rounded-lg border px-2.5 py-1.5 text-left capitalize transition ${
                          design.roomType === rt
                            ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f4d49e]'
                            : 'border-white/10 bg-black/30 text-zinc-300 hover:bg-white/5'
                        }`}
                      >
                        {rt}
                      </button>
                    ))}
                  </div>
                </section>

                {/* Room Shape */}
                <section className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Room Shape
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'rectangle', label: 'Rectangle' },
                        { id: 'square', label: 'Square' },
                        { id: 'l_shape', label: 'L-Shape' },
                      ] as const
                    ).map((sh) => (
                      <button
                        key={sh.id}
                        type="button"
                        onClick={() => setDesign((prev) => convertDesignToShape(prev, sh.id))}
                        className={`rounded-lg border px-2 py-1.5 text-center text-[11px] transition ${
                          (design.roomShape ?? 'rectangle') === sh.id
                            ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f4d49e]'
                            : 'border-white/10 bg-black/30 text-zinc-300 hover:bg-white/5'
                        }`}
                      >
                        {sh.label}
                      </button>
                    ))}
                  </div>
                </section>

                {/* Exact Room Dimensions */}
                <section className="space-y-2 rounded-xl border border-white/10 bg-black/25 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      Exact Dimensions (m)
                    </span>
                    <button
                      type="button"
                      onClick={applyDimensions}
                      className="rounded bg-[#d4a359] px-2 py-0.5 text-[11px] font-semibold text-black hover:bg-[#e2b56c]"
                    >
                      Apply
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="space-y-1">
                      <span className="text-[10px] text-zinc-400">Width (m)</span>
                      <input
                        type="number"
                        step="0.1"
                        min="1.8"
                        max="14"
                        value={dimW}
                        onChange={(e) => setDimW(e.target.value)}
                        onBlur={applyDimensions}
                        className="w-full rounded border border-white/15 bg-black/50 px-2 py-1 text-zinc-100 outline-none focus:border-[#d4a359]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[10px] text-zinc-400">Depth (m)</span>
                      <input
                        type="number"
                        step="0.1"
                        min="1.8"
                        max="14"
                        value={dimD}
                        onChange={(e) => setDimD(e.target.value)}
                        onBlur={applyDimensions}
                        className="w-full rounded border border-white/15 bg-black/50 px-2 py-1 text-zinc-100 outline-none focus:border-[#d4a359]"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[10px] text-zinc-400">Height (m)</span>
                      <input
                        type="number"
                        step="0.1"
                        min="2.2"
                        max="5"
                        value={dimH}
                        onChange={(e) => setDimH(e.target.value)}
                        onBlur={applyDimensions}
                        className="w-full rounded border border-white/15 bg-black/50 px-2 py-1 text-zinc-100 outline-none focus:border-[#d4a359]"
                      />
                    </label>
                  </div>
                </section>

                {/* Furniture & Sanitaryware Catalog */}
                <section className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Furniture & Sanitaryware
                  </div>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-zinc-500" />
                    <input
                      type="text"
                      placeholder="Search shower, tub, toilet, vanity…"
                      value={assetSearch}
                      onChange={(e) => setAssetSearch(e.target.value)}
                      className="w-full rounded-lg border border-white/10 bg-black/40 py-1.5 pl-8 pr-2.5 text-xs text-zinc-100 outline-none focus:border-[#d4a359]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    {filteredAssets.map((asset) => (
                      <div
                        key={asset.assetId}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData('application/x-varmora-asset', asset.assetId);
                        }}
                        className="flex items-center justify-between rounded-lg border border-white/10 bg-black/30 px-2.5 py-2 hover:border-[#d4a359]/40"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="truncate font-medium text-zinc-200">{asset.assetName}</div>
                          <div className="text-[10px] text-zinc-400">
                            {asset.width}m × {asset.depth}m • Drag or Add
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => addFurnitureItem(asset.assetId)}
                          className="shrink-0 rounded-md bg-white/10 px-2 py-1 text-[11px] font-medium text-zinc-200 hover:bg-[#d4a359] hover:text-black"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}

            {sidebarTab === 'tiles' && (
              <>
                {/* Surface Selector */}
                <section className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Target Surface
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedSurfaceKey('floor')}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                        selectedSurfaceKey === 'floor'
                          ? 'border-[#d4a359] bg-[#d4a359]/20 text-[#f3d19c]'
                          : 'border-white/10 bg-black/30 text-zinc-300'
                      }`}
                    >
                      Floor
                    </button>
                    {design.walls.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setSelectedSurfaceKey(w.id)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                          selectedSurfaceKey === w.id
                            ? 'border-[#d4a359] bg-[#d4a359]/20 text-[#f3d19c]'
                            : 'border-white/10 bg-black/30 text-zinc-300'
                        }`}
                      >
                        {w.label.split(' ')[0]} {w.isPartition ? '(Part.)' : ''}
                      </button>
                    ))}
                  </div>
                </section>

                {/* Tile Dimensions, Layout & Grout */}
                <section className="space-y-2.5 rounded-xl border border-white/10 bg-black/25 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    <Sliders className="h-3.5 w-3.5 text-[#d4a359]" />
                    Tile Size, Pattern & Grout
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-[10px] text-zinc-400">Size (mm)</span>
                      <select
                        value={`${activeSurfaceConfig.dimensionsMm.width}x${activeSurfaceConfig.dimensionsMm.height}`}
                        onChange={(e) => {
                          const [w, h] = e.target.value.split('x').map(Number);
                          updateActiveSurface((s) => ({
                            ...s,
                            dimensionsMm: { width: w, height: h },
                          }));
                        }}
                        className="w-full rounded border border-white/15 bg-black/60 px-2 py-1 text-zinc-100"
                      >
                        {STANDARD_TILE_DIMENSIONS_MM.map((d) => (
                          <option key={`${d.width}x${d.height}`} value={`${d.width}x${d.height}`}>
                            {d.width} × {d.height} mm
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className="text-[10px] text-zinc-400">Arrangement</span>
                      <select
                        value={activeSurfaceConfig.arrangement}
                        onChange={(e) =>
                          updateActiveSurface((s) => ({
                            ...s,
                            arrangement: e.target.value as TileArrangement,
                          }))
                        }
                        className="w-full rounded border border-white/15 bg-black/60 px-2 py-1 text-zinc-100"
                      >
                        {['straight', 'brick', 'staggered', 'diagonal', 'herringbone', 'chevron', 'bookmatch'].map(
                          (arr) => (
                            <option key={arr} value={arr}>
                              {arr}
                            </option>
                          )
                        )}
                      </select>
                    </label>
                  </div>

                  {activeSurfaceConfig.arrangement === 'bookmatch' && (
                    <label className="block space-y-1">
                      <span className="text-[10px] text-zinc-400">Bookmatch Pattern</span>
                      <select
                        value={activeSurfaceConfig.bookmatchMode ?? 'quad'}
                        onChange={(e) =>
                          updateActiveSurface((s) => ({
                            ...s,
                            bookmatchMode: e.target.value as BookmatchMode,
                          }))
                        }
                        className="w-full rounded border border-white/15 bg-black/60 px-2 py-1 text-zinc-100"
                      >
                        <option value="quad">4-Way Quad Mirror</option>
                        <option value="horizontal">Horizontal Mirror</option>
                        <option value="vertical">Vertical Mirror</option>
                      </select>
                    </label>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-[10px] text-zinc-400">Rotation</span>
                      <select
                        value={activeSurfaceConfig.rotationDeg}
                        onChange={(e) =>
                          updateActiveSurface((s) => ({
                            ...s,
                            rotationDeg: Number(e.target.value) as TileRotationDeg,
                          }))
                        }
                        className="w-full rounded border border-white/15 bg-black/60 px-2 py-1 text-zinc-100"
                      >
                        {[0, 90, 180, 270].map((deg) => (
                          <option key={deg} value={deg}>
                            {deg}°
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className="text-[10px] text-zinc-400">Finish</span>
                      <select
                        value={activeSurfaceConfig.finish}
                        onChange={(e) => {
                          const finish = e.target.value as SurfaceFinish;
                          updateActiveSurface((s) => ({
                            ...s,
                            finish,
                            material: getFinishMaterialDefaults(finish),
                          }));
                        }}
                        className="w-full rounded border border-white/15 bg-black/60 px-2 py-1 text-zinc-100"
                      >
                        {['glossy', 'high_gloss', 'matt', 'super_matt', 'polished', 'textured'].map(
                          (f) => (
                            <option key={f} value={f}>
                              {f.replace('_', ' ')}
                            </option>
                          )
                        )}
                      </select>
                    </label>
                  </div>

                  {/* Grout */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] text-zinc-400">
                      <span>Grout ({activeSurfaceConfig.grout.thicknessMm} mm)</span>
                      <label className="flex items-center gap-1">
                        <input
                          type="checkbox"
                          checked={activeSurfaceConfig.grout.visible}
                          onChange={(e) =>
                            updateActiveSurface((s) => ({
                              ...s,
                              grout: { ...s.grout, visible: e.target.checked },
                            }))
                          }
                        />
                        Visible
                      </label>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {GROUT_COLOR_PRESETS.map((g) => (
                        <button
                          key={g.name}
                          type="button"
                          title={g.name}
                          onClick={() =>
                            updateActiveSurface((s) => ({
                              ...s,
                              grout: { ...s.grout, color: g.hex },
                            }))
                          }
                          className={`h-5 w-5 rounded-full border ${
                            activeSurfaceConfig.grout.color === g.hex
                              ? 'border-[#d4a359] ring-2 ring-[#d4a359]/40'
                              : 'border-white/20'
                          }`}
                          style={{ backgroundColor: g.hex }}
                        />
                      ))}
                    </div>
                  </div>
                </section>

                {/* Tile Cutting & Box Estimate */}
                <section className="rounded-xl border border-white/10 bg-black/25 p-2.5 text-[11px]">
                  <div className="mb-1 font-semibold text-zinc-300">Tile Cutting & Coverage</div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Full Tiles / Cut Tiles</span>
                    <span className="text-zinc-200">
                      {activeSurfaceCuttingSummary.fullColumns * activeSurfaceCuttingSummary.fullRows} full /{' '}
                      {activeSurfaceCuttingSummary.cutPiecesCount} cut
                    </span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Estimated Total (+10% waste)</span>
                    <span className="font-semibold text-[#d4a359]">
                      {Math.ceil(activeSurfaceCuttingSummary.totalTilesRequired * 1.1)} pcs
                    </span>
                  </div>
                </section>

                {/* Varmora Tile Catalogue */}
                <section className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      Varmora Catalogue ({filteredTiles.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowTileUpload(true)}
                      className="rounded border border-[#d4a359]/40 bg-[#d4a359]/10 px-2 py-0.5 text-[10px] font-medium text-[#d4a359] hover:bg-[#d4a359]/20"
                    >
                      + Upload Tile
                    </button>
                  </div>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-zinc-500" />
                    <input
                      type="text"
                      placeholder="Search Varmora tile name or code…"
                      value={tileSearch}
                      onChange={(e) => setTileSearch(e.target.value)}
                      className="w-full rounded-lg border border-white/10 bg-black/40 py-1.5 pl-8 pr-2.5 text-xs text-zinc-100 outline-none focus:border-[#d4a359]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    {filteredTiles.map((tile) => {
                      const active = activeSurfaceConfig.tileId === tile.id;
                      return (
                        <button
                          key={tile.id}
                          type="button"
                          onClick={() =>
                            updateActiveSurface((s) => ({
                              ...s,
                              tileId: tile.id,
                              dimensionsMm: { ...tile.defaultDimensionsMm },
                              finish: tile.finish,
                              material: getFinishMaterialDefaults(tile.finish),
                            }))
                          }
                          className={`flex w-full items-center gap-2.5 rounded-lg border p-2 text-left transition ${
                            active
                              ? 'border-[#d4a359] bg-[#d4a359]/15'
                              : 'border-white/10 bg-black/30 hover:border-white/25'
                          }`}
                        >
                          <div
                            className="h-9 w-9 shrink-0 rounded-md border border-white/15"
                            style={{
                              background: `linear-gradient(135deg, ${tile.swatchHex}, ${tile.secondaryHex})`,
                            }}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-medium text-zinc-100">{tile.name}</div>
                            <div className="text-[10px] text-zinc-400">
                              {tile.code} • {tile.defaultDimensionsMm.width}×{tile.defaultDimensionsMm.height}mm
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </>
            )}

            {sidebarTab === 'ambiance' && (
              <>
                <section className="space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    <Sun className="h-3.5 w-3.5 text-[#d4a359]" />
                    Lighting & Ambiance
                  </div>
                  <div className="space-y-1.5">
                    {AMBIANCE_PRESETS.map((amb) => {
                      const active = design.lighting.ambianceId === amb.id;
                      return (
                        <button
                          key={amb.id}
                          type="button"
                          onClick={() =>
                            setDesign((prev) => ({
                              ...prev,
                              lighting: {
                                ...prev.lighting,
                                ambianceId: amb.id,
                                preset: amb.lightingPreset as LightingPreset,
                                intensity: amb.intensity,
                              },
                              updatedAt: new Date().toISOString(),
                            }))
                          }
                          className={`w-full rounded-lg border p-2 text-left transition ${
                            active
                              ? 'border-[#d4a359] bg-[#d4a359]/15'
                              : 'border-white/10 bg-black/30 hover:border-white/25'
                          }`}
                        >
                          <div className="font-medium text-zinc-100">{amb.name}</div>
                          <div className="text-[10px] text-zinc-400">{amb.description}</div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Render & Video Studio */}
                <section className="space-y-2 rounded-xl border border-white/10 bg-black/25 p-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      <Film className="h-3.5 w-3.5 text-[#d4a359]" />
                      Renders & Video
                    </span>
                    <select
                      value={renderQuality}
                      onChange={(e) => setRenderQuality(e.target.value as '1080p' | '4k' | '8k')}
                      className="rounded border border-white/15 bg-black/60 px-1.5 py-0.5 text-[10px] text-zinc-200"
                    >
                      <option value="1080p">1080p Preview</option>
                      <option value="4k">4K Ultra</option>
                      <option value="8k">8K Studio</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={handleCaptureStillRender}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 font-medium text-zinc-100 hover:bg-white/10"
                  >
                    <Camera className="h-3.5 w-3.5 text-[#d4a359]" />
                    Download Still Render (PNG)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const snap = glCanvasRef.current
                        ? glCanvasRef.current.toDataURL('image/jpeg', 0.9)
                        : null;
                      setPreview360Url(snap);
                      setShow360Modal(true);
                    }}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 font-medium text-zinc-100 hover:bg-white/10"
                  >
                    <Compass className="h-3.5 w-3.5 text-sky-400" />
                    Open 360° Interactive Preview
                  </button>
                  <button
                    type="button"
                    disabled={isRecordingVideo}
                    onClick={handleRecordWalkthroughVideo}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#d4a359] px-3 py-2 font-semibold text-black hover:bg-[#e2b56c] disabled:opacity-50"
                  >
                    {isRecordingVideo ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Recording 8s Walkthrough…
                      </>
                    ) : (
                      <>
                        <Film className="h-3.5 w-3.5" />
                        Record Walkthrough Video
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleQueueCloudVideo}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-[11px] text-zinc-300 hover:bg-white/10"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    Queue {renderQuality.toUpperCase()} Blender Cycles Render
                  </button>
                  {recordedVideoUrl && (
                    <a
                      href={recordedVideoUrl}
                      download={`${design.name.replace(/\s+/g, '_').toLowerCase()}_walkthrough.webm`}
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 font-medium text-emerald-200"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download Recorded Video (.webm)
                    </a>
                  )}
                  {renderJobStatus && (
                    <div className="rounded-lg border border-white/10 bg-black/40 p-2 text-[11px] text-zinc-300">
                      {renderJobStatus}
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        </aside>

        {/* Main 2D / 3D Viewport Area */}
        <main className="relative flex flex-1 overflow-hidden">
          {(workspaceMode === '2d' || workspaceMode === 'split') && (
            <div
              className={
                workspaceMode === 'split'
                  ? 'h-full w-1/2 border-r border-white/10'
                  : 'h-full w-full'
              }
            >
              <FloorPlan2DEditor
                design={design}
                activeTool={activeTool}
                onToolChange={setActiveTool}
                selectedWallId={selectedWallId}
                onSelectWall={(id) => {
                  setSelectedWallId(id);
                  if (id) setSelectedSurfaceKey(id);
                }}
                selectedFurnitureId={selectedFurnitureId}
                onSelectFurniture={setSelectedFurnitureId}
                selectedOpeningId={selectedOpeningId}
                onSelectOpening={setSelectedOpeningId}
                onUpdateDesign={setDesign}
                onDropAssetAt={addFurnitureItem}
                canUndo={undoStack.length > 0}
                canRedo={redoStack.length > 0}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onResetRoom={() => handleRoomTypeChange(design.roomType)}
              />
            </div>
          )}

          {(workspaceMode === '3d' || workspaceMode === 'split') && (
            <div className={workspaceMode === 'split' ? 'h-full w-1/2' : 'h-full w-full'}>
              <Custom3DCanvas
                design={design}
                viewMode={viewMode}
                walkthroughPlaying={walkthroughPlaying}
                walkthroughDurationSec={12}
                selectedSurfaceKey={selectedSurfaceKey}
                onSelectSurface={handleSelectSurfaceFrom3D}
                selectedFurnitureId={selectedFurnitureId}
                onSelectFurniture={(id) => setSelectedFurnitureId(id)}
                customTiles={customTiles}
                onCanvasReady={(canvas) => {
                  glCanvasRef.current = canvas;
                }}
              />
            </div>
          )}
        </main>

        {/* Right CAD Properties Inspector */}
        <aside className="hidden w-72 shrink-0 flex-col border-l border-white/10 bg-[#14151b] lg:flex">
          <div className="border-b border-white/10 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Properties Inspector
          </div>
          <div className="flex-1 space-y-4 overflow-y-auto p-3.5 text-xs">
            {(() => {
              const selFurniture = design.furniture.find(
                (f) => f.instanceId === selectedFurnitureId
              );
              const selOpening = design.openings.find((o) => o.id === selectedOpeningId);
              const selWall = design.walls.find((w) => w.id === selectedWallId);

              if (selFurniture) {
                const meta = getAssetById(selFurniture.assetId);
                return (
                  <div className="space-y-3">
                    <div>
                      <div className="text-[10px] uppercase text-[#d4a359]">Selected Fixture</div>
                      <div className="text-sm font-semibold text-zinc-100">{selFurniture.label}</div>
                    </div>
                    <label className="block space-y-1">
                      <span className="text-[10px] text-zinc-400">Replace Fixture Model</span>
                      <select
                        value={selFurniture.assetId}
                        onChange={(e) => {
                          const nextMeta = getAssetById(e.target.value);
                          if (!nextMeta) return;
                          setDesign((prev) => ({
                            ...prev,
                            furniture: prev.furniture.map((f) =>
                              f.instanceId === selFurniture.instanceId
                                ? {
                                    ...f,
                                    assetId: nextMeta.assetId,
                                    label: nextMeta.assetName,
                                    variants: { ...nextMeta.defaultVariantIds },
                                  }
                                : f
                            ),
                          }));
                        }}
                        className="w-full rounded border border-white/15 bg-black/60 px-2 py-1 text-zinc-100"
                      >
                        {ASSET_LIBRARY.map((a) => (
                          <option key={a.assetId} value={a.assetId}>
                            {a.assetName}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="text-[10px] text-zinc-400">X Position (m)</span>
                        <input
                          type="number"
                          step="0.05"
                          value={selFurniture.x}
                          onChange={(e) => {
                            const x = Number(e.target.value) || 0;
                            setDesign((prev) => ({
                              ...prev,
                              furniture: prev.furniture.map((f) =>
                                f.instanceId === selFurniture.instanceId ? { ...f, x } : f
                              ),
                            }));
                          }}
                          className="w-full rounded border border-white/15 bg-black/50 px-2 py-1 text-zinc-100"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[10px] text-zinc-400">Z Position (m)</span>
                        <input
                          type="number"
                          step="0.05"
                          value={selFurniture.z}
                          onChange={(e) => {
                            const z = Number(e.target.value) || 0;
                            setDesign((prev) => ({
                              ...prev,
                              furniture: prev.furniture.map((f) =>
                                f.instanceId === selFurniture.instanceId ? { ...f, z } : f
                              ),
                            }));
                          }}
                          className="w-full rounded border border-white/15 bg-black/50 px-2 py-1 text-zinc-100"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[10px] text-zinc-400">Rotation (°)</span>
                        <input
                          type="number"
                          step="15"
                          value={selFurniture.rotationYDeg}
                          onChange={(e) => {
                            const rot = Number(e.target.value) || 0;
                            setDesign((prev) => ({
                              ...prev,
                              furniture: prev.furniture.map((f) =>
                                f.instanceId === selFurniture.instanceId
                                  ? { ...f, rotationYDeg: rot }
                                  : f
                              ),
                            }));
                          }}
                          className="w-full rounded border border-white/15 bg-black/50 px-2 py-1 text-zinc-100"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[10px] text-zinc-400">Scale</span>
                        <input
                          type="number"
                          step="0.05"
                          min="0.6"
                          max="1.5"
                          value={selFurniture.scale}
                          onChange={(e) => {
                            const scale = Math.max(0.5, Math.min(1.6, Number(e.target.value) || 1));
                            setDesign((prev) => ({
                              ...prev,
                              furniture: prev.furniture.map((f) =>
                                f.instanceId === selFurniture.instanceId ? { ...f, scale } : f
                              ),
                            }));
                          }}
                          className="w-full rounded border border-white/15 bg-black/50 px-2 py-1 text-zinc-100"
                        />
                      </label>
                    </div>

                    {meta?.materialVariants.metal && meta.materialVariants.metal.length > 0 && (
                      <label className="block space-y-1">
                        <span className="text-[10px] text-zinc-400">Metal Finish</span>
                        <select
                          value={selFurniture.variants.metal ?? ''}
                          onChange={(e) => {
                            const metal = e.target.value;
                            setDesign((prev) => ({
                              ...prev,
                              furniture: prev.furniture.map((f) =>
                                f.instanceId === selFurniture.instanceId
                                  ? { ...f, variants: { ...f.variants, metal } }
                                  : f
                              ),
                            }));
                          }}
                          className="w-full rounded border border-white/15 bg-black/60 px-2 py-1 text-zinc-100"
                        >
                          {meta.materialVariants.metal.map((vid) => (
                            <option key={vid} value={vid}>
                              {MATERIAL_VARIANTS[vid]?.label ?? vid}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}

                    {meta?.materialVariants.wood && meta.materialVariants.wood.length > 0 && (
                      <label className="block space-y-1">
                        <span className="text-[10px] text-zinc-400">Wood / Cabinet Finish</span>
                        <select
                          value={selFurniture.variants.wood ?? ''}
                          onChange={(e) => {
                            const wood = e.target.value;
                            setDesign((prev) => ({
                              ...prev,
                              furniture: prev.furniture.map((f) =>
                                f.instanceId === selFurniture.instanceId
                                  ? { ...f, variants: { ...f.variants, wood } }
                                  : f
                              ),
                            }));
                          }}
                          className="w-full rounded border border-white/15 bg-black/60 px-2 py-1 text-zinc-100"
                        >
                          {meta.materialVariants.wood.map((vid) => (
                            <option key={vid} value={vid}>
                              {MATERIAL_VARIANTS[vid]?.label ?? vid}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                  </div>
                );
              }

              if (selOpening) {
                return (
                  <div className="space-y-3">
                    <div>
                      <div className="text-[10px] uppercase text-[#d4a359]">Selected Opening</div>
                      <div className="text-sm font-semibold capitalize text-zinc-100">
                        {selOpening.type.replace(/_/g, ' ')}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="text-[10px] text-zinc-400">Width (m)</span>
                        <input
                          type="number"
                          step="0.05"
                          min="0.5"
                          max="3.5"
                          value={selOpening.widthM}
                          onChange={(e) => {
                            const widthM = Math.max(0.4, Number(e.target.value) || 0.9);
                            setDesign((prev) => ({
                              ...prev,
                              openings: prev.openings.map((o) =>
                                o.id === selOpening.id ? { ...o, widthM } : o
                              ),
                            }));
                          }}
                          className="w-full rounded border border-white/15 bg-black/50 px-2 py-1 text-zinc-100"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[10px] text-zinc-400">Height (m)</span>
                        <input
                          type="number"
                          step="0.05"
                          min="0.5"
                          max={design.heightM}
                          value={selOpening.heightM}
                          onChange={(e) => {
                            const heightM = Math.max(0.4, Number(e.target.value) || 2.1);
                            setDesign((prev) => ({
                              ...prev,
                              openings: prev.openings.map((o) =>
                                o.id === selOpening.id ? { ...o, heightM } : o
                              ),
                            }));
                          }}
                          className="w-full rounded border border-white/15 bg-black/50 px-2 py-1 text-zinc-100"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[10px] text-zinc-400">Sill Height (m)</span>
                        <input
                          type="number"
                          step="0.05"
                          min="0"
                          max="2"
                          value={selOpening.sillHeightM}
                          onChange={(e) => {
                            const sillHeightM = Math.max(0, Number(e.target.value) || 0);
                            setDesign((prev) => ({
                              ...prev,
                              openings: prev.openings.map((o) =>
                                o.id === selOpening.id ? { ...o, sillHeightM } : o
                              ),
                            }));
                          }}
                          className="w-full rounded border border-white/15 bg-black/50 px-2 py-1 text-zinc-100"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[10px] text-zinc-400">From Corner (m)</span>
                        <input
                          type="number"
                          step="0.05"
                          min="0.2"
                          value={selOpening.offsetAlongWallM}
                          onChange={(e) => {
                            const offsetAlongWallM = Math.max(0.2, Number(e.target.value) || 0.5);
                            setDesign((prev) => ({
                              ...prev,
                              openings: prev.openings.map((o) =>
                                o.id === selOpening.id ? { ...o, offsetAlongWallM } : o
                              ),
                            }));
                          }}
                          className="w-full rounded border border-white/15 bg-black/50 px-2 py-1 text-zinc-100"
                        />
                      </label>
                    </div>
                  </div>
                );
              }

              if (selWall) {
                const geom = computeWallGeometry(selWall);
                return (
                  <div className="space-y-3">
                    <div>
                      <div className="text-[10px] uppercase text-[#d4a359]">Selected Wall</div>
                      <div className="text-sm font-semibold text-zinc-100">{selWall.label}</div>
                    </div>
                    <div className="space-y-1.5 rounded-lg border border-white/10 bg-black/30 p-2.5 text-[11px] text-zinc-300">
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Length</span>
                        <span>{formatLength(geom.lengthM, design.unit ?? 'm')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Height</span>
                        <span>{formatLength(selWall.heightM, design.unit ?? 'm')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Thickness</span>
                        <span>{(selWall.thicknessM * 100).toFixed(0)} cm</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSurfaceKey(selWall.id);
                        setSidebarTab('tiles');
                      }}
                      className="w-full rounded-lg bg-[#d4a359] py-2 text-xs font-semibold text-black hover:bg-[#e2b56c]"
                    >
                      Customize Wall Varmora Tile
                    </button>
                  </div>
                );
              }

              return (
                <div className="space-y-3 text-zinc-400">
                  <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                    <div className="font-semibold text-zinc-200">Room Summary</div>
                    <div className="mt-2 space-y-1 text-[11px]">
                      <div className="flex justify-between">
                        <span>Shape</span>
                        <span className="capitalize text-zinc-200">
                          {(design.roomShape ?? 'rectangle').replace('_', ' ')}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Dimensions</span>
                        <span className="text-zinc-200">
                          {formatLength(design.widthM, design.unit ?? 'm')} ×{' '}
                          {formatLength(design.depthM, design.unit ?? 'm')}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Walls / Partitions</span>
                        <span className="text-zinc-200">{design.walls.length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Openings</span>
                        <span className="text-zinc-200">{design.openings.length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Placed Fixtures</span>
                        <span className="text-zinc-200">{design.furniture.length}</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    Click any wall, door, window, or fixture in 2D or 3D to inspect and edit its
                    exact dimensions, position, and finish.
                  </p>
                </div>
              );
            })()}
          </div>
        </aside>
      </div>

      {/* Saved Custom Designs Modal/Drawer */}
      {showSavedDrawer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#15161c] p-5 text-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold text-zinc-100">Saved Custom Designs</h2>
              <button
                type="button"
                onClick={() => setShowSavedDrawer(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {savedDesigns.length === 0 ? (
              <p className="py-8 text-center text-xs text-zinc-400">
                No saved custom designs yet. Click Save in the top bar to store your room.
              </p>
            ) : (
              <div className="max-h-80 space-y-2 overflow-y-auto">
                {savedDesigns.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-black/30 p-3"
                  >
                    <div>
                      <div className="font-medium text-zinc-100">{item.name}</div>
                      <div className="text-[11px] text-zinc-400 capitalize">
                        {item.roomType} • {item.widthM.toFixed(1)}m × {item.depthM.toFixed(1)}m •{' '}
                        {item.furniture.length} items
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDesign(item);
                          setShowSavedDrawer(false);
                        }}
                        className="rounded-lg bg-[#d4a359] px-3 py-1 text-xs font-semibold text-black hover:bg-[#e2b56c]"
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() => setSavedDesigns(deleteSavedCustomDesign(item.id))}
                        className="rounded-lg border border-red-500/30 p-1.5 text-red-300 hover:bg-red-500/15"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Share Modal */}
      {shareOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#15161c] p-5 text-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-zinc-100">Share Custom Design</h2>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {shareLoading ? (
              <div className="flex items-center justify-center py-8 text-xs text-zinc-400">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#d4a359]" />
                Generating public presentation link…
              </div>
            ) : shareUrl ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/40 p-2 text-xs">
                  <input
                    readOnly
                    value={shareUrl}
                    className="flex-1 bg-transparent text-zinc-200 outline-none"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(shareUrl);
                      setShareCopied(true);
                      setTimeout(() => setShareCopied(false), 1800);
                    }}
                    className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-1 text-zinc-200 hover:bg-white/20"
                  >
                    {shareCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {shareCopied ? 'Copied' : 'Copy'}
                  </button>
                </div>

                {qrMatrix.length > 0 && (
                  <div className="flex justify-center rounded-xl bg-white p-3">
                    <svg
                      width={132}
                      height={132}
                      viewBox={`0 0 ${qrMatrix.length} ${qrMatrix.length}`}
                    >
                      {qrMatrix.map((row, y) =>
                        row.map((cell, x) =>
                          cell ? (
                            <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#111" />
                          ) : null
                        )
                      )}
                    </svg>
                  </div>
                )}

                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Check out my custom Varmora 3D Room Design (${design.name}): ${shareUrl}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] py-2.5 text-xs font-semibold text-black hover:bg-[#22c35e]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Share via WhatsApp
                </a>
              </div>
            ) : (
              <p className="py-4 text-xs text-red-300">Could not generate share link.</p>
            )}
          </div>
        </div>
      )}
      <TileUploadModal
        isOpen={showTileUpload}
        onClose={() => setShowTileUpload(false)}
        onTileCreated={(tile) => {
          setCustomTiles((prev) => [tile, ...prev]);
          updateActiveSurface((s) => ({
            ...s,
            tileId: tile.id,
            dimensionsMm: { ...tile.defaultDimensionsMm },
            finish: tile.finish,
            material: getFinishMaterialDefaults(tile.finish),
          }));
        }}
      />

      {show360Modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="flex h-[75vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#121318]">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-sm font-semibold">
              <span>360° Interactive Room Preview — {design.name}</span>
              <button
                type="button"
                onClick={() => setShow360Modal(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1">
              <Immersive360Viewer panoramaUrl={preview360Url} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
