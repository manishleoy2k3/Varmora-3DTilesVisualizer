'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  AlertCircle,
  Box,
  Camera,
  Check,
  Eye,
  Grid3X3,
  Layers,
  Loader2,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Sliders,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  BATHROOM_SURFACES,
  createDefaultBathroomScene,
  getFinishMaterialDefaults,
  GROUT_COLOR_PRESETS,
  STANDARD_TILE_DIMENSIONS_MM,
  VARMORA_TILES,
} from '@/data/tiles';
import {
  buildBathroomHotspots,
  getRoomCameraPosition,
} from '@/lib/three/panoramaGenerator';
import {
  deserializeSceneConfig,
  isTileCompatibleWithSurface,
  serializeSceneConfig,
} from '@/lib/three/uvAndMaterial';
import {
  CameraPreset,
  LightingPreset,
  PanoramaMetadata,
  SceneConfig,
  SurfaceFinish,
  SurfaceId,
  TileArrangement,
  TileProduct,
  TileRotationDeg,
  ViewMode,
} from '@/types/scene';

const BathroomCanvas = dynamic(
  () => import('@/components/three/BathroomCanvas').then((m) => m.BathroomCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#16171a] text-sm text-zinc-400">
        Initializing 3D Architectural Engine…
      </div>
    ),
  }
);

const Immersive360Viewer = dynamic(
  () => import('@/components/three/Immersive360Viewer').then((m) => m.Immersive360Viewer),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#121316] text-sm text-zinc-400">
        Initializing 360° Panorama Viewer…
      </div>
    ),
  }
);

const RoomPanoramaCapture = dynamic(
  () => import('@/components/three/RoomPanoramaCapture').then((m) => m.RoomPanoramaCapture),
  { ssr: false }
);

const STORAGE_KEY = 'varmora-phase0-bathroom-scene-v1';
const PANORAMA_META_KEY = 'varmora-phase0-panorama-meta-v1';

const PANORAMA_RESOLUTIONS = [
  { label: 'Preview (2048×1024)', width: 2048, height: 1024 },
  { label: 'Standard (4096×2048)', width: 4096, height: 2048 },
];

const FINISH_OPTIONS: { value: SurfaceFinish; label: string }[] = [
  { value: 'high_gloss', label: 'High Gloss' },
  { value: 'glossy', label: 'Glossy' },
  { value: 'polished', label: 'Polished' },
  { value: 'matt', label: 'Matt' },
  { value: 'super_matt', label: 'Super Matt' },
  { value: 'rock_matt', label: 'Rock Matt' },
  { value: 'textured', label: 'Textured' },
];

const ARRANGEMENT_OPTIONS: { value: TileArrangement; label: string }[] = [
  { value: 'straight', label: 'Straight' },
  { value: 'brick', label: 'Brick' },
  { value: 'staggered', label: 'Staggered' },
  { value: 'diagonal', label: 'Diagonal' },
  { value: 'herringbone', label: 'Herringbone' },
  { value: 'bookmatch', label: 'Bookmatch' },
];

const CAMERA_OPTIONS: { value: CameraPreset; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'front', label: 'Front' },
  { value: 'top', label: 'Top' },
  { value: 'closeup_floor', label: 'Floor' },
  { value: 'closeup_wall', label: 'Wall' },
];

const LIGHTING_OPTIONS: { value: LightingPreset; label: string }[] = [
  { value: 'daylight', label: 'Daylight' },
  { value: 'warm', label: 'Warm' },
  { value: 'cool', label: 'Cool' },
  { value: 'evening', label: 'Evening' },
];

export function VisualizerStudio() {
  const [scene, setScene] = useState<SceneConfig>(() => createDefaultBathroomScene());
  const [viewMode, setViewMode] = useState<ViewMode>('360');
  const [selectedSurface, setSelectedSurface] = useState<SurfaceId>('floor');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [cameraTrigger, setCameraTrigger] = useState(0);
  const [activeTab, setActiveTab] = useState<'tiles' | 'layout' | 'material'>('tiles');
  const [searchQuery, setSearchQuery] = useState('');
  const [collectionFilter, setCollectionFilter] = useState<string>('all');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Panorama generation & version synchronization state
  const [sceneVersion, setSceneVersion] = useState<number>(1);
  const [panoramaUrl, setPanoramaUrl] = useState<string | null>(null);
  const [panoramaMeta, setPanoramaMeta] = useState<PanoramaMetadata | null>(null);
  const [panoResIndex, setPanoResIndex] = useState<number>(1); // Default 4096x2048
  const [isGeneratingPano, setIsGeneratingPano] = useState<boolean>(false);
  const [panoProgress, setPanoProgress] = useState<number>(0);
  const [captureTargetVersion, setCaptureTargetVersion] = useState<number>(1);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasInitializedRef = useRef(false);

  const selectedPanoRes = PANORAMA_RESOLUTIONS[panoResIndex] ?? PANORAMA_RESOLUTIONS[1];
  const cameraPosition = useMemo(
    () => getRoomCameraPosition(scene.roomTemplateId),
    [scene.roomTemplateId]
  );
  const hotspots = useMemo(
    () => buildBathroomHotspots(scene, cameraPosition),
    [scene, cameraPosition]
  );

  const startPanoramaGeneration = useCallback(
    (targetVersion: number) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        setCaptureTargetVersion(targetVersion);
        setPanoProgress(10);
        setIsGeneratingPano(true);
      }, 150);
    },
    []
  );

  // Restore saved scene from localStorage on mount & generate initial 360° panorama
  useEffect(() => {
    let restoredVersion = 1;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = deserializeSceneConfig(saved);
        if (parsed) {
          setScene(parsed);
        }
      }
      const savedMeta = localStorage.getItem(PANORAMA_META_KEY);
      if (savedMeta) {
        const parsedMeta = JSON.parse(savedMeta) as { version?: number };
        if (typeof parsedMeta?.version === 'number') {
          restoredVersion = parsedMeta.version;
          setSceneVersion(restoredVersion);
        }
      }
    } catch {
      // ignore storage errors
    }
    hasInitializedRef.current = true;
    startPanoramaGeneration(restoredVersion);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [startPanoramaGeneration]);

  const isPanoramaOutdated =
    panoramaMeta !== null && panoramaMeta.version !== sceneVersion;

  const currentSurfaceDef = useMemo(
    () => BATHROOM_SURFACES.find((s) => s.id === selectedSurface) ?? BATHROOM_SURFACES[0],
    [selectedSurface]
  );

  const currentSurfaceConfig = scene.surfaces[selectedSurface];

  const currentTile = useMemo(
    () => VARMORA_TILES.find((t) => t.id === currentSurfaceConfig.tileId) ?? VARMORA_TILES[0],
    [currentSurfaceConfig.tileId]
  );

  const collections = useMemo(() => {
    const set = new Set(VARMORA_TILES.map((t) => t.collection));
    return ['all', ...Array.from(set)];
  }, []);

  const filteredTiles = useMemo(() => {
    return VARMORA_TILES.filter((tile) => {
      const matchesQuery =
        searchQuery.trim() === '' ||
        tile.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tile.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tile.collection.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCollection =
        collectionFilter === 'all' || tile.collection === collectionFilter;
      return matchesQuery && matchesCollection;
    });
  }, [searchQuery, collectionFilter]);

  const updateSurface = (
    surfaceId: SurfaceId,
    updater: (prev: SceneConfig['surfaces'][SurfaceId]) => SceneConfig['surfaces'][SurfaceId]
  ) => {
    setScene((prev) => ({
      ...prev,
      surfaces: {
        ...prev.surfaces,
        [surfaceId]: updater(prev.surfaces[surfaceId]),
      },
      updatedAt: new Date().toISOString(),
    }));
    setSceneVersion((v) => v + 1);
  };

  const handleApplyTile = (tile: TileProduct) => {
    updateSurface(selectedSurface, (prev) => ({
      ...prev,
      tileId: tile.id,
      dimensionsMm: { ...tile.defaultDimensionsMm },
      finish: tile.finish,
      material: getFinishMaterialDefaults(tile.finish),
    }));
  };

  const handleSaveLocal = () => {
    try {
      localStorage.setItem(STORAGE_KEY, serializeSceneConfig(scene));
      localStorage.setItem(
        PANORAMA_META_KEY,
        JSON.stringify({ version: sceneVersion })
      );
      setSaveNotice('Design saved');
      setTimeout(() => setSaveNotice(null), 2200);
    } catch {
      setSaveNotice('Unable to save');
    }
  };

  const handleReset = () => {
    const fresh = createDefaultBathroomScene();
    const nextVersion = sceneVersion + 1;
    setScene(fresh);
    setSceneVersion(nextVersion);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(PANORAMA_META_KEY);
    } catch {
      // ignore
    }
    setCameraPreset('overview');
    setCameraTrigger((c) => c + 1);
    startPanoramaGeneration(nextVersion);
    setSaveNotice('Reset to default');
    setTimeout(() => setSaveNotice(null), 2000);
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#111214] text-zinc-100 select-none">
      {/* ==================== TOP STUDIO HEADER ==================== */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-800/80 bg-[#151619] px-4 lg:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-amber-500/15 border border-amber-400/30 text-amber-300 font-semibold text-sm tracking-wider">
            V
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-semibold tracking-wide text-zinc-100 uppercase">
                Varmora 3D Experience
              </h1>
              <span className="hidden sm:inline-block rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-amber-300/90 border border-zinc-700">
                PHASE 0 · 3D ENGINE
              </span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Nandi Granite / Exclusive Varmora Tiles & Granite · Patna
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Dual View Mode Switch: 360° View (Default) | 3D Editor */}
          <div
            role="group"
            aria-label="View mode"
            className="flex items-center rounded-lg border border-zinc-800 bg-zinc-900/90 p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode('360')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                viewMode === '360'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              360° View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('editor')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                viewMode === 'editor'
                  ? 'bg-amber-500 text-zinc-950 shadow-sm'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              3D Editor
            </button>
          </div>

          {/* Panorama Resolution Selector */}
          <select
            aria-label="Panorama resolution"
            value={panoResIndex}
            onChange={(e) => setPanoResIndex(Number(e.target.value))}
            className="hidden lg:block rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-[11px] text-zinc-300 outline-none focus:border-blue-500"
          >
            {PANORAMA_RESOLUTIONS.map((res, idx) => (
              <option key={res.label} value={idx}>
                {res.label}
              </option>
            ))}
          </select>

          {/* Refresh 360° Preview */}
          <button
            type="button"
            disabled={isGeneratingPano}
            onClick={() => startPanoramaGeneration(sceneVersion)}
            className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition cursor-pointer disabled:opacity-60 ${
              isPanoramaOutdated
                ? 'bg-blue-600 text-white hover:bg-blue-500 shadow-lg shadow-blue-900/30'
                : 'border border-zinc-700 bg-zinc-800/80 text-zinc-200 hover:bg-zinc-700'
            }`}
          >
            {isGeneratingPano ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">
              {isGeneratingPano ? `Rendering ${panoProgress}%` : 'Refresh 360° Preview'}
            </span>
          </button>

          {saveNotice && (
            <span className="flex items-center gap-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-xs text-emerald-300">
              <Check className="h-3.5 w-3.5" />
              {saveNotice}
            </span>
          )}

          <button
            type="button"
            onClick={handleSaveLocal}
            className="flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-1.5 text-xs font-medium text-zinc-950 transition hover:bg-amber-400 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Save Design</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            title="Reset scene to default"
            className="flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-800/80 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Reset</span>
          </button>
        </div>
      </header>

      {/* ==================== MAIN WORKSPACE ==================== */}
      <div className="relative flex flex-1 overflow-hidden">
        {/* VIEWPORT */}
        <main className="relative flex-1 overflow-hidden p-2 sm:p-3 bg-[#111214]">
          {viewMode === '360' ? (
            <div className="relative h-full w-full">
              <Immersive360Viewer
                panoramaUrl={panoramaUrl}
                hotspots={hotspots}
                onHotspotSelect={(h) => {
                  if (h.surfaceId) setSelectedSurface(h.surfaceId);
                }}
                statusBadge={
                  <div className="flex flex-col items-end gap-1.5">
                    {isPanoramaOutdated && (
                      <button
                        type="button"
                        onClick={() => startPanoramaGeneration(sceneVersion)}
                        className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/20 px-2.5 py-1 text-[11px] font-medium text-amber-200 backdrop-blur-md shadow-lg hover:bg-amber-500/30 cursor-pointer"
                      >
                        <AlertCircle className="h-3.5 w-3.5" />
                        Design updated · Refresh 360° Preview
                      </button>
                    )}
                    {panoramaMeta && (
                      <div className="rounded-lg border border-zinc-800/90 bg-zinc-950/75 px-2.5 py-1 text-[10px] text-zinc-300 backdrop-blur-md">
                        Scene v{panoramaMeta.version} ·{' '}
                        {panoramaMeta.resolution.width}×{panoramaMeta.resolution.height} ·{' '}
                        {new Date(panoramaMeta.generatedAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </div>
                    )}
                  </div>
                }
              />

              {isGeneratingPano && (
                <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center gap-2.5 rounded-xl bg-zinc-950/65 backdrop-blur-sm">
                  <Loader2 className="h-7 w-7 animate-spin text-blue-400" />
                  <div className="text-xs font-medium text-zinc-100">
                    Generating 360° Room Panorama ({selectedPanoRes.width}×
                    {selectedPanoRes.height})… {panoProgress}%
                  </div>
                  <div className="h-1.5 w-48 overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className="h-full bg-blue-500 transition-all duration-200"
                      style={{ width: `${panoProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="relative h-full w-full overflow-hidden rounded-xl border border-zinc-800">
              <BathroomCanvas
                scene={scene}
                selectedSurface={selectedSurface}
                onSelectSurface={setSelectedSurface}
                cameraPreset={cameraPreset}
                cameraTrigger={cameraTrigger}
              />

              {isPanoramaOutdated && (
                <div className="pointer-events-auto absolute top-4 right-4 z-10 flex items-center gap-2 rounded-lg border border-blue-500/40 bg-zinc-950/88 px-3 py-1.5 text-xs text-blue-200 backdrop-blur-md shadow-xl">
                  <span>360° preview outdated</span>
                  <button
                    type="button"
                    disabled={isGeneratingPano}
                    onClick={() => startPanoramaGeneration(sceneVersion)}
                    className="rounded bg-blue-600 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-blue-500 cursor-pointer"
                  >
                    {isGeneratingPano ? `${panoProgress}%` : 'Refresh 360°'}
                  </button>
                </div>
              )}

              {/* FLOATING SURFACE SELECTOR (TOP LEFT) */}
              <aside
                aria-label="Room Surfaces"
                className="pointer-events-auto absolute top-4 left-4 z-10 w-56 rounded-xl border border-zinc-800/90 bg-[#151619]/88 p-2.5 backdrop-blur-md shadow-2xl"
              >
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    <Layers className="h-3.5 w-3.5 text-amber-400" />
                    Surfaces
                  </span>
                  <span className="text-[10px] text-zinc-500">Click 3D or list</span>
                </div>
                <div className="space-y-1">
                  {BATHROOM_SURFACES.map((surface) => {
                    const cfg = scene.surfaces[surface.id];
                    const tile = VARMORA_TILES.find((t) => t.id === cfg.tileId);
                    const isActive = selectedSurface === surface.id;
                    return (
                      <button
                        key={surface.id}
                        type="button"
                        onClick={() => setSelectedSurface(surface.id)}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition cursor-pointer ${
                          isActive
                            ? 'bg-amber-500/15 text-amber-200 border border-amber-500/40'
                            : 'text-zinc-300 hover:bg-zinc-800/70 border border-transparent'
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <div className="font-medium truncate">{surface.label}</div>
                          <div className="text-[10px] text-zinc-400 truncate">
                            {tile?.name ?? cfg.tileId}
                          </div>
                        </div>
                        <span
                          className="h-4 w-4 shrink-0 rounded border border-zinc-600"
                          style={{ backgroundColor: tile?.swatchHex ?? '#ccc' }}
                        />
                      </button>
                    );
                  })}
                </div>
              </aside>

              {/* FLOATING CAMERA & LIGHTING DOCK (BOTTOM CENTER) */}
              <div className="pointer-events-auto absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-xl border border-zinc-800/90 bg-[#151619]/90 px-3 py-2 backdrop-blur-md shadow-2xl max-w-[95%]">
                <div className="flex items-center gap-1 pr-2 border-r border-zinc-800">
                  <Camera className="h-3.5 w-3.5 text-zinc-400 mr-1" />
                  {CAMERA_OPTIONS.map((cam) => (
                    <button
                      key={cam.value}
                      type="button"
                      onClick={() => {
                        setCameraPreset(cam.value);
                        setCameraTrigger((c) => c + 1);
                      }}
                      className={`rounded-md px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
                        cameraPreset === cam.value
                          ? 'bg-zinc-100 text-zinc-950'
                          : 'text-zinc-300 hover:bg-zinc-800'
                      }`}
                    >
                      {cam.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  {LIGHTING_OPTIONS.map((light) => (
                    <button
                      key={light.value}
                      type="button"
                      onClick={() => {
                        setScene((prev) => ({
                          ...prev,
                          lighting: { ...prev.lighting, preset: light.value },
                        }));
                        setSceneVersion((v) => v + 1);
                      }}
                      className={`rounded-md px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
                        scene.lighting.preset === light.value
                          ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40'
                          : 'text-zinc-300 hover:bg-zinc-800 border border-transparent'
                      }`}
                    >
                      {light.label}
                    </button>
                  ))}
                  <input
                    type="range"
                    aria-label="Lighting intensity"
                    min={0.4}
                    max={1.6}
                    step={0.05}
                    value={scene.lighting.intensity}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setScene((prev) => ({
                        ...prev,
                        lighting: { ...prev.lighting, intensity: val },
                      }));
                      setSceneVersion((v) => v + 1);
                    }}
                    className="ml-1 w-16 accent-amber-400 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Offscreen 3D Room -> Equirectangular 360° Panorama Generator */}
          {isGeneratingPano && (
            <RoomPanoramaCapture
              scene={scene}
              width={selectedPanoRes.width}
              height={selectedPanoRes.height}
              cameraPosition={cameraPosition}
              onProgress={setPanoProgress}
              onComplete={(dataUrl) => {
                setPanoramaUrl(dataUrl);
                setPanoramaMeta({
                  version: captureTargetVersion,
                  generatedAt: new Date().toISOString(),
                  resolution: {
                    width: selectedPanoRes.width,
                    height: selectedPanoRes.height,
                  },
                  isOutdated: captureTargetVersion !== sceneVersion,
                  cameraPosition,
                });
                setIsGeneratingPano(false);
                setPanoProgress(0);
              }}
              onError={() => {
                setIsGeneratingPano(false);
                setPanoProgress(0);
              }}
            />
          )}
        </main>

        {/* ==================== RIGHT PRODUCT & MATERIAL INSPECTOR (3D EDITOR MODE) ==================== */}
        {viewMode === 'editor' && (
          <aside className="flex w-[340px] lg:w-[390px] shrink-0 flex-col border-l border-zinc-800/80 bg-[#151619]">
          {/* Active Surface Summary */}
          <div className="border-b border-zinc-800/80 p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-400">
                  Selected Surface
                </div>
                <div className="text-sm font-semibold text-zinc-100">
                  {currentSurfaceDef.label}
                </div>
              </div>
              <div className="text-right text-[11px] text-zinc-400">
                <div>
                  {currentSurfaceDef.widthM.toFixed(1)}m × {currentSurfaceDef.heightM.toFixed(1)}m
                </div>
                <div>
                  {currentSurfaceConfig.dimensionsMm.width} ×{' '}
                  {currentSurfaceConfig.dimensionsMm.height} mm
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2.5 rounded-lg border border-zinc-800 bg-zinc-900/80 p-2.5">
              <div
                className="h-9 w-9 shrink-0 rounded-md border border-zinc-700"
                style={{ backgroundColor: currentTile.swatchHex }}
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium text-zinc-100 truncate">
                  {currentTile.name}
                </div>
                <div className="text-[11px] text-zinc-400 truncate">
                  {currentTile.code} · {currentTile.collection}
                </div>
              </div>
            </div>
          </div>

          {/* Inspector Tabs */}
          <div className="grid grid-cols-3 border-b border-zinc-800/80 text-xs font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('tiles')}
              className={`flex items-center justify-center gap-1.5 py-2.5 border-b-2 transition cursor-pointer ${
                activeTab === 'tiles'
                  ? 'border-amber-400 text-amber-300 bg-zinc-900/40'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              Tiles
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('layout')}
              className={`flex items-center justify-center gap-1.5 py-2.5 border-b-2 transition cursor-pointer ${
                activeTab === 'layout'
                  ? 'border-amber-400 text-amber-300 bg-zinc-900/40'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Sliders className="h-3.5 w-3.5" />
              Layout & Grout
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('material')}
              className={`flex items-center justify-center gap-1.5 py-2.5 border-b-2 transition cursor-pointer ${
                activeTab === 'material'
                  ? 'border-amber-400 text-amber-300 bg-zinc-900/40'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Finish & PBR
            </button>
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            {activeTab === 'tiles' && (
              <>
                <div className="space-y-2.5">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-500" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search Varmora tile or code…"
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-2 pl-8 pr-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400/60 focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {collections.map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => setCollectionFilter(col)}
                        className={`rounded-md px-2 py-1 text-[10px] font-medium capitalize transition cursor-pointer ${
                          collectionFilter === col
                            ? 'bg-zinc-200 text-zinc-950'
                            : 'bg-zinc-800/80 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {col}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  {filteredTiles.map((tile) => {
                    const isApplied = currentSurfaceConfig.tileId === tile.id;
                    const compatible = isTileCompatibleWithSurface(tile, currentSurfaceDef);
                    return (
                      <button
                        key={tile.id}
                        type="button"
                        onClick={() => handleApplyTile(tile)}
                        className={`group flex items-start gap-3 rounded-xl border p-2.5 text-left transition cursor-pointer ${
                          isApplied
                            ? 'border-amber-500/60 bg-amber-500/10'
                            : 'border-zinc-800 bg-zinc-900/60 hover:border-zinc-700 hover:bg-zinc-900'
                        }`}
                      >
                        <div
                          className="h-14 w-14 shrink-0 rounded-lg border border-zinc-700 shadow-inner"
                          style={{
                            background: `linear-gradient(135deg, ${tile.swatchHex} 0%, ${tile.secondaryHex} 65%, ${tile.veinHex} 100%)`,
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-zinc-100 truncate">
                              {tile.name}
                            </span>
                            {isApplied && (
                              <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                                Active
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[11px] text-zinc-400">
                            {tile.code} · {tile.collection}
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                            <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-300">
                              {tile.defaultDimensionsMm.width}×{tile.defaultDimensionsMm.height}mm
                            </span>
                            <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-300 capitalize">
                              {tile.finish.replace('_', ' ')}
                            </span>
                            {!compatible && (
                              <span className="rounded bg-amber-950/60 px-1.5 py-0.5 text-amber-400">
                                {tile.application} spec
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {activeTab === 'layout' && (
              <div className="space-y-5">
                {/* Dimensions */}
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                    Tile Dimensions (mm)
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {STANDARD_TILE_DIMENSIONS_MM.map((dim) => {
                      const active =
                        currentSurfaceConfig.dimensionsMm.width === dim.width &&
                        currentSurfaceConfig.dimensionsMm.height === dim.height;
                      return (
                        <button
                          key={`${dim.width}x${dim.height}`}
                          type="button"
                          onClick={() =>
                            updateSurface(selectedSurface, (prev) => ({
                              ...prev,
                              dimensionsMm: { ...dim },
                            }))
                          }
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                            active
                              ? 'border-amber-500/60 bg-amber-500/15 text-amber-200'
                              : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700'
                          }`}
                        >
                          {dim.width} × {dim.height}
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Dimensions */}
                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[10px] text-zinc-400">Custom Width (mm)</span>
                      <input
                        type="number"
                        min={100}
                        max={3200}
                        step={50}
                        value={currentSurfaceConfig.dimensionsMm.width}
                        onChange={(e) => {
                          const val = Math.max(100, Number(e.target.value) || 300);
                          updateSurface(selectedSurface, (prev) => ({
                            ...prev,
                            dimensionsMm: { ...prev.dimensionsMm, width: val },
                          }));
                        }}
                        className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-400">Custom Height (mm)</span>
                      <input
                        type="number"
                        min={100}
                        max={3200}
                        step={50}
                        value={currentSurfaceConfig.dimensionsMm.height}
                        onChange={(e) => {
                          const val = Math.max(100, Number(e.target.value) || 300);
                          updateSurface(selectedSurface, (prev) => ({
                            ...prev,
                            dimensionsMm: { ...prev.dimensionsMm, height: val },
                          }));
                        }}
                        className="mt-1 w-full rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100"
                      />
                    </div>
                  </div>
                </div>

                {/* Arrangement */}
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                    Tile Arrangement
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {ARRANGEMENT_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          updateSurface(selectedSurface, (prev) => ({
                            ...prev,
                            arrangement: opt.value,
                          }))
                        }
                        className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition cursor-pointer ${
                          currentSurfaceConfig.arrangement === opt.value
                            ? 'border-amber-500/60 bg-amber-500/15 text-amber-200'
                            : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Rotation */}
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                    Orientation / Rotation
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {([0, 90, 180, 270] as TileRotationDeg[]).map((deg) => (
                      <button
                        key={deg}
                        type="button"
                        onClick={() =>
                          updateSurface(selectedSurface, (prev) => ({
                            ...prev,
                            rotationDeg: deg,
                          }))
                        }
                        className={`rounded-lg border py-1.5 text-xs font-medium transition cursor-pointer ${
                          currentSurfaceConfig.rotationDeg === deg
                            ? 'border-amber-500/60 bg-amber-500/15 text-amber-200'
                            : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700'
                        }`}
                      >
                        {deg}°
                      </button>
                    ))}
                  </div>
                </div>

                {/* Grout Settings */}
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
                      Grout Lines
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateSurface(selectedSurface, (prev) => ({
                          ...prev,
                          grout: { ...prev.grout, visible: !prev.grout.visible },
                        }))
                      }
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                        currentSurfaceConfig.grout.visible
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
                      }`}
                    >
                      {currentSurfaceConfig.grout.visible ? 'Visible' : 'Hidden'}
                    </button>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                      <span>Thickness</span>
                      <span>{currentSurfaceConfig.grout.thicknessMm.toFixed(1)} mm</span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={10}
                      step={0.5}
                      value={currentSurfaceConfig.grout.thicknessMm}
                      onChange={(e) =>
                        updateSurface(selectedSurface, (prev) => ({
                          ...prev,
                          grout: {
                            ...prev.grout,
                            thicknessMm: parseFloat(e.target.value),
                          },
                        }))
                      }
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="text-[11px] text-zinc-400 mb-1.5">Grout Colour</div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {GROUT_COLOR_PRESETS.map((preset) => (
                        <button
                          key={preset.hex}
                          type="button"
                          title={preset.name}
                          onClick={() =>
                            updateSurface(selectedSurface, (prev) => ({
                              ...prev,
                              grout: { ...prev.grout, color: preset.hex },
                            }))
                          }
                          className={`h-6 w-6 rounded-full border-2 transition cursor-pointer ${
                            currentSurfaceConfig.grout.color.toLowerCase() ===
                            preset.hex.toLowerCase()
                              ? 'border-amber-400 scale-110'
                              : 'border-zinc-700'
                          }`}
                          style={{ backgroundColor: preset.hex }}
                        />
                      ))}
                      <input
                        type="color"
                        aria-label="Custom grout colour"
                        value={currentSurfaceConfig.grout.color}
                        onChange={(e) =>
                          updateSurface(selectedSurface, (prev) => ({
                            ...prev,
                            grout: { ...prev.grout, color: e.target.value },
                          }))
                        }
                        className="h-6 w-8 cursor-pointer rounded border border-zinc-700 bg-transparent"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'material' && (
              <div className="space-y-5">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                    Surface Finish Preset
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {FINISH_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          updateSurface(selectedSurface, (prev) => ({
                            ...prev,
                            finish: opt.value,
                            material: getFinishMaterialDefaults(opt.value),
                          }))
                        }
                        className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition cursor-pointer ${
                          currentSurfaceConfig.finish === opt.value
                            ? 'border-amber-500/60 bg-amber-500/15 text-amber-200'
                            : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3.5 space-y-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
                    PBR Material Parameters
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                      <span>Roughness</span>
                      <span>{currentSurfaceConfig.material.roughness.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0.02}
                      max={1.0}
                      step={0.02}
                      value={currentSurfaceConfig.material.roughness}
                      onChange={(e) =>
                        updateSurface(selectedSurface, (prev) => ({
                          ...prev,
                          material: {
                            ...prev.material,
                            roughness: parseFloat(e.target.value),
                          },
                        }))
                      }
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                      <span>Metalness</span>
                      <span>{currentSurfaceConfig.material.metalness.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.5}
                      step={0.01}
                      value={currentSurfaceConfig.material.metalness}
                      onChange={(e) =>
                        updateSurface(selectedSurface, (prev) => ({
                          ...prev,
                          material: {
                            ...prev.material,
                            metalness: parseFloat(e.target.value),
                          },
                        }))
                      }
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                      <span>Relief / Bump Depth</span>
                      <span>{currentSurfaceConfig.material.normalScale.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={2.5}
                      step={0.05}
                      value={currentSurfaceConfig.material.normalScale}
                      onChange={(e) =>
                        updateSurface(selectedSurface, (prev) => ({
                          ...prev,
                          material: {
                            ...prev.material,
                            normalScale: parseFloat(e.target.value),
                          },
                        }))
                      }
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                      <span>Glaze Clearcoat</span>
                      <span>{currentSurfaceConfig.material.clearcoat.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1.0}
                      step={0.02}
                      value={currentSurfaceConfig.material.clearcoat}
                      onChange={(e) =>
                        updateSurface(selectedSurface, (prev) => ({
                          ...prev,
                          material: {
                            ...prev.material,
                            clearcoat: parseFloat(e.target.value),
                          },
                        }))
                      }
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
        )}
      </div>
    </div>
  );
}
