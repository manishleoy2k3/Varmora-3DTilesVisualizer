import { NextRequest, NextResponse } from 'next/server';
import { getSharedProject } from '@/lib/share/projectStore';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const project = getSharedProject(id);
  if (!project) {
    return NextResponse.json({ error: 'Design not found or link revoked' }, { status: 404 });
  }
  return NextResponse.json(project);
}
