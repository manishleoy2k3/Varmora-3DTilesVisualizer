import fs from 'node:fs';
import path from 'node:path';
import { SceneConfig } from '@/types/scene';
import type { CustomDesignConfig, DesignModuleType } from '@/modules/custom-design/types';

export interface SharedProjectRecord {
  publicProjectId: string;
  moduleType?: DesignModuleType;
  scene?: SceneConfig;
  customDesign?: CustomDesignConfig;
  panoramaDataUrl?: string | null;
  revoked: boolean;
  createdAt: string;
}

export interface CustomerEnquiryRecord {
  id: string;
  publicProjectId: string;
  name: string;
  phone: string;
  message: string;
  createdAt: string;
}

export interface RenderJobRecord {
  jobId: string;
  projectId: string;
  type: string;
  status: 'queued' | 'processing' | 'encoding' | 'completed' | 'failed';
  payload: Record<string, unknown>;
  createdAt: string;
}

const DATA_DIR = '/tmp/varmora-3d-store';

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function saveSharedProject(record: SharedProjectRecord): SharedProjectRecord {
  ensureDir();
  const file = path.join(DATA_DIR, `project_${record.publicProjectId}.json`);
  fs.writeFileSync(file, JSON.stringify(record), 'utf-8');
  return record;
}

export function getSharedProject(publicProjectId: string): SharedProjectRecord | null {
  ensureDir();
  const safeId = publicProjectId.replace(/[^a-zA-Z0-9_-]/g, '');
  const file = path.join(DATA_DIR, `project_${safeId}.json`);
  if (!fs.existsSync(file)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf-8')) as SharedProjectRecord;
    if (parsed.revoked) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveEnquiry(enquiry: CustomerEnquiryRecord): CustomerEnquiryRecord {
  ensureDir();
  const file = path.join(DATA_DIR, 'enquiries.json');
  const existing: CustomerEnquiryRecord[] = fs.existsSync(file)
    ? JSON.parse(fs.readFileSync(file, 'utf-8'))
    : [];
  existing.unshift(enquiry);
  fs.writeFileSync(file, JSON.stringify(existing, null, 2), 'utf-8');
  return enquiry;
}

export function saveRenderJob(job: RenderJobRecord): RenderJobRecord {
  ensureDir();
  const file = path.join(DATA_DIR, 'render_jobs.json');
  const existing: RenderJobRecord[] = fs.existsSync(file)
    ? JSON.parse(fs.readFileSync(file, 'utf-8'))
    : [];
  existing.unshift(job);
  fs.writeFileSync(file, JSON.stringify(existing, null, 2), 'utf-8');
  return job;
}
