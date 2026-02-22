/**
 * PATCH /api/resumes/[id] — Rename a resume
 * DELETE /api/resumes/[id] — Delete a resume
 */
import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '../../../../lib/supabase-server';
import { renameResume, deleteResume } from '../../../../lib/resumeManager';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: resumeId } = await context.params;
    const body = await request.json().catch(() => ({}));
    const name = body.name as string | undefined;

    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    await renameResume(supabase, user.id, resumeId, name);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('PATCH /api/resumes/[id] error:', err);
    return NextResponse.json({ error: err.message ?? 'Internal error' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: resumeId } = await context.params;
    await deleteResume(supabase, user.id, resumeId);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('DELETE /api/resumes/[id] error:', err);
    return NextResponse.json({ error: err.message ?? 'Internal error' }, { status: 500 });
  }
}
