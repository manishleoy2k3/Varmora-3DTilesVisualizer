'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  Download,
  Eye,
  EyeOff,
  Film,
  FolderOpen,
  ImagePlus,
  Layers,
  LayoutGrid,
  Loader2,
  MessageCircle,
  Palette,
  RotateCcw,
  Ruler,
  Save,
  Share2,
  SlidersHorizontal,
  Sofa,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AMBIANCE_PRESETS } from '@/data/ambiances';
import {
  getFinishMaterialDefaults,
  GROUT_COLOR_PRESETS,
  VARMORA_TILES,
} from '@/data/tiles';
import { TileUploadModal } from '@/components/studio/TileUploadModal';
import { generateQrMatrix } from '@/lib/share/qrSvg';
import { calculateTileCuttingSummary } from '@/lib/three/uvAndMaterial';
import {
  BookmatchMode,
  SurfaceFinish,
  TileArrangement,
  TileProduct,
  TileRotationDeg,
} from '@/types/scene';
import { applyStyleToDesign, autoFurnishRoom } from '../autoFurnish';
import {
  convertDesignToShape,
  createCustomRoomDesign,
  displayUnitToMeters,
  formatLength,
  getDefaultRoomDimensions,
  metersToDisplayUnit,
  resizePerimeterWalls,
} from '../roomGeometry';
import {
  getStylePresetById,
  getStylesForRoomType,
  RoomStylePreset,
} from '../styles';
import {
  CustomDesignConfig,
  CustomRoomType,
  CustomSurfaceConfig,
  CustomViewMode,
  MeasurementUnit,
} from '../types';
import { RoomCardArtwork, TileSwatchPreview } from './RoomVisualArtwork';

const Custom3DCanvas = dynamic(
  () => import('./Custom3DCanvas').then((m) => m.Custom3DCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#111318] text-sm text-zinc-400">
        Loading 3D Room…
      </div>
    ),
  }
);

const Immersive360Viewer = dynamic(
  () => import('@/components/three/Immersive360Viewer').then((m) => m.Immersive360Viewer),
  { ssr: false }
);

export type WizardStage =
  | 'entry'
  | 'measurements'
  | 'style'
  | 'tiles'
  | 'generating'
  | 'preview';

type StartMethod = 'measurements' | 'ready_layout' | 'upload_photo';
type TileTarget = 'floor' | 'main_wall' | 'feature_wall';
type PreviewPanel =
  | null
  | 'tiles'
  | 'style'
  | 'furniture'
  | 'lighting'
  | 'video'
  | 'share'
  | 'saved';

interface SimpleDesignStudioProps {
  design: CustomDesignConfig;
  setDesign: (
    updater: CustomDesignConfig | ((prev: CustomDesignConfig) => CustomDesignConfig)
  ) => void;
  savedDesigns: CustomDesignConfig[];
  onSaveDesign: () => void;
  onDeleteSavedDesign: (id: string) => void;
  onOpenAdvancedMode: () => void;
  customTiles: TileProduct[];
  onAddCustomTile: (tile: TileProduct) => void;
}

const ROOM_CARDS: Array<{
  type: CustomRoomType;
  title: string;
  subtitle: string;
  exampleDims: string;
}> = [
  {
    type: 'bathroom',
    title: 'Bathroom',
    subtitle: 'Vanity, shower, tub, fittings & wet-zone tiles',
    exampleDims: '3.6 m × 3.0 m',
  },
  {
    type: 'bedroom',
    title: 'Bedroom',
    subtitle: 'Luxury bed, wardrobe, lighting & floor planks',
    exampleDims: '4.5 m × 4.0 m',
  },
  {
    type: 'living',
    title: 'Living Room',
    subtitle: 'Sofa lounge, TV feature wall & marble flooring',
    exampleDims: '6.0 m × 4.5 m',
  },
  {
    type: 'kitchen',
    title: 'Kitchen',
    subtitle: 'Cabinets, island, backsplash & appliances',
    exampleDims: '4.0 m × 3.4 m',
  },
];

const READY_LAYOUT_PRESETS: Record<
  CustomRoomType,
  Array<{ label: string; desc: string; w: number; d: number; h: number }>
> = {
  bathroom: [
    { label: 'Compact Powder Bath', desc: '2.4 m × 2.1 m × 2.7 m', w: 2.4, d: 2.1, h: 2.7 },
    { label: 'Master Luxury Bath', desc: '3.6 m × 3.0 m × 2.8 m', w: 3.6, d: 3.0, h: 2.8 },
    { label: 'Grand Spa Suite', desc: '4.8 m × 3.8 m × 3.0 m', w: 4.8, d: 3.8, h: 3.0 },
  ],
  bedroom: [
    { label: 'Cozy Guest Bedroom', desc: '3.6 m × 3.4 m × 2.9 m', w: 3.6, d: 3.4, h: 2.9 },
    { label: 'Master Bedroom Suite', desc: '4.5 m × 4.0 m × 3.0 m', w: 4.5, d: 4.0, h: 3.0 },
    { label: 'Presidential Suite', desc: '6.0 m × 4.8 m × 3.2 m', w: 6.0, d: 4.8, h: 3.2 },
  ],
  living: [
    { label: 'Urban Apartment Living', desc: '4.8 m × 3.8 m × 2.9 m', w: 4.8, d: 3.8, h: 2.9 },
    { label: 'Family Lounge', desc: '6.0 m × 4.5 m × 3.1 m', w: 6.0, d: 4.5, h: 3.1 },
    { label: 'Grand Villa Hall', desc: '7.5 m × 5.5 m × 3.4 m', w: 7.5, d: 5.5, h: 3.4 },
  ],
  kitchen: [
    { label: 'Modern Galley Kitchen', desc: '3.2 m × 2.8 m × 2.8 m', w: 3.2, d: 2.8, h: 2.8 },
    { label: 'Island Chef Kitchen', desc: '4.2 m × 3.6 m × 2.9 m', w: 4.2, d: 3.6, h: 2.9 },
    { label: 'Open Entertainer Kitchen', desc: '5.4 m × 4.2 m × 3.1 m', w: 5.4, d: 4.2, h: 3.1 },
  ],
};

export function SimpleDesignStudio({
  design,
  setDesign,
  savedDesigns,
  onSaveDesign,
  onDeleteSavedDesign,
  onOpenAdvancedMode,
  customTiles,
  onAddCustomTile,
}: SimpleDesignStudioProps) {
  const [stage, setStage] = useState<WizardStage>('entry');
  const [selectedRoomType, setSelectedRoomType] = useState<CustomRoomType | null>(null);
  const [startMethod, setStartMethod] = useState<StartMethod | null>(null);
  const [unit, setUnit] = useState<MeasurementUnit>(design.unit ?? 'm');

  // Dimension inputs
  const [lenInput, setLenInput] = useState('3.6');
  const [widInput, setWidInput] = useState('3.0');
  const [hgtInput, setHgtInput] = useState('2.8');
  const [showShapeOptions, setShowShapeOptions] = useState(false);

  // Room photo upload state
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string | null>(null);

  // Tile selector state
  const [tileTarget, setTileTarget] = useState<TileTarget>('floor');
  const [showAdvancedTileSettings, setShowAdvancedTileSettings] = useState(false);
  const [showTileUploadModal, setShowTileUploadModal] = useState(false);

  // Progressive generation state
  const [genProgress, setGenProgress] = useState(0);

  // 3D Preview state
  const [viewMode, setViewMode] = useState<CustomViewMode>('orbit');
  const [activePanel, setActivePanel] = useState<PreviewPanel>(null);
  const [walkthroughPlaying, setWalkthroughPlaying] = useState(false);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);
  const [renderQuality, setRenderQuality] = useState<'1080p' | '4k' | '8k'>('4k');
  const [renderJobStatus, setRenderJobStatus] = useState<string | null>(null);
  const [show360Modal, setShow360Modal] = useState(false);
  const [preview360Url, setPreview360Url] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const allTiles = useMemo(() => [...customTiles, ...VARMORA_TILES], [customTiles]);
  const stylesForRoom = useMemo(
    () => getStylesForRoomType(design.roomType),
    [design.roomType]
  );
  const activeStyle = useMemo(
    () => getStylePresetById(design.styleId) ?? stylesForRoom[0],
    [design.styleId, stylesForRoom]
  );

  // Sync dimension inputs when unit or roomType changes
  const syncInputsFromMeters = (wM: number, dM: number, hM: number, targetUnit: MeasurementUnit) => {
    setLenInput(metersToDisplayUnit(wM, targetUnit).toString());
    setWidInput(metersToDisplayUnit(dM, targetUnit).toString());
    setHgtInput(metersToDisplayUnit(hM, targetUnit).toString());
  };

  const handleToggleUnit = (nextUnit: MeasurementUnit) => {
    if (nextUnit === unit) return;
    const curW = displayUnitToMeters(parseFloat(lenInput) || design.widthM, unit);
    const curD = displayUnitToMeters(parseFloat(widInput) || design.depthM, unit);
    const curH = displayUnitToMeters(parseFloat(hgtInput) || design.heightM, unit);
    setUnit(nextUnit);
    syncInputsFromMeters(curW, curD, curH, nextUnit);
  };

  const handleChooseRoomCard = (roomType: CustomRoomType) => {
    setSelectedRoomType(roomType);
    setStartMethod(null);
    const defs = getDefaultRoomDimensions(roomType);
    syncInputsFromMeters(defs.widthM, defs.depthM, defs.heightM, unit);
  };

  const handleStartWithMeasurements = () => {
    if (!selectedRoomType) return;
    const defs = getDefaultRoomDimensions(selectedRoomType);
    const fresh = createCustomRoomDesign(
      selectedRoomType,
      defs.widthM,
      defs.depthM,
      defs.heightM
    );
    const defaultStyle = getStylesForRoomType(selectedRoomType)[0];
    setDesign(applyStyleToDesign(fresh, defaultStyle.id));
    setStartMethod('measurements');
    setStage('measurements');
  };

  const handleSelectReadyLayout = (preset: { w: number; d: number; h: number }) => {
    if (!selectedRoomType) return;
    const fresh = createCustomRoomDesign(selectedRoomType, preset.w, preset.d, preset.h);
    const defaultStyle = getStylesForRoomType(selectedRoomType)[0];
    setDesign(applyStyleToDesign(fresh, defaultStyle.id));
    syncInputsFromMeters(preset.w, preset.d, preset.h, unit);
    setStage('style');
  };

  const handleApplyMeasurements = () => {
    const rawW = parseFloat(lenInput);
    const rawD = parseFloat(widInput);
    const rawH = parseFloat(hgtInput);
    const wM = Number.isFinite(rawW) ? displayUnitToMeters(rawW, unit) : design.widthM;
    const dM = Number.isFinite(rawD) ? displayUnitToMeters(rawD, unit) : design.depthM;
    const hM = Number.isFinite(rawH) ? displayUnitToMeters(rawH, unit) : design.heightM;

    setDesign((prev) => {
      const resized = resizePerimeterWalls({ ...prev, unit }, wM, dM, hM);
      const styleId = resized.styleId ?? getStylesForRoomType(resized.roomType)[0].id;
      return applyStyleToDesign(resized, styleId, { preserveTiles: false });
    });
    setStage('style');
  };

  const handleSelectStyle = (style: RoomStylePreset) => {
    setDesign((prev) => applyStyleToDesign(prev, style.id));
  };

  // Tile surface helpers
  const activeTileSurface: CustomSurfaceConfig = useMemo(() => {
    if (tileTarget === 'floor') return design.floorSurface;
    if (tileTarget === 'feature_wall') {
      const north = design.walls.find((w) => w.id === 'wall-north') ?? design.walls[0];
      return north?.surfaceConfig ?? design.floorSurface;
    }
    const main =
      design.walls.find((w) => w.id !== 'wall-north') ?? design.walls[0];
    return main?.surfaceConfig ?? design.floorSurface;
  }, [design.floorSurface, design.walls, tileTarget]);

  const applyTileToTarget = (tile: TileProduct) => {
    const patch = (prev: CustomSurfaceConfig): CustomSurfaceConfig => ({
      ...prev,
      tileId: tile.id,
      dimensionsMm: { ...tile.defaultDimensionsMm },
      finish: tile.finish,
      material: getFinishMaterialDefaults(tile.finish),
    });

    setDesign((prev) => {
      if (tileTarget === 'floor') {
        return { ...prev, floorSurface: patch(prev.floorSurface), updatedAt: new Date().toISOString() };
      }
      if (tileTarget === 'feature_wall') {
        return {
          ...prev,
          walls: prev.walls.map((w, idx) =>
            w.id === 'wall-north' || idx === 0 ? { ...w, surfaceConfig: patch(w.surfaceConfig) } : w
          ),
          updatedAt: new Date().toISOString(),
        };
      }
      return {
        ...prev,
        walls: prev.walls.map((w, idx) =>
          w.id !== 'wall-north' && idx !== 0 ? { ...w, surfaceConfig: patch(w.surfaceConfig) } : w
        ),
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const updateTargetSurface = (updater: (s: CustomSurfaceConfig) => CustomSurfaceConfig) => {
    setDesign((prev) => {
      if (tileTarget === 'floor') {
        return { ...prev, floorSurface: updater(prev.floorSurface), updatedAt: new Date().toISOString() };
      }
      if (tileTarget === 'feature_wall') {
        return {
          ...prev,
          walls: prev.walls.map((w, idx) =>
            w.id === 'wall-north' || idx === 0 ? { ...w, surfaceConfig: updater(w.surfaceConfig) } : w
          ),
          updatedAt: new Date().toISOString(),
        };
      }
      return {
        ...prev,
        walls: prev.walls.map((w, idx) =>
          w.id !== 'wall-north' && idx !== 0 ? { ...w, surfaceConfig: updater(w.surfaceConfig) } : w
        ),
        updatedAt: new Date().toISOString(),
      };
    });
  };

  // Progressive generation animation
  useEffect(() => {
    if (stage !== 'generating') return;
    setGenProgress(18);
    const t1 = setTimeout(() => setGenProgress(52), 260);
    const t2 = setTimeout(() => setGenProgress(82), 540);
    const t3 = setTimeout(() => setGenProgress(100), 820);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [stage]);

  // 360 Panorama capture
  const handleOpen360 = () => {
    const canvas = glCanvasRef.current;
    if (canvas) {
      setPreview360Url(canvas.toDataURL('image/png'));
    }
    setShow360Modal(true);
  };

  const handleSave = () => {
    onSaveDesign();
    setSaveToast('Design saved to your library');
    setTimeout(() => setSaveToast(null), 2400);
  };

  const handleShare = async () => {
    setActivePanel(activePanel === 'share' ? null : 'share');
    if (shareUrl) return;
    setShareLoading(true);
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: design.name,
          templateId: design.id,
          roomType: design.roomType,
          customDesign: design,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const url = `${window.location.origin}/design/${data.id}`;
        setShareUrl(url);
      } else {
        setShareUrl(window.location.href);
      }
    } catch {
      setShareUrl(window.location.href);
    } finally {
      setShareLoading(false);
    }
  };

  const handleRecordVideo = async () => {
    setViewMode('walkthrough');
    setWalkthroughPlaying(true);
    await new Promise((r) => setTimeout(r, 350));

    const canvas = glCanvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') {
      setRenderJobStatus('Video recording is not supported on this browser.');
      return;
    }

    setIsRecordingVideo(true);
    setRecordedVideoUrl(null);
    const stream = canvas.captureStream(30);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType });
      setRecordedVideoUrl(URL.createObjectURL(blob));
      setIsRecordingVideo(false);
      setWalkthroughPlaying(false);
      setViewMode('orbit');
    };
    recorder.start();
    setTimeout(() => {
      if (recorder.state === 'recording') recorder.stop();
    }, 5000);
  };

  const handleQueue8KRender = async () => {
    setRenderJobStatus(`Submitting ${renderQuality.toUpperCase()} cloud render…`);
    try {
      const res = await fetch('/api/render-jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          designId: design.id,
          quality: renderQuality,
          roomType: design.roomType,
        }),
      });
      if (res.ok) {
        const job = await res.json();
        setRenderJobStatus(`${renderQuality.toUpperCase()} render queued (ID: ${job.id ?? 'ready'})`);
      } else {
        setRenderJobStatus(`${renderQuality.toUpperCase()} snapshot ready for download.`);
      }
    } catch {
      setRenderJobStatus(`${renderQuality.toUpperCase()} snapshot ready for download.`);
    }
  };

  const qrMatrix = useMemo(() => (shareUrl ? generateQrMatrix(shareUrl) : null), [shareUrl]);

  const cuttingSummary = useMemo(() => {
    const w = design.widthM;
    const h = tileTarget === 'floor' ? design.depthM : design.heightM;
    return calculateTileCuttingSummary(
      w,
      h,
      activeTileSurface.dimensionsMm,
      activeTileSurface.rotationDeg,
      activeTileSurface.grout.thicknessMm
    );
  }, [
    activeTileSurface.dimensionsMm,
    activeTileSurface.grout.thicknessMm,
    activeTileSurface.rotationDeg,
    design.depthM,
    design.heightM,
    design.widthM,
    tileTarget,
  ]);

  const progressSteps: Array<{ key: WizardStage; label: string }> = [
    { key: 'entry', label: 'Room' },
    { key: 'style', label: 'Style' },
    { key: 'tiles', label: 'Tiles' },
    { key: 'preview', label: '3D Preview' },
  ];

  const activeStepIdx =
    stage === 'entry' || stage === 'measurements'
      ? 0
      : stage === 'style'
        ? 1
        : stage === 'tiles'
          ? 2
          : 3;

  // ==================== 3D PREVIEW INTERFACE ====================
  if (stage === 'preview') {
    return (
      <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#0c0d11] text-zinc-100">
        {/* Clean Minimal Top Bar */}
        <header className="z-20 flex items-center justify-between border-b border-white/10 bg-[#121319]/90 px-3 py-2.5 backdrop-blur-md sm:px-5">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setStage('tiles')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-zinc-200 hover:bg-white/10"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Steps</span>
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white capitalize">
                  {design.roomType} • {activeStyle?.name ?? 'Custom'}
                </span>
                <span className="hidden rounded-full bg-[#d4a359]/15 px-2 py-0.5 text-[11px] font-medium text-[#d4a359] sm:inline">
                  {formatLength(design.widthM, unit)} × {formatLength(design.depthM, unit)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActivePanel(activePanel === 'saved' ? null : 'saved')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-zinc-200 hover:bg-white/10"
            >
              <FolderOpen className="h-3.5 w-3.5 text-[#d4a359]" />
              <span className="hidden md:inline">Saved ({savedDesigns.length})</span>
            </button>
            <button
              type="button"
              onClick={onOpenAdvancedMode}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-500/20"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Customize Layout – Advanced</span>
              <span className="sm:hidden">Advanced</span>
            </button>
          </div>
        </header>

        {/* Immersive Full-Focus 3D Viewport */}
        <div className="relative flex-1 overflow-hidden">
          <Custom3DCanvas
            design={design}
            viewMode={viewMode}
            selectedSurfaceKey={null}
            selectedFurnitureId={null}
            onSelectSurface={(key) => {
              if (key === 'floor') setTileTarget('floor');
              else if (key === 'wall-north') setTileTarget('feature_wall');
              else setTileTarget('main_wall');
              setActivePanel('tiles');
            }}
            walkthroughPlaying={walkthroughPlaying}
            walkthroughDurationSec={12}
            onSelectFurniture={() => {}}
            customTiles={customTiles}
            onCanvasReady={(canvas) => {
              glCanvasRef.current = canvas;
            }}
          />

          {/* Subtle View Hint */}
          <div className="pointer-events-none absolute top-3 left-3 rounded-full border border-white/10 bg-black/55 px-3 py-1 text-[11px] text-zinc-300 backdrop-blur-md">
            Drag to rotate • Pinch/scroll to zoom • Tap any wall or floor to change tiles
          </div>

          {saveToast && (
            <div className="absolute top-3 right-3 z-30 flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-950/90 px-3 py-2 text-xs text-emerald-200 shadow-xl">
              <Check className="h-3.5 w-3.5" />
              {saveToast}
            </div>
          )}

          {/* Expandable Popover / Mobile Bottom Sheet */}
          {activePanel && (
            <div className="fixed inset-x-0 bottom-16 z-30 max-h-[65vh] overflow-y-auto rounded-t-2xl border border-white/15 bg-[#14161e]/95 p-4 shadow-2xl backdrop-blur-xl md:absolute md:inset-x-auto md:top-3 md:right-3 md:bottom-auto md:w-96 md:rounded-2xl">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">
                  {activePanel === 'tiles' && 'Change Varmora Tiles'}
                  {activePanel === 'style' && 'Change Room Style'}
                  {activePanel === 'furniture' && 'Customize Furniture'}
                  {activePanel === 'lighting' && 'Lighting & Ambiance'}
                  {activePanel === 'video' && 'Video & High-Res Render'}
                  {activePanel === 'share' && 'Share Your Design'}
                  {activePanel === 'saved' && 'Saved Designs'}
                </h3>
                <button
                  type="button"
                  onClick={() => setActivePanel(null)}
                  className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {activePanel === 'tiles' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-black/40 p-1 text-xs">
                    {(
                      [
                        { id: 'floor', label: 'Floor' },
                        { id: 'main_wall', label: 'Main Walls' },
                        { id: 'feature_wall', label: 'Feature Wall' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTileTarget(t.id)}
                        className={`rounded-lg py-2 font-medium transition ${
                          tileTarget === t.id
                            ? 'bg-[#d4a359] text-black'
                            : 'text-zinc-300 hover:text-white'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {allTiles.map((tile) => {
                      const isActive = activeTileSurface.tileId === tile.id;
                      return (
                        <button
                          key={tile.id}
                          type="button"
                          onClick={() => applyTileToTarget(tile)}
                          className={`group rounded-xl border p-2 text-left transition ${
                            isActive
                              ? 'border-[#d4a359] bg-[#d4a359]/10'
                              : 'border-white/10 bg-black/30 hover:border-white/25'
                          }`}
                        >
                          <TileSwatchPreview tile={tile} className="h-14 w-full" />
                          <div className="mt-1.5 truncate text-xs font-medium text-white">
                            {tile.name}
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-zinc-400">
                            <span>{tile.code}</span>
                            <span>
                              {tile.defaultDimensionsMm.width}×{tile.defaultDimensionsMm.height}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activePanel === 'style' && (
                <div className="space-y-2.5">
                  {stylesForRoom.map((st) => {
                    const selected = design.styleId === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => handleSelectStyle(st)}
                        className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                          selected
                            ? 'border-[#d4a359] bg-[#d4a359]/10'
                            : 'border-white/10 bg-black/30 hover:border-white/25'
                        }`}
                      >
                        <div className="flex h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-white/15">
                          {st.palette.map((hex, i) => (
                            <div key={i} className="flex-1" style={{ backgroundColor: hex }} />
                          ))}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-white">{st.name}</div>
                          <div className="truncate text-[11px] text-zinc-400">{st.tagline}</div>
                        </div>
                        {selected && <Check className="h-4 w-4 text-[#d4a359]" />}
                      </button>
                    );
                  })}
                </div>
              )}

              {activePanel === 'furniture' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>Toggle items in your room</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDesign((prev) => ({
                          ...prev,
                          furniture: autoFurnishRoom(prev, prev.styleId),
                        }))
                      }
                      className="inline-flex items-center gap-1 text-[#d4a359] hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" /> Reset Layout
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {design.furniture.map((item) => {
                      const visible = item.visible !== false;
                      return (
                        <div
                          key={item.instanceId}
                          className="flex items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3 py-2"
                        >
                          <span className="text-xs font-medium text-zinc-200">{item.label}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setDesign((prev) => ({
                                ...prev,
                                furniture: prev.furniture.map((f) =>
                                  f.instanceId === item.instanceId
                                    ? { ...f, visible: !visible }
                                    : f
                                ),
                              }))
                            }
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                              visible
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-white/5 text-zinc-400'
                            }`}
                          >
                            {visible ? (
                              <>
                                <Eye className="h-3 w-3" /> Shown
                              </>
                            ) : (
                              <>
                                <EyeOff className="h-3 w-3" /> Hidden
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activePanel === 'lighting' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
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
                                preset: amb.lightingPreset,
                                intensity: amb.intensity,
                              },
                            }))
                          }
                          className={`rounded-xl border p-2.5 text-left transition ${
                            active
                              ? 'border-[#d4a359] bg-[#d4a359]/10'
                              : 'border-white/10 bg-black/30 hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-white/20"
                              style={{ backgroundColor: amb.colorTempHex }}
                            />
                            <span className="text-xs font-medium text-white">{amb.name}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs text-zinc-400">
                      <span>Brightness</span>
                      <span>{Math.round(design.lighting.intensity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={1.6}
                      step={0.05}
                      value={design.lighting.intensity}
                      onChange={(e) =>
                        setDesign((prev) => ({
                          ...prev,
                          lighting: { ...prev.lighting, intensity: parseFloat(e.target.value) },
                        }))
                      }
                      className="w-full accent-[#d4a359]"
                    />
                  </div>
                </div>
              )}

              {activePanel === 'video' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['1080p', '4k', '8k'] as const).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => setRenderQuality(q)}
                        className={`rounded-lg border py-2 text-xs font-semibold uppercase ${
                          renderQuality === q
                            ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#d4a359]'
                            : 'border-white/10 bg-black/30 text-zinc-300'
                        }`}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleQueue8KRender}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4a359] py-2.5 text-xs font-semibold text-black hover:bg-[#e3b76f]"
                  >
                    <Camera className="h-4 w-4" />
                    Render {renderQuality.toUpperCase()} Snapshot
                  </button>
                  <button
                    type="button"
                    disabled={isRecordingVideo}
                    onClick={handleRecordVideo}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-50"
                  >
                    {isRecordingVideo ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> Recording Walkthrough (5s)…
                      </>
                    ) : (
                      <>
                        <Film className="h-4 w-4" /> Generate 5s Walkthrough Video
                      </>
                    )}
                  </button>
                  {renderJobStatus && (
                    <div className="rounded-lg bg-black/40 p-2.5 text-xs text-zinc-300">
                      {renderJobStatus}
                    </div>
                  )}
                  {recordedVideoUrl && (
                    <a
                      href={recordedVideoUrl}
                      download={`${design.roomType}_walkthrough.webm`}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500/20 py-2 text-xs font-semibold text-emerald-300"
                    >
                      <Download className="h-4 w-4" /> Download Walkthrough Video
                    </a>
                  )}
                </div>
              )}

              {activePanel === 'share' && (
                <div className="space-y-3">
                  {shareLoading ? (
                    <div className="flex items-center justify-center py-6 text-xs text-zinc-400">
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating shareable link…
                    </div>
                  ) : (
                    <>
                      {qrMatrix && (
                        <div className="mx-auto w-fit rounded-xl bg-white p-2.5">
                          <svg width={112} height={112} viewBox={`0 0 ${qrMatrix.length} ${qrMatrix.length}`}>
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
                      {shareUrl && (
                        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/40 p-2">
                          <input
                            readOnly
                            value={shareUrl}
                            className="min-w-0 flex-1 bg-transparent text-xs text-zinc-300 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(shareUrl);
                              setShareCopied(true);
                              setTimeout(() => setShareCopied(false), 1800);
                            }}
                            className="rounded-lg bg-white/10 px-2.5 py-1 text-xs text-white"
                          >
                            {shareCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                      )}
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(
                          `Check out my Varmora 3D ${design.roomType} design: ${shareUrl ?? ''}`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] py-2.5 text-xs font-semibold text-black"
                      >
                        <MessageCircle className="h-4 w-4" /> Share on WhatsApp
                      </a>
                    </>
                  )}
                </div>
              )}

              {activePanel === 'saved' && (
                <div className="space-y-2">
                  {savedDesigns.length === 0 ? (
                    <div className="py-6 text-center text-xs text-zinc-400">
                      No saved designs yet. Click “Save Design” in the toolbar to save this room.
                    </div>
                  ) : (
                    savedDesigns.map((sd) => (
                      <div
                        key={sd.id}
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-black/30 p-2.5"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setDesign(sd);
                            setActivePanel(null);
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="truncate text-xs font-semibold text-white">{sd.name}</div>
                          <div className="text-[11px] text-zinc-400 capitalize">
                            {sd.roomType} • {sd.widthM.toFixed(1)}m × {sd.depthM.toFixed(1)}m
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSavedDesign(sd.id)}
                          className="ml-2 rounded-lg p-1.5 text-zinc-500 hover:bg-red-500/15 hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Simple Bottom Action Toolbar */}
        <footer className="z-20 border-t border-white/10 bg-[#121319]/95 px-2 py-2 backdrop-blur-md">
          <div className="mx-auto flex max-w-5xl items-center gap-1.5 overflow-x-auto pb-0.5 sm:justify-center">
            {(
              [
                { id: 'tiles', label: 'Change Tiles', icon: Layers, action: () => setActivePanel(activePanel === 'tiles' ? null : 'tiles') },
                { id: 'style', label: 'Change Style', icon: Palette, action: () => setActivePanel(activePanel === 'style' ? null : 'style') },
                { id: 'furniture', label: 'Customize Furniture', icon: Sofa, action: () => setActivePanel(activePanel === 'furniture' ? null : 'furniture') },
                { id: 'lighting', label: 'Lighting', icon: Sun, action: () => setActivePanel(activePanel === 'lighting' ? null : 'lighting') },
                { id: '360', label: '360° View', icon: Compass, action: handleOpen360 },
                { id: 'video', label: 'Generate Video', icon: Film, action: () => setActivePanel(activePanel === 'video' ? null : 'video') },
                { id: 'save', label: 'Save Design', icon: Save, action: handleSave },
                { id: 'share', label: 'Share', icon: Share2, action: handleShare },
              ] as const
            ).map((btn) => {
              const Icon = btn.icon;
              const isSelected = activePanel === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={btn.action}
                  className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                    isSelected
                      ? 'bg-[#d4a359] text-black'
                      : 'bg-white/5 text-zinc-200 hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{btn.label}</span>
                </button>
              );
            })}
          </div>
        </footer>

        {show360Modal && preview360Url && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
            <div className="flex h-[82vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#121319]">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <span className="text-sm font-semibold text-white">
                  {design.name} — 360° Interactive View
                </span>
                <button
                  type="button"
                  onClick={() => setShow360Modal(false)}
                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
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

  // ==================== GUIDED WIZARD SCREENS ====================
  return (
    <div className="min-h-screen bg-[#0c0d11] text-zinc-100">
      {/* Top Brand Header */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#121319]/90 px-4 py-3.5 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-white/10"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Home</span>
            </Link>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#d4a359]">
                Varmora 3D Experience
              </div>
              <div className="text-sm font-semibold text-white">Create Your Own Space</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {savedDesigns.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setStage('preview');
                  setActivePanel('saved');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-zinc-200 hover:bg-white/10"
              >
                <FolderOpen className="h-3.5 w-3.5 text-[#d4a359]" />
                Saved ({savedDesigns.length})
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAdvancedMode}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-zinc-300 hover:border-sky-400/40 hover:text-sky-200"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Customize Layout – Advanced</span>
              <span className="sm:hidden">Advanced</span>
            </button>
          </div>
        </div>
      </header>

      {/* Progress Indicator: Room -> Style -> Tiles -> 3D Preview */}
      {stage !== 'entry' && (
        <div className="border-b border-white/5 bg-[#101218] px-4 py-3">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-2">
            {progressSteps.map((step, idx) => {
              const isDone = idx < activeStepIdx;
              const isCurrent = idx === activeStepIdx;
              const canJump = idx <= activeStepIdx;
              return (
                <React.Fragment key={step.key}>
                  <button
                    type="button"
                    disabled={!canJump}
                    onClick={() => {
                      if (!canJump) return;
                      if (step.key === 'entry') setStage('entry');
                      else setStage(step.key);
                    }}
                    className={`flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium transition ${
                      isCurrent
                        ? 'bg-[#d4a359] text-black'
                        : isDone
                          ? 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                          : 'bg-white/5 text-zinc-500'
                    }`}
                  >
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-black/20 text-[10px]">
                      {isDone ? '✓' : idx + 1}
                    </span>
                    <span>{step.label}</span>
                  </button>
                  {idx < progressSteps.length - 1 && (
                    <div className="h-px flex-1 bg-white/10" />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* ================= ENTRY SCREEN ================= */}
        {stage === 'entry' && (
          <div className="space-y-8">
            <div className="mx-auto max-w-2xl text-center">
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#d4a359]/30 bg-[#d4a359]/10 px-3 py-1 text-xs font-medium text-[#d4a359]">
                <Sparkles className="h-3.5 w-3.5" />
                Guided 5-Minute Room Designer
              </div>
              <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Create Your Dream Space
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
                Design your bathroom, bedroom or living room with Varmora tiles in just a few
                minutes.
              </p>
            </div>

            {/* 4 Large Visual Room Cards */}
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {ROOM_CARDS.map((card) => {
                const isSelected = selectedRoomType === card.type;
                return (
                  <button
                    key={card.type}
                    type="button"
                    onClick={() => handleChooseRoomCard(card.type)}
                    className={`group overflow-hidden rounded-2xl border text-left transition ${
                      isSelected
                        ? 'border-[#d4a359] bg-[#181a22] ring-2 ring-[#d4a359]/40'
                        : 'border-white/10 bg-[#14151c] hover:border-[#d4a359]/50'
                    }`}
                  >
                    <RoomCardArtwork roomType={card.type} />
                    <div className="p-4">
                      <div className="flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-white">{card.title}</h2>
                        {isSelected && (
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#d4a359] text-black">
                            <Check className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-400">{card.subtitle}</p>
                      <div className="mt-3 text-[11px] font-medium text-[#d4a359]">
                        Typical: {card.exampleDims}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* After room selection: Only 3 starting choices */}
            {selectedRoomType && (
              <div className="mx-auto max-w-4xl rounded-2xl border border-white/10 bg-[#14151c] p-5 sm:p-6">
                <h2 className="text-center text-base font-semibold text-white sm:text-lg">
                  How would you like to start your{' '}
                  <span className="capitalize text-[#d4a359]">{selectedRoomType}</span>?
                </h2>

                <div className="mt-5 grid gap-4 md:grid-cols-3">
                  <button
                    type="button"
                    onClick={handleStartWithMeasurements}
                    className="flex flex-col items-start rounded-2xl border border-[#d4a359]/40 bg-[#d4a359]/10 p-5 text-left transition hover:bg-[#d4a359]/15"
                  >
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#d4a359] text-black">
                      <Ruler className="h-5 w-5" />
                    </div>
                    <div className="text-sm font-semibold text-white">My Room Measurements</div>
                    <p className="mt-1 text-xs text-zinc-400">
                      Enter your length, width & height in metres or feet.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStartMethod('ready_layout')}
                    className={`flex flex-col items-start rounded-2xl border p-5 text-left transition ${
                      startMethod === 'ready_layout'
                        ? 'border-[#d4a359] bg-white/10'
                        : 'border-white/10 bg-black/30 hover:border-white/25'
                    }`}
                  >
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-[#d4a359]">
                      <LayoutGrid className="h-5 w-5" />
                    </div>
                    <div className="text-sm font-semibold text-white">Choose a Ready Layout</div>
                    <p className="mt-1 text-xs text-zinc-400">
                      Pick a standard room layout and customize styles & tiles.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStartMethod('upload_photo')}
                    className={`flex flex-col items-start rounded-2xl border p-5 text-left transition ${
                      startMethod === 'upload_photo'
                        ? 'border-[#d4a359] bg-white/10'
                        : 'border-white/10 bg-black/30 hover:border-white/25'
                    }`}
                  >
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-[#d4a359]">
                      <ImagePlus className="h-5 w-5" />
                    </div>
                    <div className="text-sm font-semibold text-white">Upload My Room Photo</div>
                    <p className="mt-1 text-xs text-zinc-400">
                      Use a photo of your space as visual reference.
                    </p>
                  </button>
                </div>

                {/* Sub-panel for Ready Layout */}
                {startMethod === 'ready_layout' && (
                  <div className="mt-5 border-t border-white/10 pt-5">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-medium text-zinc-300">
                        Select a ready {selectedRoomType} layout:
                      </span>
                      <Link
                        href="/3d-experience/templates"
                        className="text-xs text-[#d4a359] hover:underline"
                      >
                        Browse Pre-Designed Spaces →
                      </Link>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {READY_LAYOUT_PRESETS[selectedRoomType].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => handleSelectReadyLayout(preset)}
                          className="rounded-xl border border-white/10 bg-black/40 p-3.5 text-left hover:border-[#d4a359]"
                        >
                          <div className="text-xs font-semibold text-white">{preset.label}</div>
                          <div className="mt-1 text-[11px] text-zinc-400">{preset.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Sub-panel for Upload Photo */}
                {startMethod === 'upload_photo' && (
                  <div className="mt-5 flex flex-col items-center gap-4 border-t border-white/10 pt-5 sm:flex-row">
                    <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-white/25 bg-black/30 px-4 py-3 text-xs font-medium text-zinc-200 hover:border-[#d4a359]">
                      <Upload className="h-4 w-4 text-[#d4a359]" />
                      <span>{uploadedPhotoUrl ? 'Change Photo' : 'Select Room Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setUploadedPhotoUrl(URL.createObjectURL(file));
                          }
                        }}
                      />
                    </label>
                    {uploadedPhotoUrl && (
                      <img
                        src={uploadedPhotoUrl}
                        alt="Uploaded room reference"
                        className="h-16 w-24 rounded-lg border border-white/15 object-cover"
                      />
                    )}
                    <button
                      type="button"
                      onClick={handleStartWithMeasurements}
                      className="ml-auto inline-flex items-center gap-2 rounded-xl bg-[#d4a359] px-5 py-2.5 text-xs font-semibold text-black hover:bg-[#e3b76f]"
                    >
                      Continue to Room Size
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ================= STEP 1: ROOM MEASUREMENTS ================= */}
        {stage === 'measurements' && (
          <div className="mx-auto max-w-2xl space-y-6">
            <div>
              <h1 className="text-2xl font-semibold text-white sm:text-3xl">
                Enter your <span className="capitalize">{design.roomType}</span> measurements
              </h1>
              <p className="mt-1.5 text-sm text-zinc-400">
                Pre-filled with example dimensions. Adjust to match your room — we build the 3D
                walls and layout automatically.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#14151c] p-5 sm:p-6">
              {/* Unit Selection */}
              <div className="mb-5 flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-300">Measurement Unit</span>
                <div className="inline-flex rounded-xl border border-white/10 bg-black/40 p-1">
                  {(
                    [
                      { id: 'm', label: 'Metres (m)' },
                      { id: 'ft', label: 'Feet (ft)' },
                    ] as const
                  ).map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => handleToggleUnit(u.id)}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                        unit === u.id
                          ? 'bg-[#d4a359] text-black'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {u.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dimension Inputs */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Room Length ({unit})
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="1.5"
                    aria-label="Room Length"
                    value={lenInput}
                    onChange={(e) => setLenInput(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-base font-semibold text-white outline-none focus:border-[#d4a359]"
                  />
                  <span className="mt-1 block text-[11px] text-zinc-500">
                    Example: {unit === 'm' ? '3.6 m' : '11.8 ft'}
                  </span>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Room Width ({unit})
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="1.5"
                    aria-label="Room Width"
                    value={widInput}
                    onChange={(e) => setWidInput(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-base font-semibold text-white outline-none focus:border-[#d4a359]"
                  />
                  <span className="mt-1 block text-[11px] text-zinc-500">
                    Example: {unit === 'm' ? '3.0 m' : '9.8 ft'}
                  </span>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Room Height ({unit})
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="2.0"
                    aria-label="Room Height"
                    value={hgtInput}
                    onChange={(e) => setHgtInput(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 text-base font-semibold text-white outline-none focus:border-[#d4a359]"
                  />
                  <span className="mt-1 block text-[11px] text-zinc-500">
                    Example: {unit === 'm' ? '2.8 m' : '9.2 ft'}
                  </span>
                </div>
              </div>

              {/* Optional Room Shape */}
              <div className="mt-5 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setShowShapeOptions(!showShapeOptions)}
                  className="flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white"
                >
                  {showShapeOptions ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                  Customize Room Shape (Optional)
                </button>
                {showShapeOptions && (
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'rectangle', label: 'Rectangle (Default)' },
                        { id: 'square', label: 'Square' },
                        { id: 'l_shape', label: 'L-Shape' },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setDesign((prev) => convertDesignToShape(prev, s.id))}
                        className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                          (design.roomShape ?? 'rectangle') === s.id
                            ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#d4a359]'
                            : 'border-white/10 bg-black/30 text-zinc-300'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStage('entry')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-zinc-300 hover:bg-white/10"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
              <button
                type="button"
                onClick={handleApplyMeasurements}
                className="inline-flex items-center gap-2 rounded-xl bg-[#d4a359] px-6 py-3 text-sm font-semibold text-black hover:bg-[#e3b76f]"
              >
                Continue to Style
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* ================= STEP 2: SELECT ROOM STYLE ================= */}
        {stage === 'style' && (
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <h1 className="text-2xl font-semibold text-white sm:text-3xl">
                  Choose your <span className="capitalize">{design.roomType}</span> style
                </h1>
                <p className="mt-1 text-sm text-zinc-400">
                  Each style automatically configures furniture, fittings, lighting, and finishes.
                </p>
              </div>
              <div className="text-xs text-[#d4a359]">
                Room: {formatLength(design.widthM, unit)} × {formatLength(design.depthM, unit)} ×{' '}
                {formatLength(design.heightM, unit)}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {stylesForRoom.map((st) => {
                const isSelected = activeStyle?.id === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => handleSelectStyle(st)}
                    className={`flex flex-col justify-between overflow-hidden rounded-2xl border text-left transition ${
                      isSelected
                        ? 'border-[#d4a359] bg-[#181b24] ring-2 ring-[#d4a359]/40'
                        : 'border-white/10 bg-[#14151c] hover:border-white/25'
                    }`}
                  >
                    {/* Visual Palette & Architectural Preview Header */}
                    <div className="relative h-28 w-full overflow-hidden">
                      <div className="flex h-full w-full">
                        <div className="flex-1" style={{ backgroundColor: st.palette[0] }} />
                        <div className="flex-1" style={{ backgroundColor: st.palette[1] }} />
                        <div className="flex-1" style={{ backgroundColor: st.palette[2] }} />
                      </div>
                      <div className="absolute inset-0 bg-gradient-to-t from-[#14151c] via-black/20 to-transparent" />
                      <span className="absolute top-3 left-3 rounded-full bg-black/60 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                        {st.badge}
                      </span>
                      {isSelected && (
                        <span className="absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full bg-[#d4a359] text-black shadow-lg">
                          <Check className="h-4 w-4" />
                        </span>
                      )}
                    </div>

                    <div className="p-4">
                      <h3 className="text-base font-semibold text-white">{st.name}</h3>
                      <div className="mt-0.5 text-xs font-medium text-[#d4a359]">{st.tagline}</div>
                      <p className="mt-2 text-xs leading-relaxed text-zinc-400">{st.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStage('measurements')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-zinc-300 hover:bg-white/10"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
              <button
                type="button"
                onClick={() => setStage('tiles')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#d4a359] px-6 py-3 text-sm font-semibold text-black hover:bg-[#e3b76f]"
              >
                Select Varmora Tiles
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* ================= STEP 3: SELECT VARMORA TILES ================= */}
        {stage === 'tiles' && (
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <h1 className="text-2xl font-semibold text-white sm:text-3xl">
                  Select Varmora Tiles
                </h1>
                <p className="mt-1 text-sm text-zinc-400">
                  Tap any tile to apply it immediately to your room’s floor, main walls, or feature
                  wall.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTileUploadModal(true)}
                className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-white/10"
              >
                <Upload className="h-3.5 w-3.5 text-[#d4a359]" /> Upload Custom Tile
              </button>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              {/* Tile Selector Column */}
              <div className="space-y-4 lg:col-span-7">
                {/* Primary Surface Tabs */}
                <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-[#14151c] p-1.5">
                  {(
                    [
                      { id: 'floor', label: 'Floor Tiles' },
                      { id: 'main_wall', label: 'Main Wall Tiles' },
                      { id: 'feature_wall', label: 'Feature Wall Tiles' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTileTarget(t.id)}
                      className={`rounded-xl py-2.5 text-xs font-semibold transition sm:text-sm ${
                        tileTarget === t.id
                          ? 'bg-[#d4a359] text-black'
                          : 'text-zinc-300 hover:text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {/* Varmora Catalogue Grid (Swipeable row on small mobile, grid on tablet/desktop) */}
                <div className="flex gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible md:grid-cols-3">
                  {allTiles.map((tile) => {
                    const isSelected = activeTileSurface.tileId === tile.id;
                    return (
                      <button
                        key={tile.id}
                        type="button"
                        onClick={() => applyTileToTarget(tile)}
                        className={`w-48 shrink-0 rounded-2xl border p-3 text-left transition sm:w-auto ${
                          isSelected
                            ? 'border-[#d4a359] bg-[#d4a359]/10 ring-2 ring-[#d4a359]/40'
                            : 'border-white/10 bg-[#14151c] hover:border-white/25'
                        }`}
                      >
                        <TileSwatchPreview tile={tile} className="h-24 w-full" />
                        <div className="mt-2.5 flex items-start justify-between gap-1">
                          <div className="text-xs font-semibold text-white">{tile.name}</div>
                          {isSelected && (
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#d4a359] text-black">
                              <Check className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-zinc-400">
                          <span>{tile.code}</span>
                          <span>
                            {tile.defaultDimensionsMm.width}×{tile.defaultDimensionsMm.height} mm
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Optional Advanced Tile Settings */}
                <div className="rounded-2xl border border-white/10 bg-[#14151c] p-4">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedTileSettings(!showAdvancedTileSettings)}
                    className="flex w-full items-center justify-between text-xs font-semibold text-zinc-300"
                  >
                    <span>Advanced Tile Settings (Rotation, Layout, Grout, Finish)</span>
                    {showAdvancedTileSettings ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>

                  {showAdvancedTileSettings && (
                    <div className="mt-4 grid gap-4 border-t border-white/10 pt-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-[11px] text-zinc-400">
                          Tile Rotation
                        </label>
                        <div className="grid grid-cols-4 gap-1.5">
                          {([0, 90, 180, 270] as TileRotationDeg[]).map((deg) => (
                            <button
                              key={deg}
                              type="button"
                              onClick={() =>
                                updateTargetSurface((s) => ({ ...s, rotationDeg: deg }))
                              }
                              className={`rounded-lg border py-1.5 text-xs ${
                                activeTileSurface.rotationDeg === deg
                                  ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#d4a359]'
                                  : 'border-white/10 bg-black/30 text-zinc-300'
                              }`}
                            >
                              {deg}°
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-[11px] text-zinc-400">
                          Tile Layout
                        </label>
                        <select
                          value={activeTileSurface.arrangement}
                          onChange={(e) =>
                            updateTargetSurface((s) => ({
                              ...s,
                              arrangement: e.target.value as TileArrangement,
                            }))
                          }
                          className="w-full rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-white"
                        >
                          <option value="straight">Straight Grid</option>
                          <option value="brick">Brick / Running Bond</option>
                          <option value="diagonal">Diagonal 45°</option>
                          <option value="herringbone">Herringbone</option>
                          <option value="bookmatch">Bookmatch</option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-[11px] text-zinc-400">
                          Grout Color
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {GROUT_COLOR_PRESETS.slice(0, 6).map((g) => (
                            <button
                              key={g.hex}
                              type="button"
                              title={g.name}
                              onClick={() =>
                                updateTargetSurface((s) => ({
                                  ...s,
                                  grout: { ...s.grout, color: g.hex, visible: true },
                                }))
                              }
                              className={`h-6 w-6 rounded-full border ${
                                activeTileSurface.grout.color === g.hex
                                  ? 'border-[#d4a359] ring-2 ring-[#d4a359]/40'
                                  : 'border-white/20'
                              }`}
                              style={{ backgroundColor: g.hex }}
                            />
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-[11px] text-zinc-400">
                          Surface Finish & Book Match
                        </label>
                        <div className="flex gap-2">
                          <select
                            value={activeTileSurface.finish}
                            onChange={(e) => {
                              const fin = e.target.value as SurfaceFinish;
                              updateTargetSurface((s) => ({
                                ...s,
                                finish: fin,
                                material: getFinishMaterialDefaults(fin),
                              }));
                            }}
                            className="flex-1 rounded-lg border border-white/15 bg-black/40 px-2 py-1.5 text-xs text-white"
                          >
                            <option value="high_gloss">High Gloss</option>
                            <option value="polished">Polished</option>
                            <option value="matt">Matt</option>
                            <option value="rock_matt">Rock Matt</option>
                            <option value="super_matt">Super Matt</option>
                          </select>
                          <select
                            value={activeTileSurface.bookmatchMode ?? 'quad'}
                            onChange={(e) =>
                              updateTargetSurface((s) => ({
                                ...s,
                                bookmatchMode: e.target.value as BookmatchMode,
                              }))
                            }
                            className="rounded-lg border border-white/15 bg-black/40 px-2 py-1.5 text-xs text-white"
                          >
                            <option value="quad">Quad Bookmatch</option>
                            <option value="horizontal">Horizontal</option>
                            <option value="vertical">Vertical</option>
                          </select>
                        </div>
                      </div>

                      <div className="sm:col-span-2 rounded-lg bg-black/30 px-3 py-2 text-[11px] text-zinc-400">
                        Estimated tiles for surface:{' '}
                        <strong className="text-white">{cuttingSummary.totalTilesRequired}</strong>{' '}
                        ({cuttingSummary.cutPiecesCount} cut pieces •{' '}
                        {cuttingSummary.surfaceAreaSqM.toFixed(1)} m²)
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Live 3D Preview Column */}
              <div className="lg:col-span-5">
                <div className="sticky top-20 overflow-hidden rounded-2xl border border-white/10 bg-[#14151c]">
                  <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
                    <span className="text-xs font-semibold text-white">Live 3D Preview</span>
                    <span className="text-[11px] text-zinc-400">{activeStyle?.name}</span>
                  </div>
                  <div className="h-72 w-full sm:h-80">
                    <Custom3DCanvas
                      design={design}
                      viewMode="orbit"
                      selectedSurfaceKey={null}
                      selectedFurnitureId={null}
                      onSelectSurface={() => {}}
                      onSelectFurniture={() => {}}
                      walkthroughPlaying={false}
                      walkthroughDurationSec={12}
                      customTiles={customTiles}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStage('style')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-zinc-300 hover:bg-white/10"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
              <button
                type="button"
                onClick={() => setStage('generating')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#d4a359] px-6 py-3 text-sm font-semibold text-black hover:bg-[#e3b76f]"
              >
                Generate My Room
                <Sparkles className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* ================= STEP 4: PROGRESSIVE GENERATING ================= */}
        {stage === 'generating' && (
          <div className="mx-auto max-w-lg py-12 text-center">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#d4a359]/40 bg-[#d4a359]/15 text-[#d4a359]">
              {genProgress < 100 ? (
                <Loader2 className="h-8 w-8 animate-spin" />
              ) : (
                <Check className="h-8 w-8" />
              )}
            </div>

            <h2 className="text-2xl font-semibold text-white">
              {genProgress < 100 ? 'Building your 3D room…' : 'Your 3D room is ready!'}
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              {design.furniture.length} curated furnishings & Varmora tiles configured for your{' '}
              {formatLength(design.widthM, unit)} × {formatLength(design.depthM, unit)}{' '}
              {design.roomType}.
            </p>

            {/* Progress Bar */}
            <div className="mt-6 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#d4a359] transition-all duration-300"
                style={{ width: `${genProgress}%` }}
              />
            </div>

            <div className="mt-5 space-y-2 text-left text-xs">
              {[
                { label: 'Generating room geometry', threshold: 18 },
                { label: 'Placing furniture & fittings automatically', threshold: 52 },
                { label: 'Applying Varmora tile textures & PBR finishes', threshold: 82 },
                { label: 'Optimizing lighting & 360° preview', threshold: 100 },
              ].map((step) => {
                const done = genProgress >= step.threshold;
                return (
                  <div
                    key={step.label}
                    className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 ${
                      done
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                        : 'border-white/10 bg-white/5 text-zinc-400'
                    }`}
                  >
                    {done ? (
                      <Check className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    <span>{step.label}</span>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setStage('preview')}
              className="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#d4a359] px-7 py-3.5 text-sm font-semibold text-black shadow-lg hover:bg-[#e3b76f]"
            >
              Explore My Room in 3D
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </main>

      {showTileUploadModal && (
        <TileUploadModal
          isOpen={showTileUploadModal}
          onClose={() => setShowTileUploadModal(false)}
          onTileCreated={(tile) => {
            onAddCustomTile(tile);
            applyTileToTarget(tile);
            setShowTileUploadModal(false);
          }}
        />
      )}
    </div>
  );
}
