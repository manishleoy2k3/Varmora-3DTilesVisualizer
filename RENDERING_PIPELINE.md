# Varmora 3D Experience — Hybrid Rendering Pipeline

## 1. Real-Time Browser Engine (Three.js + React Three Fiber)
- Renders live 3D rooms (`BathroomRoom.tsx`, `RoomScene.tsx`) with real-world UV scaling, PBR normal/roughness/clearcoat, grout geometry, and 6 ambiance presets.
- Generates live 2:1 equirectangular panoramas via `THREE.CubeCamera` + GLSL projection (`panoramaGenerator.ts`) at `2048×1024` (Standard) and `4096×2048` (High).
- Exports live 3D walkthrough videos via `MediaRecorder` (`VideoStudioPanel.tsx`).

## 2. Offline Photorealistic Pipeline (Blender Cycles + FFmpeg)
Implemented in [blender_render.py](file:///Users/manishkumar/Downloads/workspace/Varmora-3DTilesVisualizer/services/render-worker/blender_render.py) and [worker.py](file:///Users/manishkumar/Downloads/workspace/Varmora-3DTilesVisualizer/services/render-worker/worker.py):
- Consumes the exact same canonical `SceneConfig` JSON.
- Supports quality tiers:
  - Draft (`1024×512`)
  - Standard (`2048×1024`)
  - High (`4096×2048`)
  - Ultra (`6144×3072`)
  - 8K Final (`8192×4096`)
- Uses Blender Cycles with AgX color management, denoising, and `EQUIRECTANGULAR` panoramic camera.
- Uses FFmpeg (`libx264`, `yuv420p`, CRF 18) for `16:9` and `9:16` MP4 video assembly.
- Note: Requires a dedicated worker host with `blender` and `ffmpeg` binaries installed; never executed inside Vercel serverless functions.
