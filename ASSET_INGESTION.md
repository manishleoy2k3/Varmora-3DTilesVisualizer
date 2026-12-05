# Varmora 3D Experience — Asset & PDF Ingestion Pipeline

## 1. Customer Photo / Mobile Camera Ingestion (In-Browser)
Implemented in [TileUploadModal.tsx](file:///Users/manishkumar/Downloads/workspace/Varmora-3DTilesVisualizer/src/components/studio/TileUploadModal.tsx):
- Supports file upload and direct mobile camera capture (`capture="environment"`).
- Interactive 90° rotation, zoom-crop, brightness, and contrast calibration.
- Captures user consent and tile metadata (name, code, dimensions in mm, finish, application).
- Outputs a processed texture applied immediately to any 3D surface via `TiledSurface`.

## 2. Official & Customer PDF Catalogue Ingestion (Python Service)
Implemented in [ingest_catalogue.py](file:///Users/manishkumar/Downloads/workspace/Varmora-3DTilesVisualizer/services/ingestion/ingest_catalogue.py):
- Uses **PyMuPDF (`fitz`)** to extract embedded images from authorized Varmora (`https://varmora.com/catalogues/tiles/catalogues`) or customer PDFs.
- Filters out small UI icons/thumbnails (`--min-px 400`).
- Uses **OpenCV** (`perspective_correct_tile`) for optional quadrilateral boundary detection & perspective warp.
- Deduplicates extracted tiles using 64-bit perceptual difference hashing (`dhash`).
- Exports WebP textures + a `_manifest.json` with `approval_status: "pending_review"` so no unverified or copyrighted asset is auto-published without authorization.

### Running Locally
```bash
cd services/ingestion
pip install -r requirements.txt
python ingest_catalogue.py /path/to/varmora_catalogue.pdf --out ./extracted_tiles
```
