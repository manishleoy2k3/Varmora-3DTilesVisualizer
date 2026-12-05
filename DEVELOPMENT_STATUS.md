# Varmora 3D Experience — Development Status

**Showroom:** Nandi Granite/ Exclusive Varmora Tiles and Granite, Patna, Bihar, India  
**Stack (Pinned Versions):**

- `next`: `15.5.29` (App Router)
- `react` / `react-dom`: `19.1.0`
- `three`: `0.187.0` (`@types/three`: `0.187.0`)
- `@react-three/fiber`: `9.8.2`
- `@react-three/drei`: `10.7.9`
- `lucide-react`: `1.88.0`
- `tailwindcss`: `^4`
- `vitest`: `4.1.12`

---

## Milestone: Phase 0 — Core 3D Bathroom Visualization Engine

**Status:** Implemented & Unit-Tested / Build-Verified (Awaiting User Visual Sign-off in Chrome)

### Completed Features

1. **Genuine 3D Bathroom Architecture (`src/components/three/BathroomRoom.tsx`)**
   - 3.6m × 3.0m × 2.8m architectural bathroom with inward-facing `FrontSide` walls so 360° orbiting never occludes the interior.
   - Six independently selectable & tileable surfaces: `floor`, `back_wall`, `shower_wall`, `left_wall`, `right_wall`, `front_wall`.
   - Architectural door (walnut leaf, bronze frame, brass lever handle) on right wall.
   - Architectural window (matte-black aluminum frame, mullion, frosted daylight glass, stone sill) on left wall.
   - Realistic 3D bathroom fixtures: floating walnut vanity with quartz countertop, ceramic vessel sink, brushed-brass faucet, backlit LED circular mirror, walk-in frameless tempered glass shower enclosure with rainfall shower head & linear drain, wall-hung ceramic toilet with dual-flush plate, and heated towel rail.
2. **Real-Time PBR Tile & UV Engine (`src/lib/three/tileTextureGenerator.ts`, `src/lib/three/uvAndMaterial.ts`, `src/components/three/TiledSurface.tsx`)**
   - Real-world UV mapping (`calculateUvTransform`) from surface dimensions (m) and tile dimensions (mm), with accurate aspect swapping on 90°/270° rotation and 45° diagonal rotation.
   - Procedural 512×512 PBR `CanvasTexture` generator producing diffuse (`SRGBColorSpace`), bump/normal, and roughness maps with zero external network dependencies and proper GPU `dispose()` cleanup.
   - Supports 8 Varmora-inspired tile styles (`Calacatta Oro Lux`, `Statuario Venato`, `Pietra Grey Imperial`, `Tivoli Warm Travertine`, `Venezia Terrazzo Mist`, `Brutalist Concrete Ash`, `Nordic Oak Timber`, `Atelier Fluted Sage`).
   - Supports all standard dimensions (`300×300` to `1600×3200` mm) + custom width/height (mm), 6 arrangements (`straight`, `brick`, `staggered`, `diagonal`, `herringbone`, `bookmatch`), 4 rotations (`0°`, `90°`, `180°`, `270°`), grout visibility/thickness/colour, and 7 PBR finish presets (`high_gloss`, `glossy`, `polished`, `matt`, `super_matt`, `rock_matt`, `textured`) with live Roughness, Metalness, Relief, and Clearcoat sliders.
3. **Camera & Lighting Rig (`src/components/three/SceneRig.tsx`)**
   - Smooth `OrbitControls` (orbit, pan, zoom, polar bounds) + animated camera presets (`Overview`, `Front`, `Top`, `Floor Close-up`, `Wall Close-up`).
   - 4 lighting presets (`Daylight`, `Warm`, `Cool`, `Evening`) + intensity slider + local procedural `<Environment>` lightformers.
4. **Architectural Studio UI (`src/components/studio/VisualizerStudio.tsx`)**
   - Full-viewport dark-neutral architectural studio layout with floating surface selector, bottom camera/lighting dock, and tabbed right-hand inspector (`Tiles`, `Layout & Grout`, `Finish & PBR`).
   - Local `localStorage` Save/Reset using canonical `SceneConfig` JSON.

### Files Created or Modified

- `package.json`, `vitest.config.ts`
- `src/types/scene.ts`
- `src/data/tiles.ts`
- `src/lib/three/uvAndMaterial.ts`
- `src/lib/three/tileTextureGenerator.ts`
- `src/lib/three/__tests__/uvAndMaterial.test.ts`
- `src/components/three/TiledSurface.tsx`
- `src/components/three/BathroomRoom.tsx`
- `src/components/three/SceneRig.tsx`
- `src/components/three/BathroomCanvas.tsx`
- `src/components/studio/VisualizerStudio.tsx`
- `src/app/layout.tsx`, `src/app/page.tsx`

### Tests Executed

- `npm test` (`vitest run`): **7/7 tests passed** (UV scaling, 90°/270° rotation aspect swap, brick/diagonal UV transforms, floor/wall compatibility, finish material defaults, canonical scene JSON serialization/deserialization).
- `npm run build` (`next build`): **Passed** (TypeScript check, ESLint, and production bundle compiled with 0 errors; `/` route First Load JS `114 kB`).

### Known Limitations & Notes

- Automated headless Chrome DevTools inspection could not run in this session because Chrome remote debugging (`DevToolsActivePort`) was not active on the host. Live WebGL visual inspection should be verified by running `npm run dev` and opening `http://localhost:3000`.
- Textures are currently procedurally generated in-browser; Phase 1 will add Python PDF catalogue ingestion (`PyMuPDF` + `OpenCV` + `Pillow`) and real extracted Varmora WebP/KTX2 textures.

### Pending Features (Upcoming Phases)

- **Phase 0B / P0 Extension**: Extend room engine to 20+ room templates (Living, Kitchen, Bedroom, Dining, Outdoor, additional Bathrooms).
- **P0**: Browser `MediaRecorder` preview video + Server-side Blender/FFmpeg MP4 rendering worker + background job queue.
- **P0**: Public sharing URLs (`/design/[publicProjectId]`), QR codes, and WhatsApp sharing.
- **P1**: Varmora PDF catalogue ingestion & texture extraction pipeline + Supabase PostgreSQL/Auth/Storage schema.
- **P1**: Customer project management (versions, comparison, enquiries).
- **P2**: Admin dashboard & analytics.

---

## Milestone: Immersive 360° Panorama Viewer & Room Equirectangular Pipeline

**Status:** Implemented & Build/Test-Verified

### Completed Features

1. **Immersive 360° Panorama Viewer (`src/components/three/Immersive360Viewer.tsx`)**
   - Uses Three.js `SphereGeometry` (`scale(-1, 1, 1)`) with `THREE.SRGBColorSpace` equirectangular mapping and camera positioned at the sphere centre `(0, 0, 0)`.
   - Custom pointer-event camera controller (`pointerdown`, `pointermove`, `pointerup`, `pointercancel` with pointer capture) supporting left-mouse drag, 360° continuous horizontal rotation, clamped vertical pitch (`[-85°, 85°]`), smooth inertia, and `wheel` zoom (`35°–100°` FOV, default `75°`) with scroll prevention.
   - Mobile touch support (`touch-action: none`): one-finger drag and two-finger pinch-to-zoom.
   - Optional mobile gyroscope (`DeviceOrientationEvent`) with explicit `"Enable Motion View"` button, iOS `requestPermission()` handling, portrait/landscape screen orientation compensation, `"Disable Motion"` toggle, and touch fallback.
   - VisualEz-inspired top-left overlay (`+`, `-`, `Fullscreen`) using the Browser Fullscreen API (preserving camera direction & zoom, `Escape` to exit).
   - Future-ready spherical hotspots (`PanoramaHotspot`) displaying Varmora tile details without interfering with drag navigation.
   - Loading indicator, error banner, GPU texture disposal, and a genuine ray-traced 2:1 equirectangular fallback (`src/lib/three/testPanorama.ts`).

2. **3D Room-to-Equirectangular Panorama Pipeline (`src/lib/three/panoramaGenerator.ts`, `src/components/three/RoomPanoramaCapture.tsx`)**
   - Renders the live `BathroomRoom` + `RoomLighting` from a realistic standing eye-level position (`[0.25, 1.55, 0.35]`) using `THREE.CubeCamera` + `WebGLCubeRenderTarget` + GLSL cubemap-to-equirectangular projection shader with ACES Filmic tone mapping and sRGB output.
   - Supports configurable output resolutions (`2048×1024` Preview and `4096×2048` Standard default) with proper GPU resource disposal.

3. **Dual View Mode & Scene Synchronization (`src/components/studio/VisualizerStudio.tsx`)**
   - Mode switch: `"360° View"` (default customer-facing mode) and `"3D Editor"` (salesperson geometry & PBR editor).
   - Tracks `sceneVersion` and `PanoramaMetadata` (timestamp, resolution, outdated status), marking the panorama outdated on tile/layout/material/lighting edits and providing a debounced `"Refresh 360° Preview"` action with progress bar.
   - Preserves `localStorage` project Save/Reset and restores scene version synchronization.

### Tests Executed

- `npx tsc --noEmit`: **Passed** (0 errors).
- `npm test` (`vitest run`): **9/9 tests passed** (`uvAndMaterial.test.ts` + `panoramaGenerator.test.ts`).
- `npm run build` (`next build`): **Passed** (0 errors, 0 warnings).

---

## Milestone: Phases 2–7 — Tile Customization, Multi-Room Engine, Ambiance Studio, Customer Upload, Video Studio & Instant Sharing

**Status:** Implemented & Build/Test-Verified

### Completed Features
1. **Phase 2 — Tile Customization (`src/lib/three/uvAndMaterial.ts`, `src/lib/three/tileTextureGenerator.ts`, `src/components/studio/VisualizerStudio.tsx`)**
   - Added `1200×1200 mm` standard dimension, custom dimension unit conversion (`mm`, `cm`, `in`, `ft`), `chevron` pattern, `bookmatchMode` (`quad`, `horizontal`, `vertical`), Undo/Redo history stack, and real-time Tile Cutting & Edge-Piece Simulation readout.
2. **Phase 3 — Ambiance Engine & Multi-Room 3D Templates (`src/data/ambiances.ts`, `src/data/rooms.ts`, `src/components/three/RoomScene.tsx`)**
   - Added 6 Ambiance Studio presets (Modern Bright Daylight, Luxury Hotel Warm, Golden Hour Sunset, Minimalist Soft Daylight, Scandinavian Nordic Cool, Evening Architectural) preserving all tile/grout assignments.
   - Added 6 genuine 3D room templates: `Modern Luxury Bathroom`, `Minimalist Spa Bathroom`, `Modern Living Room`, `Modern Modular Kitchen`, `Master Bedroom Suite`, and `Commercial Hotel Lobby`.
3. **Phase 4 — Customer Tile Upload & Python PDF Ingestion (`src/components/studio/TileUploadModal.tsx`, `services/ingestion/ingest_catalogue.py`)**
   - In-browser photo & mobile camera (`capture="environment"`) tile upload with 90° rotation, zoom-crop, brightness/contrast controls, and instant 3D surface application.
   - Python PyMuPDF + OpenCV + Pillow catalogue extraction & perceptual deduplication script (`ASSET_INGESTION.md`).
4. **Phase 5 & 6 — Video Studio & Blender/FFmpeg Worker (`src/components/studio/VideoStudioPanel.tsx`, `services/render-worker/`)**
   - Live 3D walkthrough recording (`MediaRecorder`) from the WebGL canvas + Cloud Blender Cycles & FFmpeg MP4 render job queueing (`RENDERING_PIPELINE.md`).
5. **Phase 7 — Instant Customer Sharing & Supabase Schema (`src/components/studio/ShareDesignModal.tsx`, `src/app/design/[id]/page.tsx`, `supabase/migrations/001_initial_schema.sql`)**
   - Public `/design/[id]` customer presentation page with Immersive 360° Viewer, tile breakdown, WhatsApp sharing, QR presentation, and Enquiry capture (`POST /api/enquiries`).
   - Full Supabase PostgreSQL DDL migration (`DATABASE_SCHEMA.md`) and PWA manifest (`public/manifest.webmanifest`).

### Tests Executed
- `npm test` (`vitest run`): **12/12 tests passed**
- `npx tsc --noEmit`: **Passed (0 errors)**
- `npm run build` (`next build`): **Passed (0 errors)**
