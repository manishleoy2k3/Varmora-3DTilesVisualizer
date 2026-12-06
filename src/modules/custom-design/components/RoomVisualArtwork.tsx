'use client';

import React from 'react';
import { TileProduct } from '@/types/scene';
import { CustomRoomType } from '../types';

/**
 * Rich, zero-latency architectural interior illustrations for the 4 room cards.
 * Uses layered gradients, perspective geometry, and lighting accents so cards
 * look premium and load instantaneously on desktop and mobile.
 */
export function RoomCardArtwork({ roomType }: { roomType: CustomRoomType }) {
  if (roomType === 'bathroom') {
    return (
      <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-[#1e2128] via-[#2b2723] to-[#15171c]">
        {/* Warm marble wall */}
        <div
          className="absolute inset-x-6 top-4 bottom-12 rounded-t-lg border border-white/10"
          style={{
            background:
              'linear-gradient(135deg, #f3f0ea 0%, #e5dfd3 48%, #d8cbb8 100%)',
          }}
        >
          {/* Marble veining */}
          <div className="absolute inset-0 opacity-30 bg-[radial-gradient(ellipse_at_top_left,_#b89f7d_0%,_transparent_60%)]" />
          {/* Backlit pill mirror */}
          <div className="mx-auto mt-3 h-14 w-9 rounded-full border-2 border-[#d4a359]/80 bg-gradient-to-b from-sky-100/80 to-zinc-300/60 shadow-[0_0_24px_rgba(212,163,89,0.55)]" />
          {/* Vanity */}
          <div className="mx-auto mt-1.5 h-6 w-20 rounded-sm bg-[#4a3728] shadow-md">
            <div className="h-1 w-full bg-[#f6f7f8]" />
          </div>
        </div>
        {/* Freestanding tub silhouette */}
        <div className="absolute bottom-7 left-8 h-7 w-16 rounded-b-2xl rounded-t-sm border border-white/40 bg-gradient-to-b from-white to-zinc-200 shadow-lg" />
        {/* Tiled floor */}
        <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#2a2c32] to-[#43464b] opacity-90" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20" />
      </div>
    );
  }

  if (roomType === 'bedroom') {
    return (
      <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-[#1b1918] via-[#2c241d] to-[#121318]">
        {/* Accent wall */}
        <div className="absolute inset-x-6 top-4 bottom-10 rounded-t-lg border border-white/10 bg-gradient-to-b from-[#3d352e] to-[#26201b]">
          {/* Pendant glow */}
          <div className="absolute left-8 top-4 h-4 w-4 rounded-full bg-[#ffd7a3] shadow-[0_0_25px_8px_rgba(255,215,163,0.45)]" />
          <div className="absolute right-8 top-4 h-4 w-4 rounded-full bg-[#ffd7a3] shadow-[0_0_25px_8px_rgba(255,215,163,0.45)]" />
          {/* Headboard & Bed */}
          <div className="mx-auto mt-6 h-10 w-28 rounded-t-md border border-[#d4a359]/40 bg-[#5c4d42]" />
          <div className="mx-auto -mt-2 h-9 w-32 rounded-md bg-gradient-to-b from-[#f3efe9] to-[#d8d0c5] shadow-xl">
            <div className="mx-auto flex w-24 justify-between pt-1.5">
              <div className="h-2.5 w-10 rounded-sm bg-white shadow-sm" />
              <div className="h-2.5 w-10 rounded-sm bg-white shadow-sm" />
            </div>
          </div>
        </div>
        {/* Oak floor */}
        <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#6b4d32] to-[#9d7752] opacity-85" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20" />
      </div>
    );
  }

  if (roomType === 'living') {
    return (
      <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-[#171a21] via-[#222732] to-[#111318]">
        {/* Feature marble wall */}
        <div className="absolute inset-x-5 top-4 bottom-10 rounded-t-lg border border-white/10 bg-gradient-to-br from-[#f6f7f8] via-[#e4e7eb] to-[#cfd4dc]">
          {/* Chandelier glow */}
          <div className="mx-auto mt-2 h-2 w-12 rounded-full bg-[#ffe5b4] shadow-[0_0_24px_6px_rgba(255,229,180,0.5)]" />
          {/* Sofa */}
          <div className="mx-auto mt-10 h-8 w-36 rounded-t-lg bg-gradient-to-b from-[#3f444e] to-[#282c34] shadow-lg">
            <div className="mx-2 mt-2 h-3 rounded-sm bg-[#4e5561]" />
          </div>
          {/* Coffee table */}
          <div className="mx-auto mt-1 h-2.5 w-16 rounded-sm bg-[#f3f0ea] shadow-md" />
        </div>
        {/* Calacatta floor */}
        <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#c9c3b8] to-[#e5dfd3] opacity-90" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20" />
      </div>
    );
  }

  // Kitchen
  return (
    <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-[#181b1e] via-[#252b2a] to-[#121417]">
      <div className="absolute inset-x-5 top-4 bottom-10 rounded-t-lg border border-white/10 bg-gradient-to-b from-[#eef0f2] to-[#d5d8dc]">
        {/* Upper cabinets */}
        <div className="mx-auto mt-2 flex w-36 gap-1 px-2">
          <div className="h-7 flex-1 rounded-xs bg-[#3a3f45]" />
          <div className="h-7 w-10 rounded-xs bg-[#9ca3af]" />
          <div className="h-7 flex-1 rounded-xs bg-[#3a3f45]" />
        </div>
        {/* Backsplash */}
        <div className="mx-auto mt-1 h-4 w-32 bg-[#7d8c7d]/40" />
        {/* Base cabinets + marble island */}
        <div className="mx-auto h-8 w-36 rounded-xs bg-[#2c3036]">
          <div className="h-1.5 w-full bg-[#f6f7f8]" />
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#5d6064] to-[#8d9093] opacity-90" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20" />
    </div>
  );
}

/**
 * Renders a realistic visual tile swatch for a Varmora TileProduct using its
 * actual color, secondary tone, vein color, and textureStyle.
 */
export function TileSwatchPreview({
  tile,
  className = 'h-20 w-full',
}: {
  tile: TileProduct;
  className?: string;
}) {
  if (tile.customTextureUrl) {
    return (
      <div
        className={`relative overflow-hidden rounded-lg border border-white/15 bg-cover bg-center ${className}`}
        style={{ backgroundImage: `url(${tile.customTextureUrl})` }}
      />
    );
  }

  const isFluted = tile.textureStyle === 'fluted_ribbed';
  const isWood = tile.textureStyle === 'nordic_oak_wood';
  const isTerrazzo = tile.textureStyle === 'terrazzo_speckle';

  let background = `linear-gradient(135deg, ${tile.swatchHex} 0%, ${tile.secondaryHex} 60%, ${tile.swatchHex} 100%)`;
  if (isFluted) {
    background = `repeating-linear-gradient(90deg, ${tile.swatchHex} 0px, ${tile.swatchHex} 6px, ${tile.secondaryHex} 6px, ${tile.secondaryHex} 10px)`;
  } else if (isWood) {
    background = `repeating-linear-gradient(0deg, ${tile.swatchHex} 0px, ${tile.secondaryHex} 8px, ${tile.veinHex} 9px, ${tile.swatchHex} 14px)`;
  } else if (isTerrazzo) {
    background = `radial-gradient(circle at 22% 30%, ${tile.veinHex} 2px, transparent 3px), radial-gradient(circle at 68% 65%, ${tile.veinHex} 2.5px, transparent 3.5px), radial-gradient(circle at 45% 78%, ${tile.secondaryHex} 3px, transparent 4px), ${tile.swatchHex}`;
  }

  return (
    <div
      className={`relative overflow-hidden rounded-lg border border-white/15 ${className}`}
      style={{ background }}
    >
      {/* Subtle marble veining overlay for stone/marble tiles */}
      {!isFluted && !isWood && !isTerrazzo && (
        <div
          className="absolute inset-0 opacity-40"
          style={{
            background: `linear-gradient(118deg, transparent 35%, ${tile.veinHex} 48%, transparent 56%)`,
          }}
        />
      )}
      {/* Gloss sheen */}
      {(tile.finish === 'high_gloss' || tile.finish === 'polished' || tile.finish === 'glossy') && (
        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/15 to-white/30" />
      )}
    </div>
  );
}
