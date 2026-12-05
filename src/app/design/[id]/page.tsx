'use client';

import React, { use, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { CheckCircle2, Loader2, MessageCircle, Send } from 'lucide-react';
import { getAmbiancePresetById } from '@/data/ambiances';
import { getRoomTemplateById, getSurfaceLabel } from '@/data/rooms';
import { VARMORA_TILES } from '@/data/tiles';
import { SharedProjectRecord } from '@/lib/share/projectStore';
import { SurfaceId } from '@/types/scene';

const Immersive360Viewer = dynamic(
  () => import('@/components/three/Immersive360Viewer').then((m) => m.Immersive360Viewer),
  { ssr: false }
);

export default function CustomerDesignPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [project, setProject] = useState<SharedProjectRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    fetch(`/api/projects/${encodeURIComponent(id)}`)
      .then((res) => {
        if (!res.ok) throw new Error('This design link is invalid or has been revoked.');
        return res.json();
      })
      .then((data: SharedProjectRecord) => setProject(data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load design'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          publicProjectId: id,
          name,
          phone,
          message,
        }),
      });
      if (res.ok) {
        setSubmitted(true);
        setName('');
        setPhone('');
        setMessage('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0f1014] text-zinc-300">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#d4a359]" />
        Loading Varmora 360° Customer Presentation…
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0f1014] p-6 text-center text-zinc-200">
        <h1 className="text-xl font-semibold">Design Unavailable</h1>
        <p className="mt-2 text-sm text-zinc-400">{error ?? 'Project not found.'}</p>
      </div>
    );
  }

  const isCustomDesign = project.moduleType === 'custom_design' && Boolean(project.customDesign);
  const customDesign = project.customDesign;
  const legacyScene = project.scene;

  const projectName = isCustomDesign
    ? customDesign!.name
    : legacyScene?.name ?? 'Varmora Design';
  const roomSubtitle = isCustomDesign
    ? `Custom ${customDesign!.roomType} (${customDesign!.widthM.toFixed(1)}m × ${customDesign!.depthM.toFixed(1)}m)`
    : legacyScene
      ? getRoomTemplateById(legacyScene.roomTemplateId).name
      : 'Varmora Room';
  const ambiance = getAmbiancePresetById(
    isCustomDesign ? customDesign!.lighting.ambianceId : legacyScene?.lighting.ambianceId
  );

  const surfaceRows: Array<{
    key: string;
    label: string;
    tileId: string;
    widthMm: number;
    heightMm: number;
    arrangement: string;
  }> = isCustomDesign
    ? [
        {
          key: 'floor',
          label: 'Floor',
          tileId: customDesign!.floorSurface.tileId,
          widthMm: customDesign!.floorSurface.dimensionsMm.width,
          heightMm: customDesign!.floorSurface.dimensionsMm.height,
          arrangement: customDesign!.floorSurface.arrangement,
        },
        ...customDesign!.walls.map((w) => ({
          key: w.id,
          label: w.label,
          tileId: w.surfaceConfig.tileId,
          widthMm: w.surfaceConfig.dimensionsMm.width,
          heightMm: w.surfaceConfig.dimensionsMm.height,
          arrangement: w.surfaceConfig.arrangement,
        })),
      ]
    : legacyScene
      ? (Object.keys(legacyScene.surfaces) as SurfaceId[]).map((sid) => {
          const sc = legacyScene.surfaces[sid];
          return {
            key: sid,
            label: getSurfaceLabel(legacyScene.roomTemplateId, sid),
            tileId: sc.tileId,
            widthMm: sc.dimensionsMm.width,
            heightMm: sc.dimensionsMm.height,
            arrangement: sc.arrangement,
          };
        })
      : [];

  return (
    <div className="min-h-screen bg-[#0d0e12] text-zinc-100">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#121318] px-5 py-3.5">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-widest text-[#d4a359]">
            Nandi / Exclusive Varmora Tiles & Granite • Patna
          </div>
          <h1 className="text-base font-semibold">
            {projectName} — {roomSubtitle}
          </h1>
        </div>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(
            `Check out my Varmora 3D Tile Design (${projectName}): ${
              typeof window !== 'undefined' ? window.location.href : ''
            }`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3.5 py-2 text-xs font-semibold text-black hover:bg-[#22c35e]"
        >
          <MessageCircle className="h-4 w-4" />
          Share on WhatsApp
        </a>
      </header>

      {/* Main Content */}
      <main className="mx-auto grid max-w-7xl gap-6 p-4 lg:grid-cols-3">
        {/* 360° Immersive Viewport */}
        <div className="lg:col-span-2">
          <div className="h-[62vh] min-h-[420px] overflow-hidden rounded-2xl border border-white/10 bg-black">
            <Immersive360Viewer
              panoramaUrl={project.panoramaDataUrl ?? null}
              statusBadge={
                <span className="rounded-full border border-white/15 bg-black/60 px-2.5 py-1 text-[11px] text-zinc-200 backdrop-blur-md">
                  {ambiance.name} • Drag or Enable Motion View
                </span>
              }
            />
          </div>
        </div>

        {/* Tile Breakdown + Enquiry Form */}
        <div className="space-y-5">
          <section className="rounded-2xl border border-white/10 bg-[#15161b] p-4">
            <h2 className="mb-3 text-sm font-semibold text-zinc-100">
              Selected Varmora Tiles
            </h2>
            <div className="space-y-2.5 text-xs">
              {surfaceRows.map((row) => {
                const tile = VARMORA_TILES.find((t) => t.id === row.tileId);
                return (
                  <div
                    key={row.key}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3 py-2"
                  >
                    <div>
                      <div className="font-medium text-zinc-200">{row.label}</div>
                      <div className="text-[11px] text-zinc-400">
                        {tile?.name ?? row.tileId} ({tile?.code ?? 'Custom'})
                      </div>
                    </div>
                    <div className="text-right text-[11px] text-zinc-400">
                      <div>
                        {row.widthMm}×{row.heightMm} mm
                      </div>
                      <div className="capitalize">{row.arrangement}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#15161b] p-4">
            <h2 className="mb-1 text-sm font-semibold text-zinc-100">
              Request Showroom Quote
            </h2>
            <p className="mb-3 text-xs text-zinc-400">
              Interested in these tiles? Send an enquiry to our Patna showroom team.
            </p>

            {submitted ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Enquiry submitted! Our Varmora showroom specialist will contact you shortly.
              </div>
            ) : (
              <form onSubmit={handleEnquiry} className="space-y-2.5 text-xs">
                <input
                  type="text"
                  required
                  placeholder="Your Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-zinc-100 outline-none focus:border-[#d4a359]"
                />
                <input
                  type="tel"
                  required
                  placeholder="Phone / WhatsApp Number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-zinc-100 outline-none focus:border-[#d4a359]"
                />
                <textarea
                  rows={3}
                  placeholder="Area details or questions (optional)"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-zinc-100 outline-none focus:border-[#d4a359]"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#d4a359] px-4 py-2.5 font-semibold text-black hover:bg-[#e1b46a] disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  Submit Enquiry
                </button>
              </form>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
