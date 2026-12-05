import { NextRequest, NextResponse } from 'next/server';
import { saveSharedProject } from '@/lib/share/projectStore';
import { SceneConfig } from '@/types/scene';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      scene?: SceneConfig;
      panoramaDataUrl?: string | null;
    };
    if (!body?.scene || !body.scene.surfaces) {
      return NextResponse.json({ error: 'Invalid scene payload' }, { status: 400 });
    }

    const publicProjectId = `vrm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const record = saveSharedProject({
      publicProjectId,
      scene: body.scene,
      panoramaDataUrl: body.panoramaDataUrl ?? null,
      revoked: false,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({
      publicProjectId: record.publicProjectId,
      sharePath: `/design/${record.publicProjectId}`,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to publish project' }, { status: 500 });
  }
}
