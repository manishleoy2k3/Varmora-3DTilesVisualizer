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
