'use client';

import React, { useMemo, useState } from 'react';
import { Ruler, X } from 'lucide-react';
import { getFurnitureForTemplate } from '@/data/bedroomLivingTemplates';
import { PlacedAsset } from '@/types/asset';
import { CustomRoomDimensions } from '@/types/scene';

interface CustomRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRoomTemplateId: string;
  currentDimensions: { width: number; depth: number; height: number };
  onApplyCustomRoom: (payload: {
    roomName: string;
    roomTemplateId: string;
    dimensions: CustomRoomDimensions;
    furniture: PlacedAsset[];
  }) => void;
}

const FT_TO_M = 0.3048;

export function CustomRoomModal({
  isOpen,
  onClose,
  currentRoomTemplateId,
  currentDimensions,
  onApplyCustomRoom,
}: CustomRoomModalProps) {
  const [unit, setUnit] = useState<'ft' | 'm'>('ft');
  const [roomName, setRoomName] = useState('Customer Custom Bathroom');
  const [baseTemplateId, setBaseTemplateId] = useState(currentRoomTemplateId);
  const [shape, setShape] = useState<'rect' | 'l_shape'>('rect');
  const [widthM, setWidthM] = useState(currentDimensions.width);
  const [depthM, setDepthM] = useState(currentDimensions.depth);
  const [heightM, setHeightM] = useState(currentDimensions.height);
  const [autoFurnish, setAutoFurnish] = useState(true);

  const areaSqM = useMemo(() => widthM * depthM, [widthM, depthM]);
  const areaSqFt = useMemo(() => areaSqM * 10.7639, [areaSqM]);

  if (!isOpen) return null;

  const toDisplay = (m: number) =>
    unit === 'ft' ? Number((m / FT_TO_M).toFixed(1)) : Number(m.toFixed(2));

  const fromDisplay = (val: number) =>
    unit === 'ft' ? val * FT_TO_M : val;

  const handleCreate = () => {
    const clampedW = Math.max(2.2, Math.min(8.5, widthM));
    const clampedD = Math.max(2.0, Math.min(8.5, depthM));
    const clampedH = Math.max(2.4, Math.min(4.2, heightM));

    let furniture: PlacedAsset[] = [];
    if (autoFurnish) {
      const baseItems = getFurnitureForTemplate(baseTemplateId);
      const halfW = clampedW / 2 - 0.25;
      const halfD = clampedD / 2 - 0.25;
      furniture = baseItems.map((item) => ({
        ...item,
        position: [
          Math.max(-halfW, Math.min(halfW, item.position[0])),
          item.position[1],
          Math.max(-clampedD / 2 + 0.01, Math.min(halfD, item.position[2])),
        ],
      }));
    }

    onApplyCustomRoom({
      roomName: roomName.trim() || 'Custom Showroom Room',
      roomTemplateId: baseTemplateId,
      dimensions: {
        width: clampedW,
        depth: clampedD,
        height: clampedH,
        shape,
      },
      furniture,
    });
    onClose();
  };

  // SVG blueprint scaling
  const svgW = 320;
  const svgH = 220;
  const maxDim = Math.max(widthM, depthM, 4);
  const scale = 150 / maxDim;
  const rectW = widthM * scale;
  const rectD = depthM * scale;
  const rx = (svgW - rectW) / 2;
  const ry = (svgH - rectD) / 2;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl border border-zinc-800 bg-[#14161a] text-zinc-100 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Ruler className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-semibold">Custom Room Measurements & Floorplan Builder</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-5">
          {/* Left: Form Controls */}
          <div className="space-y-3.5 text-xs">
            <label className="block">
              <span className="text-[11px] text-zinc-400">Customer Room Name</span>
              <input
                type="text"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-zinc-100"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-[11px] text-zinc-400">Base Room Style</span>
                <select
                  value={baseTemplateId}
                  onChange={(e) => setBaseTemplateId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-zinc-100"
                >
                  <option value="royal-marble-spa">Royal Marble Spa (Bath)</option>
                  <option value="contemporary-luxury-bathroom">Contemporary Luxury (Bath)</option>
                  <option value="premium-compact-bathroom">Premium Compact (Bath)</option>
                  <option value="presidential-suite-bedroom">Presidential Suite (Bed)</option>
                  <option value="presidential-living-room">Presidential Living</option>
                </select>
              </label>

              <div>
                <span className="text-[11px] text-zinc-400 block">Measurement Unit</span>
                <div className="mt-1 grid grid-cols-2 rounded-lg border border-zinc-800 bg-zinc-900 p-0.5">
                  {(['ft', 'm'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setUnit(u)}
                      className={`rounded-md py-1.5 text-xs font-medium cursor-pointer ${
                        unit === u ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400'
                      }`}
                    >
                      {u === 'ft' ? 'Feet (ft)' : 'Meters (m)'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <span className="text-[11px] text-zinc-400 block mb-1">Room Shape</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setShape('rect')}
                  className={`rounded-lg border py-2 text-xs font-medium cursor-pointer ${
                    shape === 'rect'
                      ? 'border-amber-500 bg-amber-500/15 text-amber-200'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                  }`}
                >
                  Rectangular
                </button>
                <button
                  type="button"
                  onClick={() => setShape('l_shape')}
                  className={`rounded-lg border py-2 text-xs font-medium cursor-pointer ${
                    shape === 'l_shape'
                      ? 'border-amber-500 bg-amber-500/15 text-amber-200'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                  }`}
                >
                  L-Shaped Suite
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="block">
                <span className="text-[11px] text-zinc-400">Width ({unit})</span>
                <input
                  type="number"
                  step={unit === 'ft' ? 0.5 : 0.1}
                  value={toDisplay(widthM)}
                  onChange={(e) => setWidthM(fromDisplay(parseFloat(e.target.value) || 2.5))}
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-zinc-100"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-zinc-400">Length ({unit})</span>
                <input
                  type="number"
                  step={unit === 'ft' ? 0.5 : 0.1}
                  value={toDisplay(depthM)}
                  onChange={(e) => setDepthM(fromDisplay(parseFloat(e.target.value) || 2.5))}
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-zinc-100"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-zinc-400">Height ({unit})</span>
                <input
                  type="number"
                  step={unit === 'ft' ? 0.5 : 0.1}
                  value={toDisplay(heightM)}
                  onChange={(e) => setHeightM(fromDisplay(parseFloat(e.target.value) || 2.8))}
                  className="mt-1 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-zinc-100"
                />
              </label>
            </div>

            <label className="flex items-center gap-2 pt-1 text-[11px] text-zinc-300">
              <input
                type="checkbox"
                checked={autoFurnish}
                onChange={(e) => setAutoFurnish(e.target.checked)}
                className="accent-amber-400"
              />
              Auto-place readymade luxury fixtures (editable afterward)
            </label>
          </div>

          {/* Right: Live 2D Blueprint Preview */}
          <div className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-[#0e1116] p-4">
            <div className="flex items-center justify-between text-[11px] text-zinc-400 mb-2">
              <span>2D Floorplan Blueprint</span>
              <span className="text-amber-300 font-medium">
                {areaSqFt.toFixed(0)} sq.ft ({areaSqM.toFixed(1)} m²)
              </span>
            </div>

            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-52 rounded-lg bg-[#0b0d11] border border-zinc-800/80">
              <defs>
                <pattern id="bpGrid" width="16" height="16" patternUnits="userSpaceOnUse">
                  <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#1e2430" strokeWidth="0.7" />
                </pattern>
              </defs>
              <rect width={svgW} height={svgH} fill="url(#bpGrid)" />

              {shape === 'rect' ? (
                <rect
                  x={rx}
                  y={ry}
                  width={rectW}
                  height={rectD}
                  fill="rgba(59,130,246,0.08)"
                  stroke="#3b82f6"
                  strokeWidth="2.5"
                />
              ) : (
                <path
                  d={`M ${rx} ${ry} H ${rx + rectW} V ${ry + rectD * 0.55} H ${rx + rectW * 0.55} V ${ry + rectD} H ${rx} Z`}
                  fill="rgba(59,130,246,0.08)"
                  stroke="#3b82f6"
                  strokeWidth="2.5"
                />
              )}

              {/* Width & Depth labels */}
              <text x={svgW / 2} y={ry - 8} fill="#93c5fd" fontSize="11" textAnchor="middle">
                {toDisplay(widthM)} {unit}
              </text>
              <text x={rx - 10} y={svgH / 2} fill="#93c5fd" fontSize="11" textAnchor="end">
                {toDisplay(depthM)} {unit}
              </text>
            </svg>

            <button
              type="button"
              onClick={handleCreate}
              className="mt-4 w-full rounded-lg bg-amber-500 py-2.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400 cursor-pointer"
            >
              Create Custom 3D Room
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
