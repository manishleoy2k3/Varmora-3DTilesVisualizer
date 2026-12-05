import { NextRequest, NextResponse } from 'next/server';
import { saveRenderJob } from '@/lib/share/projectStore';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const job = saveRenderJob({
      jobId: `job-${Date.now().toString(36)}`,
      projectId: String(body.projectId ?? 'default'),
      type: String(body.type ?? 'panorama_4k'),
      status: 'queued',
      payload: body,
      createdAt: new Date().toISOString(),
    });
    return NextResponse.json(job);
  } catch {
    return NextResponse.json({ error: 'Failed to queue render job' }, { status: 500 });
  }
}
