"""
Varmora 3D Experience — Official Catalogue & Customer PDF Tile Ingestion Service.

Uses PyMuPDF (fitz), OpenCV, and Pillow to:
1. Extract embedded images from authorized Varmora or customer PDF catalogues.
2. Filter out non-tile assets (tiny icons, logos, low-res thumbnails).
3. Detect tile boundaries and apply perspective correction where applicable.
4. Deduplicate textures via perceptual difference hashing (dHash).
5. Export clean PNG/WebP tile textures + structured JSON metadata for manual review & approval.
"""

from __future__ import annotations

import argparse
import json
import os
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import List, Optional

import cv2
import fitz  # PyMuPDF
import numpy as np
from PIL import Image


@dataclass
class ExtractedTileCandidate:
    id: str
    source_pdf: str
    source_page: int
    image_path: str
    width_px: int
    height_px: int
    dhash: str
    quality_ok: bool
    approval_status: str = "pending_review"


def compute_dhash(image_bgr: np.ndarray, hash_size: int = 8) -> str:
    gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)
    resized = cv2.resize(gray, (hash_size + 1, hash_size))
    diff = resized[:, 1:] > resized[:, :-1]
    bits = "".join("1" if v else "0" for v in diff.flatten())
    return f"{int(bits, 2):016x}"


def perspective_correct_tile(image_bgr: np.ndarray) -> np.ndarray:
    """Detect largest quadrilateral contour if present and warp to a clean rectangle."""
    gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    edges = cv2.Canny(blurred, 50, 150)
    contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return image_bgr

    img_area = image_bgr.shape[0] * image_bgr.shape[1]
    largest = max(contours, key=cv2.contourArea)
    if cv2.contourArea(largest) < img_area * 0.45:
        return image_bgr

    peri = cv2.arcLength(largest, True)
    approx = cv2.approxPolyDP(largest, 0.02 * peri, True)
    if len(approx) != 4:
        return image_bgr

    pts = approx.reshape(4, 2).astype("float32")
    s = pts.sum(axis=1)
    diff = np.diff(pts, axis=1)
    rect = np.array(
        [
            pts[np.argmin(s)],
            pts[np.argmin(diff)],
            pts[np.argmax(s)],
            pts[np.argmax(diff)],
        ],
        dtype="float32",
    )
    h, w = image_bgr.shape[:2]
    dst = np.array([[0, 0], [w - 1, 0], [w - 1, h - 1], [0, h - 1]], dtype="float32")
    matrix = cv2.getPerspectiveTransform(rect, dst)
    return cv2.warpPerspective(image_bgr, matrix, (w, h))


def extract_tiles_from_pdf(
    pdf_path: str,
    output_dir: str,
    min_dimension_px: int = 400,
    apply_perspective_fix: bool = False,
) -> List[ExtractedTileCandidate]:
    pdf_file = Path(pdf_path)
    out_root = Path(output_dir)
    out_root.mkdir(parents=True, exist_ok=True)

    doc = fitz.open(str(pdf_file))
    seen_hashes: set[str] = set()
    candidates: List[ExtractedTileCandidate] = []

    for page_idx in range(len(doc)):
        page = doc[page_idx]
        images = page.get_images(full=True)
        for img_idx, img_info in enumerate(images):
            xref = img_info[0]
            base_img = doc.extract_image(xref)
            img_bytes = base_img["image"]
            np_arr = np.frombuffer(img_bytes, np.uint8)
            bgr = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
            if bgr is None:
                continue

            h, w = bgr.shape[:2]
            if w < min_dimension_px or h < min_dimension_px:
                continue

            if apply_perspective_fix:
                bgr = perspective_correct_tile(bgr)

            dhash = compute_dhash(bgr)
            if dhash in seen_hashes:
                continue
            seen_hashes.add(dhash)

            candidate_id = f"{pdf_file.stem}_p{page_idx + 1}_{img_idx + 1}"
            out_img_path = out_root / f"{candidate_id}.webp"

            rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
            Image.fromarray(rgb).save(str(out_img_path), format="WEBP", quality=92)

            candidates.append(
                ExtractedTileCandidate(
                    id=candidate_id,
                    source_pdf=pdf_file.name,
                    source_page=page_idx + 1,
                    image_path=str(out_img_path),
                    width_px=w,
                    height_px=h,
                    dhash=dhash,
                    quality_ok=(w >= 800 and h >= 800),
                )
            )

    manifest_path = out_root / f"{pdf_file.stem}_manifest.json"
    manifest_path.write_text(
        json.dumps([asdict(c) for c in candidates], indent=2), encoding="utf-8"
    )
    return candidates


def main(argv: Optional[List[str]] = None) -> None:
    parser = argparse.ArgumentParser(description="Extract tile textures from PDF catalogues.")
    parser.add_argument("pdf", help="Path to authorized PDF catalogue")
    parser.add_argument("--out", default="./extracted_tiles", help="Output directory")
    parser.add_argument("--min-px", type=int, default=400, help="Minimum width/height in px")
    parser.add_argument("--perspective", action="store_true", help="Apply contour perspective fix")
    args = parser.parse_args(argv)

    results = extract_tiles_from_pdf(
        args.pdf, args.out, min_dimension_px=args.min_px, apply_perspective_fix=args.perspective
    )
    print(f"Extracted {len(results)} unique tile candidates into {args.out}")


if __name__ == "__main__":
    main()
