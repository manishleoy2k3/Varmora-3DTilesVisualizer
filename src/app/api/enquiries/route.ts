import { NextRequest, NextResponse } from 'next/server';
import { saveEnquiry } from '@/lib/share/projectStore';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      publicProjectId?: string;
      name?: string;
      phone?: string;
      message?: string;
    };

    if (!body.name?.trim() || !body.phone?.trim()) {
      return NextResponse.json(
        { error: 'Name and phone number are required' },
        { status: 400 }
      );
    }

    const saved = saveEnquiry({
      id: `enq-${Date.now().toString(36)}`,
      publicProjectId: body.publicProjectId ?? 'direct',
      name: body.name.trim(),
      phone: body.phone.trim(),
      message: (body.message ?? '').trim(),
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, enquiry: saved });
  } catch {
    return NextResponse.json({ error: 'Failed to submit enquiry' }, { status: 500 });
  }
}
