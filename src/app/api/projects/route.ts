import { NextRequest, NextResponse } from 'next/server';
import { saveSharedProject } from '@/lib/share/projectStore';
import { SceneConfig } from '@/types/scene';
import type { CustomDesignConfig, DesignModuleType } from '@/modules/custom-design/types';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      moduleType?: DesignModuleType;
      scene?: SceneConfig;
      customDesign?: CustomDesignConfig;
      panoramaDataUrl?: string | null;
    };

    const isCustom = body?.moduleType === 'custom_design' && Boolean(body.customDesign);
    const isPredefined = Boolean(body?.scene && body.scene.surfaces);

    if (!isCustom && !isPredefined) {
      return NextResponse.json({ error: 'Invalid project payload' }, { status: 400 });
    }

    const publicProjectId = `vrm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const record = saveSharedProject({
      publicProjectId,
      moduleType: isCustom ? 'custom_design' : 'predefined_template',
      scene: body.scene,
      customDesign: body.customDesign,
      panoramaDataUrl: body.panoramaDataUrl ?? null,
      revoked: false,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({
      publicProjectId: record.publicProjectId,
      moduleType: record.moduleType,
      sharePath: `/design/${record.publicProjectId}`,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to publish project' }, { status: 500 });
  }
}
