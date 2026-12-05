# Varmora 3D Experience — System Architecture

## 1. Overview
Varmora 3D Experience is a commercial-grade interior tile visualization platform built for **Nandi / Exclusive Varmora Tiles & Granite (Patna, Bihar, India)**. It uses a **Hybrid Rendering Architecture** where both real-time browser rendering and offline photorealistic rendering consume a single canonical, versioned `SceneConfig` JSON model.

## 2. Hybrid Rendering Architecture

```
+-------------------------------------------------------------------+
|                        Frontend (Next.js 15)                      |
|  - VisualizerStudio (360° Mode + 3D Editor Mode + Video Studio)   |
|  - Three.js / React Three Fiber (Real-Time PBR & UV Engine)       |
|  - Immersive360Viewer (Equirectangular Sphere + Gyro + Touch)     |
|  - Customer Presentation (/design/[publicProjectId])              |
+---------------------------------+---------------------------------+
                                  | Canonical SceneConfig (JSON)
                                  v
+-------------------------------------------------------------------+
|                  Backend APIs & Persistence                       |
|  - Next.js App Router API Routes (/api/projects, /api/enquiries)  |
|  - Supabase PostgreSQL (RLS, Auth, Project Versions, Render Jobs) |
|  - Object Storage (Cloudflare R2 / Supabase Storage)              |
+---------------------------------+---------------------------------+
                                  | Render Job Queue
          +-----------------------+-----------------------+
          v                                               v
+-------------------------+                 +-------------------------+
| Python Ingestion Worker |                 | Blender + FFmpeg Worker |
| - PyMuPDF (PDF extract) |                 | - Cycles 4K/8K Stills   |
| - OpenCV + Pillow       |                 | - 8K Equirectangular    |
| - Seamless Texture Prep |                 | - 1080p/4K MP4 Videos   |
+-------------------------+                 +-------------------------+
```

## 3. Core Modules
- `src/types/scene.ts`: Canonical `SceneConfig`, `SurfaceConfig`, `AmbianceConfig`, `TileProduct`, `RoomTemplate`, `PanoramaMetadata`, `RenderQuality`.
- `src/data/tiles.ts` & `src/data/rooms.ts` & `src/data/ambiances.ts`: Varmora catalogue products, 3D room definitions, and ambiance presets.
- `src/lib/three/uvAndMaterial.ts`: Real-world UV math, unit conversions (mm, cm, in, ft), tile cutting & waste estimator, and canonical scene serialization.
- `src/lib/three/tileTextureGenerator.ts`: Procedural & image-backed PBR texture generator (albedo, bump/normal, roughness) supporting straight, brick, staggered, diagonal, herringbone, chevron, and bookmatch patterns.
- `src/lib/three/panoramaGenerator.ts`: Cubemap-to-equirectangular GLSL projection pipeline.
- `src/components/three/`: `BathroomRoom.tsx`, `RoomScene.tsx` (multi-room 3D geometry), `TiledSurface.tsx`, `SceneRig.tsx`, `Immersive360Viewer.tsx`, `RoomPanoramaCapture.tsx`.
- `src/components/studio/`: `VisualizerStudio.tsx`, `TileUploadModal.tsx`, `VideoStudioPanel.tsx`, `ShareDesignModal.tsx`.
- `src/app/design/[id]/page.tsx`: Public customer presentation & enquiry page.
- `services/ingestion/`: Python PyMuPDF + OpenCV + Pillow tile extraction service.
- `services/render-worker/`: Python + Blender Cycles + FFmpeg headless rendering worker.
