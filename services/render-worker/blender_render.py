"""
Varmora 3D Experience — Headless Blender Cycles Rendering Script.

Invoked by worker.py with a canonical SceneConfig JSON file:
  blender --background --python blender_render.py -- --scene scene.json --mode panorama_8k --out out.png
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

try:
    import bpy  # type: ignore
except ImportError:
    bpy = None  # Allows syntax/import checks outside Blender


QUALITY_RESOLUTIONS = {
    "draft": (1024, 512),
    "standard": (2048, 1024),
    "high": (4096, 2048),
    "ultra": (6144, 3072),
    "8k_final": (8192, 4096),
}


def parse_args() -> argparse.Namespace:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--scene", required=True, help="Path to canonical SceneConfig JSON")
    parser.add_argument("--mode", default="panorama_4k", help="still_4k | panorama_4k | panorama_8k | video_frames")
    parser.add_argument("--out", required=True, help="Output file or frame directory")
    parser.add_argument("--samples", type=int, default=128)
    return parser.parse_args(argv)


def configure_cycles(scene, width: int, height: int, samples: int, is_equirect: bool) -> None:
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "AgX"

    if is_equirect and scene.camera and scene.camera.data:
        cam = scene.camera.data
        cam.type = "PANO"
        cam.panorama_type = "EQUIRECTANGULAR"
        cam.latitude_min = -math.pi / 2
        cam.latitude_max = math.pi / 2
        cam.longitude_min = -math.pi
        cam.longitude_max = math.pi


def main() -> None:
    if bpy is None:
        raise RuntimeError("This script must be executed inside Blender (--background --python).")

    args = parse_args()
    config = json.loads(Path(args.scene).read_text(encoding="utf-8"))

    bpy.ops.wm.read_factory_settings(use_empty=True)
    b_scene = bpy.context.scene

    # Create camera at standing eye level inside the room
    cam_data = bpy.data.cameras.new("VarmoraCam")
    cam_obj = bpy.data.objects.new("VarmoraCam", cam_data)
    b_scene.collection.objects.link(cam_obj)
    b_scene.camera = cam_obj
    cam_obj.location = (0.25, -0.35, 1.55)
    cam_obj.rotation_euler = (math.pi / 2, 0.0, 0.0)

    is_pano = args.mode.startswith("panorama")
    if args.mode == "panorama_8k":
        w, h = QUALITY_RESOLUTIONS["8k_final"]
    elif args.mode == "panorama_4k":
        w, h = QUALITY_RESOLUTIONS["high"]
    else:
        w, h = (3840, 2160)

    configure_cycles(b_scene, w, h, args.samples, is_pano)

    # Lighting from canonical scene
    light_data = bpy.data.lights.new("SunKey", type="SUN")
    light_data.energy = float(config.get("lighting", {}).get("intensity", 1.0)) * 3.0
    light_obj = bpy.data.objects.new("SunKey", light_data)
    b_scene.collection.objects.link(light_obj)
    light_obj.location = (-2.2, 1.8, 3.4)

    b_scene.render.filepath = str(Path(args.out).resolve())
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main()
