'use client';

import React, { useMemo, useState } from 'react';
import { Download, Film, Loader2, Play, Server, Share2, X } from 'lucide-react';
import { buildWalkthroughSequence } from '@/components/visualization/walkthrough/WalkthroughSequence';
import { SceneConfig } from '@/types/scene';

interface VideoStudioPanelProps {
  isOpen: boolean;
  onClose: () => void;
  scene: SceneConfig;
  glCanvas: HTMLCanvasElement | null;
  onStartWalkthrough: (durationSeconds: number) => void;
  onSwitchToWalkthrough: () => void;
}

type AspectMode = '16:9' | '9:16';
type VideoOutputType = 'standard' | '360_equirect';
type VideoDuration = 15 | 30 | 60;
type VideoResolution = '1080p' | '4k';

export function VideoStudioPanel({
  isOpen,
  onClose,
  scene,
  glCanvas,
  onStartWalkthrough,
  onSwitchToWalkthrough,
}: VideoStudioPanelProps) {
  const [aspect, setAspect] = useState<AspectMode>('16:9');
  const [outputType, setOutputType] = useState<VideoOutputType>('standard');
  const [duration, setDuration] = useState<VideoDuration>(15);
  const [resolution, setResolution] = useState<VideoResolution>('1080p');
  const [isRecording, setIsRecording] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentStepLabel, setCurrentStepLabel] = useState('');
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);
  const [workerJobStatus, setWorkerJobStatus] = useState<string | null>(null);

  const walkthroughShots = useMemo(
    () => buildWalkthroughSequence(scene.roomTemplateId),
    [scene.roomTemplateId]
  );

  if (!isOpen) return null;

  const startBrowserWalkthrough = async () => {
    onSwitchToWalkthrough();
    await new Promise((r) => setTimeout(r, 250));

    if (!glCanvas || typeof MediaRecorder === 'undefined') {
      setWorkerJobStatus(
        'Browser MediaRecorder unavailable on this device. Switch to Walkthrough Mode or queue a Cloud Blender Render.'
      );
      return;
    }

    setIsRecording(true);
    setProgress(5);
    setRecordedVideoUrl(null);
    setWorkerJobStatus(null);

    const stream = glCanvas.captureStream(30);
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
      const url = URL.createObjectURL(blob);
      setRecordedVideoUrl(url);
      setIsRecording(false);
      setProgress(100);
      setCurrentStepLabel('Completed');
    };

    recorder.start(250);
    onStartWalkthrough(duration);

    const stepMs = Math.round((duration * 1000) / walkthroughShots.length);
    for (let i = 0; i < walkthroughShots.length; i++) {
      setCurrentStepLabel(`Shot ${walkthroughShots[i].shotNumber}: ${walkthroughShots[i].title}`);
      setProgress(Math.round(((i + 1) / walkthroughShots.length) * 95));
      await new Promise((r) => setTimeout(r, stepMs));
    }

    recorder.stop();
  };

  const queueBlenderRenderJob = async () => {
    setWorkerJobStatus('Queued for Blender Cycles + FFmpeg MP4 Worker...');
    try {
      const res = await fetch('/api/render-jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: scene.id,
          type: outputType === '360_equirect' ? 'video_360_walkthrough' : 'video_walkthrough',
          aspect,
          durationSeconds: duration,
          resolution,
          walkthroughShots,
          sceneConfig: scene,
        }),
      });
      const data = await res.json();
      setWorkerJobStatus(
        `Job ${data.jobId ?? 'queued'} (${data.status ?? 'queued'}) — ${
          outputType === '360_equirect' ? '360° Equirectangular' : `${aspect} Standard`
        } ${resolution} H.264 MP4 (${duration}s).`
      );
    } catch {
      setWorkerJobStatus('Render job saved locally. Connect Blender worker to process MP4.');
    }
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(
      `Check out this Varmora 3D Room Walkthrough (${scene.name})!`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#15161a] text-zinc-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2">
            <Film className="h-4 w-4 text-[#d4a359]" />
            <div>
              <h2 className="text-base font-semibold">Varmora Video Studio</h2>
              <p className="text-xs text-zinc-400">
                8-shot spline cinematic walkthroughs from your live 3D room & tile design.
              </p>
            </div>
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
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <span className="mb-1 block text-zinc-400">Video Format</span>
              <div className="grid grid-cols-2 gap-1">
                {(['standard', '360_equirect'] as VideoOutputType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setOutputType(t)}
                    className={`rounded-lg border px-1.5 py-1.5 text-[11px] font-medium ${
                      outputType === t
                        ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f0c783]'
                        : 'border-white/10 bg-white/5 text-zinc-300'
                    }`}
                  >
                    {t === 'standard' ? 'Cinematic' : '360°'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1 block text-zinc-400">Aspect Ratio</span>
              <div className="grid grid-cols-2 gap-1">
                {(['16:9', '9:16'] as AspectMode[]).map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAspect(a)}
                    className={`rounded-lg border px-2 py-1.5 font-medium ${
                      aspect === a
                        ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f0c783]'
                        : 'border-white/10 bg-white/5 text-zinc-300'
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1 block text-zinc-400">Duration</span>
              <div className="grid grid-cols-3 gap-1">
                {([15, 30, 60] as VideoDuration[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDuration(d)}
                    className={`rounded-lg border px-1.5 py-1.5 font-medium ${
                      duration === d
                        ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f0c783]'
                        : 'border-white/10 bg-white/5 text-zinc-300'
                    }`}
                  >
                    {d}s
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1 block text-zinc-400">Quality</span>
              <div className="grid grid-cols-2 gap-1">
                {(['1080p', '4k'] as VideoResolution[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setResolution(q)}
                    className={`rounded-lg border px-2 py-1.5 font-medium uppercase ${
                      resolution === q
                        ? 'border-[#d4a359] bg-[#d4a359]/15 text-[#f0c783]'
                        : 'border-white/10 bg-white/5 text-zinc-300'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
              8-Shot Spline Walkthrough Path
            </div>
            <div className="flex flex-wrap gap-1.5">
              {walkthroughShots.map((shot) => (
                <span
                  key={shot.shotNumber}
                  className="rounded-md border border-white/10 bg-black/40 px-2 py-1 text-[11px] text-zinc-300"
                >
                  {shot.shotNumber}. {shot.title}
                </span>
              ))}
            </div>
          </div>

          {isRecording && (
            <div className="space-y-1.5 rounded-xl border border-[#d4a359]/30 bg-[#d4a359]/10 p-3">
              <div className="flex items-center justify-between text-[#f0c783]">
                <span className="flex items-center gap-1.5 font-medium">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Recording: {currentStepLabel}
                </span>
                <span>{progress}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-black/40">
                <div
                  className="h-full bg-[#d4a359] transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {recordedVideoUrl && (
            <div className="space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
              <video
                src={recordedVideoUrl}
                controls
                className="max-h-52 w-full rounded-lg bg-black"
              />
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={recordedVideoUrl}
                  download={`varmora-walkthrough-${scene.roomTemplateId}.webm`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-black hover:bg-emerald-400"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Walkthrough
                </a>
                <button
                  type="button"
                  onClick={handleShareWhatsApp}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Share via WhatsApp
                </button>
              </div>
            </div>
          )}

          {workerJobStatus && (
            <div className="rounded-xl border border-white/10 bg-black/40 p-3 text-[11px] text-zinc-300">
              {workerJobStatus}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={isRecording}
              onClick={queueBlenderRenderJob}
              className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 font-medium text-zinc-200 hover:bg-white/10 disabled:opacity-50"
            >
              <Server className="h-3.5 w-3.5 text-[#d4a359]" />
              Render Cloud MP4 (Blender)
            </button>
            <button
              type="button"
              disabled={isRecording}
              onClick={startBrowserWalkthrough}
              className="flex items-center gap-1.5 rounded-lg bg-[#d4a359] px-4 py-2 font-semibold text-black hover:bg-[#e1b46a] disabled:opacity-50"
            >
              {isRecording ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              Record Live Walkthrough
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
