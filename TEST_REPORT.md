# Varmora 3D Experience — Test & Verification Report

## 1. Automated Unit & Integration Tests (`vitest run`)
- **Total Test Files:** 2 (`src/lib/three/__tests__/uvAndMaterial.test.ts`, `src/lib/three/__tests__/panoramaGenerator.test.ts`)
- **Total Tests:** 12 passed, 0 failed
- **Covered Capabilities:**
  - Real-world UV scaling (`600×1200 mm` on `3.6m × 3.0m` floor)
  - 90° and 270° rotation aspect swapping
  - Brick, staggered, diagonal (45°), and chevron UV transforms
  - Floor vs. Wall tile application compatibility
  - PBR finish material defaults (`high_gloss` vs. `super_matt`)
  - Canonical `SceneConfig` JSON serialization and deserialization
  - Unit conversion (`mm`, `cm`, `in`, `ft`)
  - Tile cutting simulation (`calculateTileCuttingSummary` — full grid counts, edge cut sizes, waste %)
  - 6 Room Templates & 6 Ambiance Presets integrity
  - Equirectangular panorama camera positioning and hotspot generation

## 2. TypeScript & Production Build
- `npx tsc --noEmit`: **Passed (0 errors)**
- `npm run build` (`next build`): **Passed (0 errors)**
  - Verified routes: `/`, `/design/[id]`, `/api/projects`, `/api/projects/[id]`, `/api/enquiries`, `/api/render-jobs`.

## 3. External / Environment Dependencies Not Executed Locally
- Headless Blender Cycles (`services/render-worker/blender_render.py`) and FFmpeg MP4 encoding (`worker.py`) require a dedicated worker host with `blender` and `ffmpeg` binaries installed.
- Python PDF ingestion (`services/ingestion/ingest_catalogue.py`) requires Python dependencies (`pymupdf`, `opencv-python-headless`, `pillow`).
- Supabase PostgreSQL migration (`supabase/migrations/001_initial_schema.sql`) is ready to apply to a live Supabase project.
