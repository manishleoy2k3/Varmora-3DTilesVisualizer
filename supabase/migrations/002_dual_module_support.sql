-- Varmora 3D Experience — Dual-Module Support Migration (Non-Destructive)
-- Extends projects and project_versions to support both:
--   1. 'predefined_template' (Module 1: Pre-Designed Spaces — existing default)
--   2. 'custom_design'       (Module 2: Create Your Own Space)

ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS module_type TEXT NOT NULL DEFAULT 'predefined_template'
  CHECK (module_type IN ('predefined_template', 'custom_design'));

ALTER TABLE project_versions
  ADD COLUMN IF NOT EXISTS custom_layout JSONB;

CREATE INDEX IF NOT EXISTS idx_projects_module_type ON projects(module_type);

COMMENT ON COLUMN projects.module_type IS 'Identifies whether the project belongs to Pre-Designed Spaces (predefined_template) or Create Your Own Space (custom_design).';
COMMENT ON COLUMN project_versions.custom_layout IS 'Stores the 2D floorplan, walls, partitions, openings, and custom fixture placement for custom_design projects.';
