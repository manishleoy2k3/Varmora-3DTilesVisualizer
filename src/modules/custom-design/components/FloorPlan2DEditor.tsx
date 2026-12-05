'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Copy,
  DoorOpen,
  Grid,
  Maximize2,
  Move,
  Pentagon,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Trash2,
  Undo2,
  UnfoldHorizontal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getAssetById } from '@/data/assets';
import { resolveFixturePlacement } from '../collision';
import {
  buildWallsFromPolygon,
  computePolygonBounds,
  computeWallGeometry,
  formatLength,
  getDefaultOpeningSpec,
  getEffectiveFloorPolygon,
  snapToGrid,
} from '../roomGeometry';
import {
  CustomDesignConfig,
  CustomEditorTool,
  CustomFurnitureItem,
  CustomOpening,
  CustomWall,
  MeasurementUnit,
  OpeningType,
  Point2D,
} from '../types';

interface FloorPlan2DEditorProps {
  design: CustomDesignConfig;
  activeTool: CustomEditorTool;
  onToolChange: (tool: CustomEditorTool) => void;
  selectedWallId: string | null;
  onSelectWall: (wallId: string | null) => void;
  selectedFurnitureId: string | null;
  onSelectFurniture: (instanceId: string | null) => void;
  selectedOpeningId: string | null;
  onSelectOpening: (openingId: string | null) => void;
  onUpdateDesign: (updater: (prev: CustomDesignConfig) => CustomDesignConfig) => void;
  onDropAssetAt: (assetId: string, x: number, z: number) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onResetRoom: () => void;
}

const SVG_W = 860;
const SVG_H = 580;
const PADDING_PX = 84;

function projectPointToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): { dist: number; alongM: number } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return { dist: Math.hypot(px - x1, py - y1), alongM: 0 };
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  const len = Math.sqrt(lenSq);
  return {
    dist: Math.hypot(px - projX, py - projY),
    alongM: t * len,
  };
}

function toolToOpeningType(tool: CustomEditorTool): OpeningType | null {
  switch (tool) {
    case 'add_door':
      return 'single_door';
    case 'add_double_door':
      return 'double_door';
    case 'add_sliding_door':
      return 'sliding_door';
    case 'add_window':
      return 'window';
    case 'add_full_window':
      return 'floor_to_ceiling_window';
    case 'add_glass_partition':
      return 'glass_partition';
    case 'add_archway':
      return 'open_archway';
    default:
      return null;
  }
}

export function FloorPlan2DEditor({
  design,
  activeTool,
  onToolChange,
  selectedWallId,
  onSelectWall,
  selectedFurnitureId,
  onSelectFurniture,
  selectedOpeningId,
  onSelectOpening,
  onUpdateDesign,
  onDropAssetAt,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onResetRoom,
}: FloorPlan2DEditorProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [drawStart, setDrawStart] = useState<Point2D | null>(null);
  const [polyPoints, setPolyPoints] = useState<Point2D[]>([]);
  const [hoverWorld, setHoverWorld] = useState<Point2D | null>(null);
  const [draggingFurnitureId, setDraggingFurnitureId] = useState<string | null>(null);
  const [draggingOpeningId, setDraggingOpeningId] = useState<string | null>(null);
  const [multiSelectedIds, setMultiSelectedIds] = useState<string[]>([]);

  // CAD Zoom & Pan
  const [zoom, setZoom] = useState(1);
  const [panPx, setPanPx] = useState({ x: 0, y: 0 });
  const [panning, setPanning] = useState(false);
  const panStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  const unit: MeasurementUnit = design.unit ?? 'm';
  const floorPolygon = useMemo(() => getEffectiveFloorPolygon(design), [design]);
  const polyBounds = useMemo(() => computePolygonBounds(floorPolygon), [floorPolygon]);

  const basePxPerMeter = useMemo(() => {
    const availW = SVG_W - PADDING_PX * 2;
    const availH = SVG_H - PADDING_PX * 2;
    return Math.min(
      availW / Math.max(polyBounds.widthM, 2),
      availH / Math.max(polyBounds.depthM, 2)
    );
  }, [polyBounds.widthM, polyBounds.depthM]);

  const pxPerMeter = basePxPerMeter * zoom;

  const toSvgX = useCallback(
    (wx: number) => SVG_W / 2 + panPx.x + wx * pxPerMeter,
    [pxPerMeter, panPx.x]
  );
  const toSvgY = useCallback(
    (wy: number) => SVG_H / 2 + panPx.y + wy * pxPerMeter,
    [pxPerMeter, panPx.y]
  );

  const clientToWorld = useCallback(
    (clientX: number, clientY: number): Point2D => {
      const svg = svgRef.current;
      if (!svg) return { x: 0, y: 0 };
      const rect = svg.getBoundingClientRect();
      const sx = ((clientX - rect.left) / rect.width) * SVG_W;
      const sy = ((clientY - rect.top) / rect.height) * SVG_H;
      return {
        x: (sx - SVG_W / 2 - panPx.x) / pxPerMeter,
        y: (sy - SVG_H / 2 - panPx.y) / pxPerMeter,
      };
    },
    [pxPerMeter, panPx.x, panPx.y]
  );

  const findNearestWall = useCallback(
    (wx: number, wy: number): { wall: CustomWall; alongM: number; dist: number } | null => {
      let best: { wall: CustomWall; alongM: number; dist: number } | null = null;
      for (const wall of design.walls) {
        const res = projectPointToSegment(wx, wy, wall.x1, wall.y1, wall.x2, wall.y2);
        if (!best || res.dist < best.dist) {
          best = { wall, alongM: res.alongM, dist: res.dist };
        }
      }
      return best;
    },
    [design.walls]
  );

  const commitPolygonRoom = (pts: Point2D[]) => {
    if (pts.length < 3) return;
    const bounds = computePolygonBounds(pts);
    const centerX = (bounds.minX + bounds.maxX) / 2;
    const centerY = (bounds.minY + bounds.maxY) / 2;
    const centered = pts.map((p) => ({
      x: snapToGrid(p.x - centerX, 0.05),
      y: snapToGrid(p.y - centerY, 0.05),
    }));
    const newWalls = buildWallsFromPolygon(
      centered,
      design.heightM,
      design.walls[0]?.surfaceConfig.tileId
    );
    onUpdateDesign((prev) => ({
      ...prev,
      roomShape: 'polygon',
      widthM: Number(bounds.widthM.toFixed(2)),
      depthM: Number(bounds.depthM.toFixed(2)),
      floorPolygon: centered,
      walls: newWalls,
      openings: [],
      updatedAt: new Date().toISOString(),
    }));
    setPolyPoints([]);
    onToolChange('select');
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      setPanning(true);
      panStartRef.current = { x: e.clientX, y: e.clientY, panX: panPx.x, panY: panPx.y };
      return;
    }

    const world = clientToWorld(e.clientX, e.clientY);
    const sx = snapToGrid(world.x, 0.05);
    const sy = snapToGrid(world.y, 0.05);

    if (activeTool === 'draw_polygon') {
      if (polyPoints.length >= 3) {
        const first = polyPoints[0];
        if (Math.hypot(sx - first.x, sy - first.y) < 0.25) {
          commitPolygonRoom(polyPoints);
          return;
        }
      }
      setPolyPoints((prev) => [...prev, { x: sx, y: sy }]);
      return;
    }

    if (activeTool === 'draw_wall') {
      if (!drawStart) {
        setDrawStart({ x: sx, y: sy });
      } else {
        const len = Math.hypot(sx - drawStart.x, sy - drawStart.y);
        if (len >= 0.3) {
          const newWall: CustomWall = {
            id: `partition-${Date.now().toString(36)}`,
            label: `Partition ${design.walls.filter((w) => w.isPartition).length + 1}`,
            x1: drawStart.x,
            y1: drawStart.y,
            x2: sx,
            y2: sy,
            thicknessM: 0.12,
            heightM: design.heightM,
            isPartition: true,
            surfaceConfig: { ...design.walls[0].surfaceConfig },
          };
          onUpdateDesign((prev) => ({
            ...prev,
            walls: [...prev.walls, newWall],
            updatedAt: new Date().toISOString(),
          }));
          onSelectWall(newWall.id);
        }
        setDrawStart(null);
        onToolChange('select');
      }
      return;
    }

    const opType = toolToOpeningType(activeTool);
    if (opType) {
      const hit = findNearestWall(world.x, world.y);
      if (hit && hit.dist < 0.5) {
        const wallLen = computeWallGeometry(hit.wall).lengthM;
        const spec = getDefaultOpeningSpec(opType);
        const opWidth = Math.min(spec.widthM, Math.max(0.5, wallLen - 0.2));
        if (wallLen >= opWidth + 0.1) {
          const clampedOffset = Math.min(
            Math.max(opWidth / 2 + 0.06, snapToGrid(hit.alongM, 0.05)),
            wallLen - opWidth / 2 - 0.06
          );
          const newOpening: CustomOpening = {
            id: `${opType}-${Date.now().toString(36)}`,
            type: opType,
            wallId: hit.wall.id,
            offsetAlongWallM: Number(clampedOffset.toFixed(2)),
            widthM: opWidth,
            heightM: Math.min(spec.heightM, hit.wall.heightM - 0.05),
            sillHeightM: spec.sillHeightM,
            swingDirection: 'inward',
            openingDirection: 'inward_left',
          };
          onUpdateDesign((prev) => ({
            ...prev,
            openings: [...prev.openings, newOpening],
            updatedAt: new Date().toISOString(),
          }));
          onSelectOpening(newOpening.id);
          onToolChange('select');
        }
      }
      return;
    }

    onSelectFurniture(null);
    onSelectOpening(null);
    onSelectWall(null);
    setMultiSelectedIds([]);
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (panning) {
      const dx = e.clientX - panStartRef.current.x;
      const dy = e.clientY - panStartRef.current.y;
      setPanPx({ x: panStartRef.current.panX + dx, y: panStartRef.current.panY + dy });
      return;
    }

    const world = clientToWorld(e.clientX, e.clientY);
    const sx = snapToGrid(world.x, 0.05);
    const sy = snapToGrid(world.y, 0.05);
    setHoverWorld({ x: sx, y: sy });

    if (draggingFurnitureId) {
      const target = design.furniture.find((f) => f.instanceId === draggingFurnitureId);
      if (target) {
        const res = resolveFixturePlacement(
          sx,
          sy,
          target.assetId,
          target.scale,
          design,
          target.instanceId
        );
        onUpdateDesign((prev) => ({
          ...prev,
          furniture: prev.furniture.map((f) =>
            f.instanceId === draggingFurnitureId ? { ...f, x: res.x, z: res.z } : f
          ),
          updatedAt: new Date().toISOString(),
        }));
      }
    } else if (draggingOpeningId) {
      const op = design.openings.find((o) => o.id === draggingOpeningId);
      const wall = op ? design.walls.find((w) => w.id === op.wallId) : undefined;
      if (op && wall) {
        const res = projectPointToSegment(world.x, world.y, wall.x1, wall.y1, wall.x2, wall.y2);
        const wallLen = computeWallGeometry(wall).lengthM;
        const clampedOffset = Math.min(
          Math.max(op.widthM / 2 + 0.05, snapToGrid(res.alongM, 0.05)),
          wallLen - op.widthM / 2 - 0.05
        );
        onUpdateDesign((prev) => ({
          ...prev,
          openings: prev.openings.map((o) =>
            o.id === draggingOpeningId ? { ...o, offsetAlongWallM: clampedOffset } : o
          ),
          updatedAt: new Date().toISOString(),
        }));
      }
    }
  };

  const handleSvgPointerUp = () => {
    setPanning(false);
    setDraggingFurnitureId(null);
    setDraggingOpeningId(null);
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.08 : 0.92;
    setZoom((z) => Math.max(0.45, Math.min(3.2, Number((z * factor).toFixed(2)))));
  };

  const handleDrop = (e: React.DragEvent<SVGSVGElement>) => {
    e.preventDefault();
    const assetId = e.dataTransfer.getData('application/x-varmora-asset');
    if (!assetId) return;
    const world = clientToWorld(e.clientX, e.clientY);
    const x = Math.max(polyBounds.minX + 0.25, Math.min(polyBounds.maxX - 0.25, snapToGrid(world.x, 0.05)));
    const z = Math.max(polyBounds.minY + 0.25, Math.min(polyBounds.maxY - 0.25, snapToGrid(world.y, 0.05)));
    onDropAssetAt(assetId, x, z);
  };

  const selectedFurniture = design.furniture.find((f) => f.instanceId === selectedFurnitureId);
  const selectedOpening = design.openings.find((o) => o.id === selectedOpeningId);
  const selectedWall = design.walls.find((w) => w.id === selectedWallId);

  const duplicateSelected = () => {
    if (!selectedFurniture) return;
    const copy: CustomFurnitureItem = {
      ...selectedFurniture,
      instanceId: `inst-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      x: Number((selectedFurniture.x + 0.35).toFixed(2)),
      z: Number((selectedFurniture.z + 0.35).toFixed(2)),
    };
    onUpdateDesign((prev) => ({
      ...prev,
      furniture: [...prev.furniture, copy],
      updatedAt: new Date().toISOString(),
    }));
    onSelectFurniture(copy.instanceId);
  };

  const rotateSelectedFurniture = (deltaDeg: number) => {
    if (!selectedFurniture) return;
    onUpdateDesign((prev) => ({
      ...prev,
      furniture: prev.furniture.map((f) =>
        f.instanceId === selectedFurniture.instanceId
          ? { ...f, rotationYDeg: (f.rotationYDeg + deltaDeg + 360) % 360 }
          : f
      ),
      updatedAt: new Date().toISOString(),
    }));
  };

  const deleteSelected = () => {
    if (multiSelectedIds.length > 1) {
      const set = new Set(multiSelectedIds);
      onUpdateDesign((prev) => ({
        ...prev,
        furniture: prev.furniture.filter((f) => !set.has(f.instanceId)),
        updatedAt: new Date().toISOString(),
      }));
      setMultiSelectedIds([]);
      onSelectFurniture(null);
      return;
    }
    if (selectedFurnitureId) {
      onUpdateDesign((prev) => ({
        ...prev,
        furniture: prev.furniture.filter((f) => f.instanceId !== selectedFurnitureId),
        updatedAt: new Date().toISOString(),
      }));
      onSelectFurniture(null);
    } else if (selectedOpeningId) {
      onUpdateDesign((prev) => ({
        ...prev,
        openings: prev.openings.filter((o) => o.id !== selectedOpeningId),
        updatedAt: new Date().toISOString(),
      }));
      onSelectOpening(null);
    } else if (selectedWallId) {
      const target = design.walls.find((w) => w.id === selectedWallId);
      if (target?.isPartition) {
        onUpdateDesign((prev) => ({
          ...prev,
          walls: prev.walls.filter((w) => w.id !== selectedWallId),
          openings: prev.openings.filter((o) => o.wallId !== selectedWallId),
          updatedAt: new Date().toISOString(),
        }));
        onSelectWall(null);
      }
    }
  };

  const gridLinesX: number[] = [];
  const gridLinesY: number[] = [];
  const gMinX = Math.floor(polyBounds.minX) - 2;
  const gMaxX = Math.ceil(polyBounds.maxX) + 2;
  const gMinY = Math.floor(polyBounds.minY) - 2;
  const gMaxY = Math.ceil(polyBounds.maxY) + 2;
  for (let gx = gMinX; gx <= gMaxX; gx += 0.5) gridLinesX.push(gx);
  for (let gy = gMinY; gy <= gMaxY; gy += 0.5) gridLinesY.push(gy);

  const polygonPointsAttr = floorPolygon
    .map((p) => `${toSvgX(p.x)},${toSvgY(p.y)}`)
    .join(' ');

  return (
    <div className="flex h-full flex-col bg-[#0e0f13]">
      {/* Top CAD Drawing Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#15161c] px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: 'select' as const, label: 'Select', icon: Move },
            { id: 'draw_wall' as const, label: 'Partition', icon: Plus },
            { id: 'draw_polygon' as const, label: 'Polygon', icon: Pentagon },
            { id: 'add_door' as const, label: 'Door', icon: DoorOpen },
            { id: 'add_double_door' as const, label: '2x Door', icon: DoorOpen },
            { id: 'add_sliding_door' as const, label: 'Sliding', icon: DoorOpen },
            { id: 'add_window' as const, label: 'Window', icon: UnfoldHorizontal },
            { id: 'add_full_window' as const, label: 'Full Win', icon: UnfoldHorizontal },
            { id: 'add_glass_partition' as const, label: 'Glass', icon: UnfoldHorizontal },
          ].map((tool) => {
            const Icon = tool.icon;
            const active = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => {
                  setDrawStart(null);
                  setPolyPoints([]);
                  onToolChange(tool.id);
                }}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition ${
                  active
                    ? 'bg-[#d4a359] text-black'
                    : 'border border-white/10 bg-black/30 text-zinc-300 hover:bg-white/10'
                }`}
              >
                <Icon className="h-3 w-3" />
                {tool.label}
              </button>
            );
          })}
        </div>

        {/* Selected item quick actions */}
        <div className="flex items-center gap-1.5">
          {selectedFurniture && (
            <>
              <button
                type="button"
                onClick={() => rotateSelectedFurniture(45)}
                className="inline-flex items-center gap-1 rounded border border-white/15 bg-black/40 px-2 py-1 text-[11px] text-zinc-200 hover:bg-white/10"
              >
                <RotateCw className="h-3 w-3" />
                +45°
              </button>
              <button
                type="button"
                onClick={duplicateSelected}
                className="inline-flex items-center gap-1 rounded border border-white/15 bg-black/40 px-2 py-1 text-[11px] text-zinc-200 hover:bg-white/10"
              >
                <Copy className="h-3 w-3" />
                Duplicate
              </button>
            </>
          )}
          {(selectedFurniture || selectedOpening || selectedWall?.isPartition || multiSelectedIds.length > 0) && (
            <button
              type="button"
              onClick={deleteSelected}
              className="inline-flex items-center gap-1 rounded border border-red-500/30 bg-red-500/15 px-2 py-1 text-[11px] text-red-200 hover:bg-red-500/25"
            >
              <Trash2 className="h-3 w-3" />
              Delete
            </button>
          )}
        </div>
      </div>

      {/* Tool instruction banner */}
      {activeTool !== 'select' && (
        <div className="flex items-center justify-between border-b border-[#d4a359]/30 bg-[#d4a359]/10 px-4 py-1 text-[11px] text-[#f3d19c]">
          <span>
            {activeTool === 'draw_wall' &&
              (drawStart
                ? 'Click end point to finish partition wall.'
                : 'Click start point inside room to draw a partition wall.')}
            {activeTool === 'draw_polygon' &&
              `Click vertices to draw custom room polygon (${polyPoints.length} placed). Click near start point to close.`}
            {toolToOpeningType(activeTool) &&
              'Click any wall to place the selected door, window, or glass partition.'}
          </span>
          {activeTool === 'draw_polygon' && polyPoints.length >= 3 && (
            <button
              type="button"
              onClick={() => commitPolygonRoom(polyPoints)}
              className="rounded bg-[#d4a359] px-2 py-0.5 text-[10px] font-semibold text-black"
            >
              Close Polygon
            </button>
          )}
        </div>
      )}

      {/* Interactive CAD SVG Viewport */}
      <div className="relative flex-1 overflow-hidden p-2">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="h-full w-full touch-none select-none rounded-xl border border-white/10 bg-[#121318]"
          onPointerDown={handleSvgPointerDown}
          onPointerMove={handleSvgPointerMove}
          onPointerUp={handleSvgPointerUp}
          onWheel={handleWheel}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          {/* Grid */}
          {gridLinesX.map((gx) => (
            <line
              key={`gx-${gx}`}
              x1={toSvgX(gx)}
              y1={0}
              x2={toSvgX(gx)}
              y2={SVG_H}
              stroke={gx === 0 ? 'rgba(212,163,89,0.2)' : 'rgba(255,255,255,0.045)'}
              strokeWidth={1}
            />
          ))}
          {gridLinesY.map((gy) => (
            <line
              key={`gy-${gy}`}
              x1={0}
              y1={toSvgY(gy)}
              x2={SVG_W}
              y2={toSvgY(gy)}
              stroke={gy === 0 ? 'rgba(212,163,89,0.2)' : 'rgba(255,255,255,0.045)'}
              strokeWidth={1}
            />
          ))}

          {/* Floor Polygon Footprint */}
          <polygon
            points={polygonPointsAttr}
            fill="#1c1e26"
            stroke="#3f4252"
            strokeWidth={1.5}
          />

          {/* Overall Room Bounding Dimension Callouts */}
          <g className="text-[11px] font-semibold" fill="#d4a359">
            <line
              x1={toSvgX(polyBounds.minX)}
              y1={toSvgY(polyBounds.minY) - 24}
              x2={toSvgX(polyBounds.maxX)}
              y2={toSvgY(polyBounds.minY) - 24}
              stroke="#d4a359"
              strokeWidth={1.5}
            />
            <text
              x={(toSvgX(polyBounds.minX) + toSvgX(polyBounds.maxX)) / 2}
              y={toSvgY(polyBounds.minY) - 31}
              textAnchor="middle"
            >
              {formatLength(polyBounds.widthM, unit)}
            </text>

            <line
              x1={toSvgX(polyBounds.minX) - 24}
              y1={toSvgY(polyBounds.minY)}
              x2={toSvgX(polyBounds.minX) - 24}
              y2={toSvgY(polyBounds.maxY)}
              stroke="#d4a359"
              strokeWidth={1.5}
            />
            <text
              x={toSvgX(polyBounds.minX) - 34}
              y={(toSvgY(polyBounds.minY) + toSvgY(polyBounds.maxY)) / 2}
              textAnchor="middle"
              transform={`rotate(-90 ${toSvgX(polyBounds.minX) - 34} ${(toSvgY(polyBounds.minY) + toSvgY(polyBounds.maxY)) / 2})`}
            >
              {formatLength(polyBounds.depthM, unit)}
            </text>
          </g>

          {/* Walls & Partitions */}
          {design.walls.map((wall) => {
            const isSel = wall.id === selectedWallId;
            return (
              <g
                key={wall.id}
                onPointerDown={(e) => {
                  if (activeTool !== 'select') return;
                  e.stopPropagation();
                  onSelectWall(wall.id);
                  onSelectFurniture(null);
                  onSelectOpening(null);
                }}
                className="cursor-pointer"
              >
                <line
                  x1={toSvgX(wall.x1)}
                  y1={toSvgY(wall.y1)}
                  x2={toSvgX(wall.x2)}
                  y2={toSvgY(wall.y2)}
                  stroke={isSel ? '#d4a359' : wall.isPartition ? '#94a3b8' : '#e4e4e7'}
                  strokeWidth={Math.max(5, wall.thicknessM * pxPerMeter)}
                  strokeLinecap="square"
                />
              </g>
            );
          })}

          {/* Wall Drawing Preview */}
          {drawStart && hoverWorld && (
            <line
              x1={toSvgX(drawStart.x)}
              y1={toSvgY(drawStart.y)}
              x2={toSvgX(hoverWorld.x)}
              y2={toSvgY(hoverWorld.y)}
              stroke="#d4a359"
              strokeDasharray="6 4"
              strokeWidth={4}
            />
          )}

          {/* Custom Polygon Drawing Preview */}
          {polyPoints.length > 0 && (
            <g>
              <polyline
                points={[
                  ...polyPoints.map((p) => `${toSvgX(p.x)},${toSvgY(p.y)}`),
                  ...(hoverWorld ? [`${toSvgX(hoverWorld.x)},${toSvgY(hoverWorld.y)}`] : []),
                ].join(' ')}
                fill="none"
                stroke="#38bdf8"
                strokeDasharray="5 4"
                strokeWidth={2.5}
              />
              {polyPoints.map((p, i) => (
                <circle
                  key={i}
                  cx={toSvgX(p.x)}
                  cy={toSvgY(p.y)}
                  r={i === 0 ? 6 : 4}
                  fill={i === 0 ? '#d4a359' : '#38bdf8'}
                />
              ))}
            </g>
          )}

          {/* Openings (Doors, Windows, Partitions, Archways) */}
          {design.openings.map((op) => {
            const wall = design.walls.find((w) => w.id === op.wallId);
            if (!wall) return null;
            const { lengthM, angleRad } = computeWallGeometry(wall);
            const t = op.offsetAlongWallM / lengthM;
            const cx = wall.x1 + (wall.x2 - wall.x1) * t;
            const cy = wall.y1 + (wall.y2 - wall.y1) * t;
            const deg = (angleRad * 180) / Math.PI;
            const wPx = op.widthM * pxPerMeter;
            const isSel = op.id === selectedOpeningId;
            const isDoor = op.type === 'door' || op.type === 'single_door';
            const isDouble = op.type === 'double_door';

            return (
              <g
                key={op.id}
                transform={`translate(${toSvgX(cx)}, ${toSvgY(cy)}) rotate(${deg})`}
                onPointerDown={(e) => {
                  if (activeTool !== 'select') return;
                  e.stopPropagation();
                  onSelectOpening(op.id);
                  onSelectFurniture(null);
                  onSelectWall(null);
                  setDraggingOpeningId(op.id);
                }}
                className="cursor-grab active:cursor-grabbing"
              >
                <rect
                  x={-wPx / 2}
                  y={-5}
                  width={wPx}
                  height={10}
                  fill="#121318"
                  stroke={isSel ? '#d4a359' : isDoor || isDouble ? '#38bdf8' : '#34d399'}
                  strokeWidth={2}
                />
                {isDoor && (
                  <>
                    <line x1={-wPx / 2} y1={0} x2={-wPx / 2} y2={wPx * 0.85} stroke="#38bdf8" strokeWidth={2} />
                    <path
                      d={`M ${-wPx / 2} ${wPx * 0.85} A ${wPx * 0.85} ${wPx * 0.85} 0 0 0 ${wPx / 2} 0`}
                      fill="none"
                      stroke="#38bdf8"
                      strokeDasharray="3 3"
                      strokeWidth={1.2}
                    />
                  </>
                )}
                {isDouble && (
                  <>
                    <line x1={-wPx / 2} y1={0} x2={-wPx / 2} y2={wPx * 0.42} stroke="#38bdf8" strokeWidth={2} />
                    <line x1={wPx / 2} y1={0} x2={wPx / 2} y2={wPx * 0.42} stroke="#38bdf8" strokeWidth={2} />
                  </>
                )}
                {!isDoor && !isDouble && (
                  <line x1={-wPx / 2} y1={0} x2={wPx / 2} y2={0} stroke="#34d399" strokeWidth={3} />
                )}
              </g>
            );
          })}

          {/* Placed Furniture & Sanitaryware */}
          {design.furniture.map((item: CustomFurnitureItem) => {
            const meta = getAssetById(item.assetId);
            const wM = (meta?.width ?? 0.8) * item.scale;
            const dM = (meta?.depth ?? 0.6) * item.scale;
            const wPx = Math.max(18, wM * pxPerMeter);
            const dPx = Math.max(18, dM * pxPerMeter);
            const isSel =
              item.instanceId === selectedFurnitureId || multiSelectedIds.includes(item.instanceId);

            return (
              <g
                key={item.instanceId}
                transform={`translate(${toSvgX(item.x)}, ${toSvgY(item.z)}) rotate(${item.rotationYDeg})`}
                onPointerDown={(e) => {
                  if (activeTool !== 'select') return;
                  e.stopPropagation();
                  if (e.shiftKey) {
                    setMultiSelectedIds((prev) =>
                      prev.includes(item.instanceId)
                        ? prev.filter((id) => id !== item.instanceId)
                        : [...prev, item.instanceId]
                    );
                  } else {
                    setMultiSelectedIds([]);
                  }
                  onSelectFurniture(item.instanceId);
                  onSelectOpening(null);
                  onSelectWall(null);
                  setDraggingFurnitureId(item.instanceId);
                }}
                className="cursor-grab active:cursor-grabbing"
              >
                <rect
                  x={-wPx / 2}
                  y={-dPx / 2}
                  width={wPx}
                  height={dPx}
                  rx={4}
                  fill={isSel ? 'rgba(212,163,89,0.28)' : 'rgba(148,163,184,0.22)'}
                  stroke={isSel ? '#d4a359' : '#94a3b8'}
                  strokeWidth={isSel ? 2 : 1.2}
                />
                <line x1={0} y1={dPx / 2 - 4} x2={0} y2={dPx / 2 + 3} stroke="#d4a359" strokeWidth={2} />
                <text
                  x={0}
                  y={3}
                  textAnchor="middle"
                  fill="#f4f4f5"
                  fontSize={10}
                  fontWeight={600}
                  pointerEvents="none"
                >
                  {item.label.slice(0, 14)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Bottom CAD Status Bar: Unit Toggle, Zoom, Undo/Redo, Reset */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#15161c] px-3 py-1.5 text-[11px] text-zinc-300">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onUpdateDesign((prev) => ({
                ...prev,
                unit: unit === 'm' ? 'ft' : 'm',
              }))
            }
            className="rounded border border-white/15 bg-black/40 px-2 py-0.5 font-medium text-zinc-200 hover:bg-white/10"
          >
            Unit: {unit === 'm' ? 'Metric (m)' : 'Imperial (ft)'}
          </button>
          <span className="hidden items-center gap-1 text-zinc-500 sm:inline-flex">
            <Grid className="h-3 w-3" />
            Snap 0.05m • Alt+Drag to Pan
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            title="Undo"
            className="rounded border border-white/10 bg-black/40 p-1 text-zinc-300 hover:bg-white/10 disabled:opacity-35"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            title="Redo"
            className="rounded border border-white/10 bg-black/40 p-1 text-zinc-300 hover:bg-white/10 disabled:opacity-35"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <div className="mx-1 h-4 w-px bg-white/10" />
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.15).toFixed(2))))}
            title="Zoom Out"
            className="rounded border border-white/10 bg-black/40 p-1 text-zinc-300 hover:bg-white/10"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="w-11 text-center font-mono text-[10px]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3.2, Number((z + 0.15).toFixed(2))))}
            title="Zoom In"
            className="rounded border border-white/10 bg-black/40 p-1 text-zinc-300 hover:bg-white/10"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setPanPx({ x: 0, y: 0 });
            }}
            title="Fit View"
            className="rounded border border-white/10 bg-black/40 p-1 text-zinc-300 hover:bg-white/10"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
          <div className="mx-1 h-4 w-px bg-white/10" />
          <button
            type="button"
            onClick={onResetRoom}
            title="Reset Room"
            className="inline-flex items-center gap-1 rounded border border-white/10 bg-black/40 px-2 py-0.5 text-zinc-300 hover:bg-white/10"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
