"""
Varmora 3D Experience — Background Render Queue Worker (Blender Cycles + FFmpeg).

Polls queued render jobs, executes blender_render.py, encodes MP4 videos via FFmpeg,
and updates job status with idempotent retries.
"""

from __future__ import annotations

import json
import subprocess
import time
from pathlib import Path
from typing import Any, Dict


def encode_mp4_ffmpeg(frames_pattern: str, output_mp4: str, fps: int = 30, aspect: str = "16:9") -> None:
    scale_filter = "scale=1920:1080" if aspect == "16:9" else "scale=1080:1920"
    cmd = [
        "ffmpeg",
        "-y",
        "-framerate",
        str(fps),
        "-i",
        frames_pattern,
        "-vf",
        scale_filter,
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-preset",
        "slow",
        "-crf",
        "18",
        output_mp4,
    ]
    subprocess.run(cmd, check=True)


def process_job(job: Dict[str, Any], work_dir: Path, max_retries: int = 2) -> Dict[str, Any]:
    job_id = job["id"]
    scene_path = work_dir / f"{job_id}_scene.json"
    scene_path.write_text(json.dumps(job["sceneConfig"], indent=2), encoding="utf-8")
    out_path = work_dir / f"{job_id}_output.png"

    last_error = ""
    for attempt in range(1, max_retries + 2):
        try:
            subprocess.run(
                [
                    "blender",
                    "--background",
                    "--python",
                    str(Path(__file__).parent / "blender_render.py"),
                    "--",
                    "--scene",
                    str(scene_path),
                    "--mode",
                    job.get("mode", "panorama_4k"),
                    "--out",
                    str(out_path),
                ],
                check=True,
            )
            return {"id": job_id, "status": "completed", "output": str(out_path), "attempts": attempt}
        except Exception as exc:  # noqa: BLE001
            last_error = str(exc)
            time.sleep(2)

    return {"id": job_id, "status": "failed", "error": last_error}
