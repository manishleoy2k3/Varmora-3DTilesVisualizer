# Varmora 3D Experience — Database Schema (Supabase PostgreSQL)

All project, customer, catalogue, render job, and enquiry data is stored in normalized PostgreSQL tables with Row-Level Security (RLS) and foreign-key integrity. Large binary assets (textures, 4K/8K panoramas, MP4 videos, PDFs) are stored in Object Storage (Cloudflare R2 / Supabase Storage) and referenced by URL/key.

See [001_initial_schema.sql](file:///Users/manishkumar/Downloads/workspace/Varmora-3DTilesVisualizer/supabase/migrations/001_initial_schema.sql) for the executable DDL migration.

## Core Tables

| Domain | Tables |
|---|---|
| Identity & CRM | `users`, `customers`, `audit_logs` |
| Rooms & Ambiance | `room_templates`, `room_surfaces`, `room_assets`, `ambiances`, `ambiance_presets` |
| Tile Catalogue & Uploads | `catalogues`, `tiles`, `tile_textures`, `tile_uploads`, `texture_processing_jobs` |
| Projects & Versioning | `projects`, `project_versions`, `project_surfaces`, `project_ambiance` |
| Rendering & Media | `render_jobs`, `render_assets`, `generated_panoramas`, `generated_videos` |
| Sharing & Leads | `public_share_links`, `enquiries` |

## Key Security & Integrity Rules
- **Row-Level Security (RLS)** enabled on all tables.
- Salespeople can only read/write their own `customers`, `projects`, and `enquiries` unless they have the `admin` role.
- `public_share_links` exposes read-only access to non-revoked, non-expired shared projects via `public_project_id` without exposing internal customer PII.
- `project_versions.scene_config` stores the canonical versioned JSON (`SceneConfig`) used by both Three.js and Blender Cycles.
