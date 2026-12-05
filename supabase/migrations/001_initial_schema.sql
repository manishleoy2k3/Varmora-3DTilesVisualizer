-- Varmora 3D Experience — Supabase PostgreSQL Initial Schema
-- Nandi / Exclusive Varmora Tiles & Granite, Patna, Bihar, India

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users & Roles
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'salesperson')),
  showroom_location TEXT DEFAULT 'Patna, Bihar',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Customers
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  city TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Room Templates & Surfaces
CREATE TABLE IF NOT EXISTS room_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  width_m NUMERIC(6,2) NOT NULL,
  depth_m NUMERIC(6,2) NOT NULL,
  height_m NUMERIC(6,2) NOT NULL,
  glb_asset_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id TEXT NOT NULL REFERENCES room_templates(id),
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS room_surfaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id TEXT NOT NULL REFERENCES room_templates(id) ON DELETE CASCADE,
  surface_key TEXT NOT NULL,
  label TEXT NOT NULL,
  width_m NUMERIC(6,2) NOT NULL,
  height_m NUMERIC(6,2) NOT NULL,
  compatible_application TEXT NOT NULL CHECK (compatible_application IN ('floor', 'wall', 'both')),
  UNIQUE(template_id, surface_key)
);

CREATE TABLE IF NOT EXISTS room_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id TEXT NOT NULL REFERENCES room_templates(id) ON DELETE CASCADE,
  asset_name TEXT NOT NULL,
  storage_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Ambiances & Presets
CREATE TABLE IF NOT EXISTS ambiances (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  style TEXT NOT NULL,
  mood TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ambiance_presets (
  id TEXT PRIMARY KEY,
  ambiance_id TEXT NOT NULL REFERENCES ambiances(id) ON DELETE CASCADE,
  lighting_preset TEXT NOT NULL,
  intensity NUMERIC(4,2) NOT NULL DEFAULT 1.0,
  color_temp_hex TEXT NOT NULL,
  ambient_hex TEXT NOT NULL,
  sun_position JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Catalogues, Tiles & Uploads
CREATE TABLE IF NOT EXISTS catalogues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  source_url TEXT,
  storage_key TEXT,
  rights_verified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tiles (
  id TEXT PRIMARY KEY,
  catalogue_id UUID REFERENCES catalogues(id) ON DELETE SET NULL,
  product_code TEXT NOT NULL,
  name TEXT NOT NULL,
  collection TEXT NOT NULL,
  width_mm INTEGER NOT NULL,
  height_mm INTEGER NOT NULL,
  color TEXT,
  finish TEXT NOT NULL,
  surface_type TEXT,
  application TEXT NOT NULL CHECK (application IN ('floor', 'wall', 'both')),
  source_page INTEGER,
  approval_status TEXT NOT NULL DEFAULT 'approved' CHECK (approval_status IN ('pending_review', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tile_textures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tile_id TEXT NOT NULL REFERENCES tiles(id) ON DELETE CASCADE,
  albedo_key TEXT NOT NULL,
  normal_key TEXT,
  roughness_key TEXT,
  displacement_key TEXT,
  resolution_px INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tile_uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  original_filename TEXT NOT NULL,
  storage_key TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK (source_type IN ('photo', 'camera', 'pdf')),
  consent_accepted BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS texture_processing_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  upload_id UUID NOT NULL REFERENCES tile_uploads(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
  result_tile_id TEXT REFERENCES tiles(id) ON DELETE SET NULL,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Projects & Canonical Versions
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  room_template_id TEXT NOT NULL,
  is_public BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS project_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  scene_config JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(project_id, version_number)
);

CREATE TABLE IF NOT EXISTS project_surfaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_version_id UUID NOT NULL REFERENCES project_versions(id) ON DELETE CASCADE,
  surface_key TEXT NOT NULL,
  tile_id TEXT NOT NULL,
  dimensions_mm JSONB NOT NULL,
  arrangement TEXT NOT NULL,
  rotation_deg INTEGER NOT NULL,
  grout JSONB NOT NULL,
  material JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS project_ambiance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_version_id UUID NOT NULL REFERENCES project_versions(id) ON DELETE CASCADE,
  ambiance_id TEXT NOT NULL,
  lighting_preset TEXT NOT NULL,
  intensity NUMERIC(4,2) NOT NULL DEFAULT 1.0
);

-- 7. Render Jobs & Generated Media
CREATE TABLE IF NOT EXISTS render_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  project_version_id UUID REFERENCES project_versions(id) ON DELETE SET NULL,
  job_type TEXT NOT NULL CHECK (job_type IN ('still_4k', 'panorama_4k', 'panorama_8k', 'video_walkthrough')),
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'encoding', 'completed', 'failed')),
  attempts INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS render_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  render_job_id UUID NOT NULL REFERENCES render_jobs(id) ON DELETE CASCADE,
  storage_key TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  width_px INTEGER,
  height_px INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS generated_panoramas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  render_job_id UUID REFERENCES render_jobs(id) ON DELETE SET NULL,
  storage_key TEXT NOT NULL,
  width_px INTEGER NOT NULL,
  height_px INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS generated_videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  render_job_id UUID REFERENCES render_jobs(id) ON DELETE SET NULL,
  storage_key TEXT NOT NULL,
  aspect_ratio TEXT NOT NULL,
  duration_seconds INTEGER NOT NULL,
  resolution TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Public Sharing, Enquiries & Audit
CREATE TABLE IF NOT EXISTS public_share_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  public_project_id TEXT UNIQUE NOT NULL,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  revoked BOOLEAN NOT NULL DEFAULT false,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS enquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  public_project_id TEXT,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_projects_owner ON projects(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_render_jobs_status ON render_jobs(status);
CREATE INDEX IF NOT EXISTS idx_public_share_lookup ON public_share_links(public_project_id) WHERE revoked = false;
CREATE INDEX IF NOT EXISTS idx_enquiries_project ON enquiries(public_project_id);

-- Row Level Security
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public_share_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE enquiries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Salespeople manage own projects" ON projects
  FOR ALL USING (auth.uid() = owner_user_id);

CREATE POLICY "Public read non-revoked share links" ON public_share_links
  FOR SELECT USING (revoked = false AND (expires_at IS NULL OR expires_at > now()));

CREATE POLICY "Anyone can submit enquiry" ON enquiries
  FOR INSERT WITH CHECK (true);
