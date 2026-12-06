import Link from 'next/link';
import { ArrowRight, CheckCircle2, Compass, LayoutGrid, PencilRuler, Sparkles } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-[#0c0d11] text-zinc-100">
      {/* Top Brand Header */}
      <header className="border-b border-white/10 bg-[#121319]/90 px-6 py-4 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#d4a359]">
              Nandi / Exclusive Varmora Tiles & Granite • Patna
            </div>
            <h1 className="text-lg font-semibold tracking-tight text-white">
              Varmora 3D Experience
            </h1>
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-black/40 px-3 py-1.5 text-xs text-zinc-300 sm:flex">
            <Sparkles className="h-3.5 w-3.5 text-[#d4a359]" />
            Dual-Module Architectural Tile Studio
          </div>
        </div>
      </header>

      {/* Hero & Two Entry Points */}
      <main className="mx-auto max-w-6xl px-6 py-12">
        <div className="mb-10 max-w-3xl">
          <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Choose how you want to design your space
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
            Explore curated luxury room templates with instant Varmora tile visualization, or draw
            your own room from scratch using your exact measurements.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Module 1: Pre-Designed Spaces */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#14151c] p-7 transition hover:border-[#d4a359]/50">
            <div>
              <div className="mb-4 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d4a359]/15 px-3 py-1 text-xs font-semibold text-[#d4a359]">
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Module 1 • Ready-Made Rooms
                </span>
                <Compass className="h-5 w-5 text-zinc-500" />
              </div>

              <h3 className="text-2xl font-semibold text-white">Pre-Designed Spaces</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                Ideal for customers who want to start with a professionally styled luxury bathroom,
                bedroom, or living room and customize Varmora tiles, finishes, and lighting.
              </p>

              <ul className="mt-5 space-y-2 text-xs text-zinc-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#d4a359]" />
                  17+ curated luxury bathroom, bedroom & living templates
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#d4a359]" />
                  Real-time Varmora tile mapping, grout & PBR finish controls
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#d4a359]" />
                  360° panoramas, first-person walk & cinematic video walkthroughs
                </li>
              </ul>
            </div>

            <Link
              href="/3d-experience/templates"
              className="mt-7 inline-flex items-center justify-center gap-2 rounded-xl bg-[#d4a359] px-5 py-3 text-sm font-semibold text-black transition hover:bg-[#e3b76f]"
            >
              Open Pre-Designed Spaces
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Module 2: Create Your Own Space */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#14151c] p-7 transition hover:border-sky-400/50">
            <div>
              <div className="mb-4 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-300">
                  <PencilRuler className="h-3.5 w-3.5" />
                  Module 2 • Custom Floorplan Studio
                </span>
                <Sparkles className="h-5 w-5 text-zinc-500" />
              </div>

              <h3 className="text-2xl font-semibold text-white">Create Your Own Space</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                Create your customer&apos;s room in under 5 minutes. Choose a room type, enter your
                measurements, pick a luxury style, and preview Varmora tiles in 3D instantly.
              </p>

              <ul className="mt-5 space-y-2 text-xs text-zinc-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-400" />
                  Guided 4-step flow: Room → Style → Varmora Tiles → 3D Preview
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-400" />
                  Automatic 3D furnishing, fittings, lighting &amp; collision-safe layout
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-400" />
                  360° panoramas, 8K renders, walkthrough videos &amp; optional Advanced CAD Mode
                </li>
              </ul>
            </div>

            <Link
              href="/3d-experience/custom-design"
              className="mt-7 inline-flex items-center justify-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/15 px-5 py-3 text-sm font-semibold text-sky-200 transition hover:bg-sky-500/25"
            >
              Open Create Your Own Space
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
