'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { DoorOpen, Grid, Move, Plus, RotateCw, Trash2, UnfoldHorizontal } from 'lucide-react';
import { getAssetById } from '@/data/assets';
import { computeWallGeometry, snapToGrid } from '../roomGeometry';
import {
  CustomDesignConfig,
  CustomEditorTool,
  CustomFurnitureItem,
  CustomOpening,
  CustomWall,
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
}

const SVG_W = 820;
const SVG_H = 560;
const PADDING_PX = 76;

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
}: FloorPlan2DEditorProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);
  const [hoverWorld, setHoverWorld] = useState<{ x: number; y: number } | null>(null);
  const [draggingFurnitureId, setDraggingFurnitureId] = useState<string | null>(null);
  const [draggingOpeningId, setDraggingOpeningId] = useState<string | null>(null);

  const pxPerMeter = useMemo(() => {
    const availW = SVG_W - PADDING_PX * 2;
    const availH = SVG_H - PADDING_PX * 2;
    return Math.min(availW / Math.max(design.widthM, 2), availH / Math.max(design.depthM, 2));
  }, [design.widthM, design.depthM]);

  const toSvgX = useCallback((wx: number) => SVG_W / 2 + wx * pxPerMeter, [pxPerMeter]);
  const toSvgY = useCallback((wy: number) => SVG_H / 2 + wy * pxPerMeter, [pxPerMeter]);

  const clientToWorld = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } => {
      const svg = svgRef.current;
      if (!svg) return { x: 0, y: 0 };
      const rect = svg.getBoundingClientRect();
      const sx = ((clientX - rect.left) / rect.width) * SVG_W;
      const sy = ((clientY - rect.top) / rect.height) * SVG_H;
      return {
        x: (sx - SVG_W / 2) / pxPerMeter,
        y: (sy - SVG_H / 2) / pxPerMeter,
      };
    },
    [pxPerMeter]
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

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const world = clientToWorld(e.clientX, e.clientY);
    const sx = snapToGrid(world.x, 0.05);
    const sy = snapToGrid(world.y, 0.05);

    if (activeTool === 'draw_wall') {
      if (!drawStart) {
        setDrawStart({ x: sx, y: sy });
      } else {
        const len = Math.hypot(sx - drawStart.x, sy - drawStart.y);
        if (len >= 0.35) {
          const newWall: CustomWall = {
            id: `partition-${Date.now().toString(36)}`,
            label: `Partition Wall ${design.walls.filter((w) => w.isPartition).length + 1}`,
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

    if (activeTool === 'add_door' || activeTool === 'add_window') {
      const hit = findNearestWall(world.x, world.y);
      if (hit && hit.dist < 0.45) {
        const wallLen = computeWallGeometry(hit.wall).lengthM;
        const opWidth = activeTool === 'add_door' ? 0.9 : 1.2;
        if (wallLen >= opWidth + 0.15) {
          const clampedOffset = Math.min(
            Math.max(opWidth / 2 + 0.08, hit.alongM),
            wallLen - opWidth / 2 - 0.08
          );
          const newOpening: CustomOpening = {
            id: `${activeTool === 'add_door' ? 'door' : 'window'}-${Date.now().toString(36)}`,
            type: activeTool === 'add_door' ? 'door' : 'window',
            wallId: hit.wall.id,
            offsetAlongWallM: Number(clampedOffset.toFixed(2)),
            widthM: opWidth,
            heightM: activeTool === 'add_door' ? 2.1 : 1.1,
            sillHeightM: activeTool === 'add_door' ? 0 : 1.0,
            swingDirection: 'inward',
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

    // Clear selection if clicking empty floor
    onSelectFurniture(null);
    onSelectOpening(null);
    onSelectWall(null);
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const world = clientToWorld(e.clientX, e.clientY);
    const sx = snapToGrid(world.x, 0.05);
    const sy = snapToGrid(world.y, 0.05);
    setHoverWorld({ x: sx, y: sy });

    if (draggingFurnitureId) {
      const halfW = design.widthM / 2 - 0.15;
      const halfD = design.depthM / 2 - 0.15;
      const clampedX = Math.max(-halfW, Math.min(halfW, sx));
      const clampedZ = Math.max(-halfD, Math.min(halfD, sy));
      onUpdateDesign((prev) => ({
        ...prev,
        furniture: prev.furniture.map((f) =>
          f.instanceId === draggingFurnitureId ? { ...f, x: clampedX, z: clampedZ } : f
        ),
        updatedAt: new Date().toISOString(),
      }));
    } else if (draggingOpeningId) {
      const op = design.openings.find((o) => o.id === draggingOpeningId);
      const wall = op ? design.walls.find((w) => w.id === op.wallId) : undefined;
      if (op && wall) {
        const res = projectPointToSegment(world.x, world.y, wall.x1, wall.y1, wall.x2, wall.y2);
        const wallLen = computeWallGeometry(wall).lengthM;
        const clampedOffset = Math.min(
          Math.max(op.widthM / 2 + 0.06, snapToGrid(res.alongM, 0.05)),
          wallLen - op.widthM / 2 - 0.06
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
    setDraggingFurnitureId(null);
    setDraggingOpeningId(null);
  };

  const handleDrop = (e: React.DragEvent<SVGSVGElement>) => {
    e.preventDefault();
    const assetId = e.dataTransfer.getData('application/x-varmora-asset');
    if (!assetId) return;
    const world = clientToWorld(e.clientX, e.clientY);
    const halfW = design.widthM / 2 - 0.25;
    const halfD = design.depthM / 2 - 0.25;
    const x = Math.max(-halfW, Math.min(halfW, snapToGrid(world.x, 0.05)));
    const z = Math.max(-halfD, Math.min(halfD, snapToGrid(world.y, 0.05)));
    onDropAssetAt(assetId, x, z);
  };

  const selectedFurniture = design.furniture.find((f) => f.instanceId === selectedFurnitureId);
  const selectedOpening = design.openings.find((o) => o.id === selectedOpeningId);
  const selectedWall = design.walls.find((w) => w.id === selectedWallId);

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
  const halfW = design.widthM / 2;
  const halfD = design.depthM / 2;
  for (let gx = -Math.ceil(halfW); gx <= Math.ceil(halfW); gx += 0.5) {
    gridLinesX.push(gx);
  }
  for (let gy = -Math.ceil(halfD); gy <= Math.ceil(halfD); gy += 0.5) {
    gridLinesY.push(gy);
  }

  return (
    <div className="flex h-full flex-col bg-[#0f1014]">
      {/* 2D Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#15161c] px-4 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'select' as const, label: 'Select / Move', icon: Move },
            { id: 'draw_wall' as const, label: 'Partition Wall', icon: Plus },
            { id: 'add_door' as const, label: 'Add Door', icon: DoorOpen },
            { id: 'add_window' as const, label: 'Add Window', icon: UnfoldHorizontal },
          ].map((tool) => {
            const Icon = tool.icon;
            const active = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => {
                  setDrawStart(null);
                  onToolChange(tool.id);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium transition ${
                  active
                    ? 'bg-[#d4a359] text-black'
                    : 'border border-white/10 bg-black/30 text-zinc-300 hover:bg-white/10'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tool.label}
              </button>
            );
          })}
        </div>

        {/* Selected item quick actions */}
        <div className="flex items-center gap-2">
          {selectedFurniture && (
            <>
              <span className="text-[11px] text-zinc-400">
                {selectedFurniture.label} ({selectedFurniture.rotationYDeg}°)
              </span>
              <button
                type="button"
                onClick={() => rotateSelectedFurniture(45)}
                className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-black/40 px-2 py-1 text-[11px] text-zinc-200 hover:bg-white/10"
              >
                <RotateCw className="h-3 w-3" />
                +45°
              </button>
              <button
                type="button"
                onClick={() => rotateSelectedFurniture(90)}
                className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-black/40 px-2 py-1 text-[11px] text-zinc-200 hover:bg-white/10"
              >
                +90°
              </button>
              <button
                type="button"
                onClick={deleteSelected}
                className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-red-500/15 px-2 py-1 text-[11px] text-red-200 hover:bg-red-500/25"
              >
                <Trash2 className="h-3 w-3" />
                Remove
              </button>
            </>
          )}
          {selectedOpening && (
            <button
              type="button"
              onClick={deleteSelected}
              className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-red-500/15 px-2 py-1 text-[11px] text-red-200 hover:bg-red-500/25"
            >
              <Trash2 className="h-3 w-3" />
              Remove {selectedOpening.type}
            </button>
          )}
          {selectedWall?.isPartition && (
            <button
              type="button"
              onClick={deleteSelected}
              className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-red-500/15 px-2 py-1 text-[11px] text-red-200 hover:bg-red-500/25"
            >
              <Trash2 className="h-3 w-3" />
              Delete Partition
            </button>
          )}
          <span className="hidden items-center gap-1 text-[11px] text-zinc-500 sm:inline-flex">
            <Grid className="h-3 w-3" />
            Snap 0.05m
          </span>
        </div>
      </div>

      {/* Helper banner for active drawing tool */}
      {activeTool !== 'select' && (
        <div className="border-b border-[#d4a359]/30 bg-[#d4a359]/10 px-4 py-1.5 text-[11px] text-[#f3d19c]">
          {activeTool === 'draw_wall' &&
            (drawStart
              ? 'Click the end point of the partition wall.'
              : 'Click the start point inside the room to draw a partition wall.')}
          {activeTool === 'add_door' && 'Click any wall to place a 0.90 m door.'}
          {activeTool === 'add_window' && 'Click any wall to place a 1.20 m window.'}
        </div>
      )}

      {/* Interactive SVG Canvas */}
      <div className="relative flex-1 overflow-hidden p-2">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="h-full w-full touch-none select-none rounded-xl border border-white/10 bg-[#13141a]"
          onPointerDown={handleSvgPointerDown}
          onPointerMove={handleSvgPointerMove}
          onPointerUp={handleSvgPointerUp}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          {/* Room Floor Footprint */}
          <rect
            x={toSvgX(-halfW)}
            y={toSvgY(-halfD)}
            width={design.widthM * pxPerMeter}
            height={design.depthM * pxPerMeter}
            fill="#1c1e26"
            stroke="#3f4252"
            strokeWidth={1}
          />

          {/* 0.5m Grid Lines */}
          {gridLinesX.map((gx) => (
            <line
              key={`gx-${gx}`}
              x1={toSvgX(gx)}
              y1={toSvgY(-halfD)}
              x2={toSvgX(gx)}
              y2={toSvgY(halfD)}
              stroke={gx === 0 ? 'rgba(212,163,89,0.18)' : 'rgba(255,255,255,0.05)'}
              strokeWidth={1}
            />
          ))}
          {gridLinesY.map((gy) => (
            <line
              key={`gy-${gy}`}
              x1={toSvgX(-halfW)}
              y1={toSvgY(gy)}
              x2={toSvgX(halfW)}
              y2={toSvgY(gy)}
              stroke={gy === 0 ? 'rgba(212,163,89,0.18)' : 'rgba(255,255,255,0.05)'}
              strokeWidth={1}
            />
          ))}

          {/* Dimension Callouts */}
          <g className="text-[12px] font-medium" fill="#d4a359">
            <line
              x1={toSvgX(-halfW)}
              y1={toSvgY(-halfD) - 24}
              x2={toSvgX(halfW)}
              y2={toSvgY(-halfD) - 24}
              stroke="#d4a359"
              strokeWidth={1.5}
            />
            <text x={SVG_W / 2} y={toSvgY(-halfD) - 32} textAnchor="middle">
              {design.widthM.toFixed(2)} m
            </text>

            <line
              x1={toSvgX(-halfW) - 24}
              y1={toSvgY(-halfD)}
              x2={toSvgX(-halfW) - 24}
              y2={toSvgY(halfD)}
              stroke="#d4a359"
              strokeWidth={1.5}
            />
            <text
              x={toSvgX(-halfW) - 34}
              y={SVG_H / 2}
              textAnchor="middle"
              transform={`rotate(-90 ${toSvgX(-halfW) - 34} ${SVG_H / 2})`}
            >
              {design.depthM.toFixed(2)} m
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

          {/* Doors & Windows */}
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
                {/* Opening cutout */}
                <rect
                  x={-wPx / 2}
                  y={-5}
                  width={wPx}
                  height={10}
                  fill="#13141a"
                  stroke={isSel ? '#d4a359' : op.type === 'door' ? '#38bdf8' : '#34d399'}
                  strokeWidth={2}
                />
                {op.type === 'door' ? (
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
                ) : (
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
            const isSel = item.instanceId === selectedFurnitureId;

            return (
              <g
                key={item.instanceId}
                transform={`translate(${toSvgX(item.x)}, ${toSvgY(item.z)}) rotate(${item.rotationYDeg})`}
                onPointerDown={(e) => {
                  if (activeTool !== 'select') return;
                  e.stopPropagation();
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
                {/* Front indicator */}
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

        <div className="pointer-events-none absolute bottom-4 left-4 rounded-lg border border-white/10 bg-black/70 px-3 py-1.5 text-[11px] text-zinc-300 backdrop-blur-md">
          Drag & drop fixtures from the left catalog onto the floorplan, or click items to move & rotate.
        </div>
      </div>
    </div>
  );
}
