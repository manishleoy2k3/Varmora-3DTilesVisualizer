'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, RotateCw, Upload, X } from 'lucide-react';
import { STANDARD_TILE_DIMENSIONS_MM } from '@/data/tiles';
import { SurfaceFinish, TileApplication, TileProduct } from '@/types/scene';

interface TileUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTileCreated: (tile: TileProduct) => void;
}

export function TileUploadModal({
  isOpen,
  onClose,
  onTileCreated,
}: TileUploadModalProps) {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [cropZoom, setCropZoom] = useState(1);

  const [name, setName] = useState('Custom Showroom Tile');
  const [code, setCode] = useState(() => `CUST-${Math.floor(1000 + Math.random() * 9000)}`);
  const [widthMm, setWidthMm] = useState(600);
  const [heightMm, setHeightMm] = useState(1200);
  const [finish, setFinish] = useState<SurfaceFinish>('glossy');
  const [application, setApplication] = useState<TileApplication>('both');
  const [consentAccepted, setConsentAccepted] = useState(true);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!imageSrc) return;
    const img = new Image();
    img.onload = () => {
      loadedImageRef.current = img;
      drawProcessedPreview();
    };
    img.src = imageSrc;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageSrc]);

  const drawProcessedPreview = () => {
    const canvas = previewCanvasRef.current;
    const img = loadedImageRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 512;
    canvas.width = size;
    canvas.height = size;
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
    ctx.translate(size / 2, size / 2);
    ctx.rotate((rotationDeg * Math.PI) / 180);

    const minDim = Math.min(img.naturalWidth, img.naturalHeight);
    const srcCrop = minDim / cropZoom;
    const sx = (img.naturalWidth - srcCrop) / 2;
    const sy = (img.naturalHeight - srcCrop) / 2;
    ctx.drawImage(img, sx, sy, srcCrop, srcCrop, -size / 2, -size / 2, size, size);
    ctx.restore();
  };

  useEffect(() => {
    drawProcessedPreview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rotationDeg, brightness, contrast, cropZoom]);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageSrc(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreate = () => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !imageSrc || !consentAccepted) return;
    const processedUrl = canvas.toDataURL('image/jpeg', 0.9);

    const newTile: TileProduct = {
      id: `custom-${Date.now()}`,
      name: name.trim() || 'Custom Tile',
      code: code.trim() || 'CUST-01',
      collection: 'Customer Upload',
      defaultDimensionsMm: { width: widthMm, height: heightMm },
      supportedDimensionsMm: [
        { width: widthMm, height: heightMm },
        ...STANDARD_TILE_DIMENSIONS_MM.slice(0, 4),
      ],
      finish,
      color: 'Custom',
      swatchHex: '#d8d2c7',
      secondaryHex: '#bfb7aa',
      veinHex: '#8d8477',
      application,
      bodyType: 'glazed_vitrified',
      textureStyle: 'calacatta_marble',
      description: 'Customer-uploaded tile photograph processed for real-time 3D visualization.',
      customTextureUrl: processedUrl,
      isCustomUpload: true,
    };

    onTileCreated(newTile);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl border border-white/10 bg-[#15161a] text-zinc-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold">See Your Own Tile — Photo & Camera Upload</h2>
            <p className="text-xs text-zinc-400">
              Upload a tile photograph or capture with your phone camera, crop & calibrate, and apply in 3D.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-5 p-5 md:grid-cols-2">
          {/* Left: Upload & Crop Preview */}
          <div className="space-y-3">
            <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-white/20 bg-black/40">
              {imageSrc ? (
                <canvas ref={previewCanvasRef} className="h-full w-full object-contain" />
              ) : (
                <div className="p-6 text-center text-xs text-zinc-400">
                  Select a tile photo or take a picture using your camera.
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium hover:bg-white/10">
                <Upload className="h-3.5 w-3.5" />
                Upload Photo
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#d4a359]/40 bg-[#d4a359]/10 px-3 py-2 text-xs font-medium text-[#f0c783] hover:bg-[#d4a359]/20">
                <Camera className="h-3.5 w-3.5" />
                Use Camera
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            {imageSrc && (
              <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">Rotate 90°</span>
                  <button
                    type="button"
                    onClick={() => setRotationDeg((r) => (r + 90) % 360)}
                    className="flex items-center gap-1 rounded bg-white/10 px-2 py-1 hover:bg-white/20"
                  >
                    <RotateCw className="h-3 w-3" /> {rotationDeg}°
                  </button>
                </div>
                <label className="block">
                  <div className="mb-1 flex justify-between text-zinc-400">
                    <span>Crop Zoom</span>
                    <span>{cropZoom.toFixed(2)}×</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={2.5}
                    step={0.05}
                    value={cropZoom}
                    onChange={(e) => setCropZoom(Number(e.target.value))}
                    className="w-full accent-[#d4a359]"
                  />
                </label>
                <label className="block">
                  <div className="mb-1 flex justify-between text-zinc-400">
                    <span>Brightness</span>
                    <span>{brightness}%</span>
                  </div>
                  <input
                    type="range"
                    min={70}
                    max={135}
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                    className="w-full accent-[#d4a359]"
                  />
                </label>
                <label className="block">
                  <div className="mb-1 flex justify-between text-zinc-400">
                    <span>Contrast</span>
                    <span>{contrast}%</span>
                  </div>
                  <input
                    type="range"
                    min={70}
                    max={140}
                    value={contrast}
                    onChange={(e) => setContrast(Number(e.target.value))}
                    className="w-full accent-[#d4a359]"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Right: Product Info */}
          <div className="space-y-3 text-xs">
            <label className="block">
              <span className="mb-1 block text-zinc-400">Tile Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-zinc-100 outline-none focus:border-[#d4a359]"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-zinc-400">Product / Sample Code</span>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-zinc-100 outline-none focus:border-[#d4a359]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="mb-1 block text-zinc-400">Width (mm)</span>
                <input
                  type="number"
                  min={50}
                  max={3200}
                  value={widthMm}
                  onChange={(e) => setWidthMm(Number(e.target.value) || 600)}
                  className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-zinc-100 outline-none focus:border-[#d4a359]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-zinc-400">Height (mm)</span>
                <input
                  type="number"
                  min={50}
                  max={3200}
                  value={heightMm}
                  onChange={(e) => setHeightMm(Number(e.target.value) || 1200)}
                  className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-zinc-100 outline-none focus:border-[#d4a359]"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="mb-1 block text-zinc-400">Surface Finish</span>
                <select
                  value={finish}
                  onChange={(e) => setFinish(e.target.value as SurfaceFinish)}
                  className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-zinc-100 outline-none focus:border-[#d4a359]"
                >
                  <option value="high_gloss">High Gloss</option>
                  <option value="glossy">Glossy</option>
                  <option value="polished">Polished</option>
                  <option value="matt">Matt</option>
                  <option value="super_matt">Super Matt</option>
                  <option value="textured">Textured</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-zinc-400">Application</span>
                <select
                  value={application}
                  onChange={(e) => setApplication(e.target.value as TileApplication)}
                  className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-zinc-100 outline-none focus:border-[#d4a359]"
                >
                  <option value="both">Floor & Wall</option>
                  <option value="floor">Floor Only</option>
                  <option value="wall">Wall Only</option>
                </select>
              </label>
            </div>

            <label className="flex items-start gap-2 rounded-lg border border-white/10 bg-white/[0.02] p-2.5 text-[11px] text-zinc-400">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="mt-0.5 accent-[#d4a359]"
              />
              <span>
                I confirm I have permission to use this tile image for visualization in this project.
              </span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs text-zinc-300 hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!imageSrc || !consentAccepted}
                onClick={handleCreate}
                className="flex items-center gap-1.5 rounded-lg bg-[#d4a359] px-4 py-2 text-xs font-semibold text-black transition hover:bg-[#e1b46a] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Check className="h-3.5 w-3.5" />
                Apply Tile to Room
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
