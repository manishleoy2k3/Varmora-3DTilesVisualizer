'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  MessageCircle,
  Share2,
  X,
} from 'lucide-react';
import { generateQrMatrix } from '@/lib/share/qrSvg';
import { SceneConfig } from '@/types/scene';

interface ShareDesignModalProps {
  isOpen: boolean;
  onClose: () => void;
  scene: SceneConfig;
  panoramaUrl: string | null;
}

export function ShareDesignModal({
  isOpen,
  onClose,
  scene,
  panoramaUrl,
}: ShareDesignModalProps) {
  const [loading, setLoading] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        scene,
        panoramaDataUrl: panoramaUrl,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        if (data.sharePath) {
          const origin = typeof window !== 'undefined' ? window.location.origin : '';
          setShareUrl(`${origin}${data.sharePath}`);
        } else {
          setError(data.error ?? 'Could not create share link');
        }
      })
      .catch(() => {
        if (!cancelled) setError('Network error while generating share link');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, scene, panoramaUrl]);

  if (!isOpen) return null;

  const copyLink = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const whatsappHref = shareUrl
    ? `https://wa.me/?text=${encodeURIComponent(
        `Explore your custom Varmora 3D Tile Design (${scene.name}) in immersive 360°: ${shareUrl}\n— Nandi / Exclusive Varmora Tiles & Granite, Patna`
      )}`
    : '#';

  const handleNativeShare = async () => {
    if (!shareUrl || !navigator.share) return;
    try {
      await navigator.share({
        title: `Varmora 3D Design — ${scene.name}`,
        text: 'Explore this 360° tile visualization from Nandi / Exclusive Varmora Tiles & Granite, Patna.',
        url: shareUrl,
      });
    } catch {
      // User cancelled native share
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#15161a] text-zinc-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2">
            <Share2 className="h-4 w-4 text-[#d4a359]" />
            <h2 className="text-base font-semibold">Share Customer Design</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5 text-xs">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-zinc-400">
              <Loader2 className="h-4 w-4 animate-spin text-[#d4a359]" />
              Publishing secure customer presentation link…
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-red-200">
              {error}
            </div>
          ) : shareUrl ? (
            <>
              <div>
                <span className="mb-1.5 block text-zinc-400">Public Customer URL</span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-zinc-200 outline-none"
                  />
                  <button
                    type="button"
                    onClick={copyLink}
                    className="flex shrink-0 items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-2 font-medium hover:bg-white/10"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3.5 rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-lg bg-white p-1.5 text-black">
                  {(() => {
                    const matrix = generateQrMatrix(shareUrl);
                    const n = matrix.length;
                    return (
                      <svg
                        id="varmora-dynamic-qr-svg"
                        viewBox={`0 0 ${n + 4} ${n + 4}`}
                        className="h-full w-full"
                        shapeRendering="crispEdges"
                      >
                        <rect width={n + 4} height={n + 4} fill="#ffffff" />
                        {matrix.map((row, r) =>
                          row.map((dark, c) =>
                            dark ? (
                              <rect key={`${r}-${c}`} x={c + 2} y={r + 2} width={1} height={1} fill="#111111" />
                            ) : null
                          )
                        )}
                      </svg>
                    );
                  })()}
                </div>
                <div className="space-y-1.5">
                  <div className="font-semibold text-zinc-100">Dynamic 360° Showroom QR Code</div>
                  <p className="text-[11px] text-zinc-400">
                    Customers can scan this QR code on their phone to explore their custom-measured 360° Varmora design at home.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const svg = document.getElementById('varmora-dynamic-qr-svg');
                      if (!svg) return;
                      const blob = new Blob([svg.outerHTML], { type: 'image/svg+xml' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `varmora-360-qr-${scene.id}.svg`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:bg-white/10 cursor-pointer"
                  >
                    <Download className="h-3 w-3" /> Download QR (SVG)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-lg bg-[#25D366] px-3 py-2.5 font-semibold text-black hover:bg-[#22c35e]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Share on WhatsApp
                </a>
                <a
                  href={shareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-[#d4a359]/40 bg-[#d4a359]/15 px-3 py-2.5 font-semibold text-[#f0c783] hover:bg-[#d4a359]/25"
                >
                  <ExternalLink className="h-4 w-4" />
                  Open Customer View
                </a>
              </div>

              {typeof navigator !== 'undefined' && 'share' in navigator && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 font-medium text-zinc-200 hover:bg-white/10"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  System Share Sheet
                </button>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
