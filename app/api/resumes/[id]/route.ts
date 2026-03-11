/**
 * GET    /api/resumes/[id] — Get a single resume (for reopening from dashboard)
 * PATCH  /api/resumes/[id] — Rename a resume
 * DELETE /api/resumes/[id] — Delete a resume
 */
import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '../../../../lib/supabase-server';
import { renameResume, deleteResume } from '../../../../lib/resumeManager';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: resumeId } = await context.params;
    const { data, error } = await supabase
      .from('resumes')
      .select('id, user_id, name, html_content, profile_data, ats_score, template_id, created_at, updated_at')
      .eq('id', resumeId)
      .eq('user_id', user.id)
      .single();

    if (error || !data) {
      return NextResponse.json({ error: 'Resume not found' }, { status: 404 });
    }

    return NextResponse.json({ resume: data });
  } catch (err: any) {
    console.error('GET /api/resumes/[id] error:', err);
    return NextResponse.json({ error: err.message ?? 'Internal error' }, { status: 500 });
  }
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
    const atsScoreData = body.ats_score as Record<string, unknown> | undefined;

    if (!name && !atsScoreData) {
      return NextResponse.json({ error: 'Name or ats_score is required' }, { status: 400 });
    }

    if (name) {
      await renameResume(supabase, user.id, resumeId, name);
    }

    if (atsScoreData) {
      const { error } = await supabase
        .from('resumes')
        .update({ ats_score: atsScoreData, updated_at: new Date().toISOString() })
        .eq('id', resumeId)
        .eq('user_id', user.id);
      if (error) throw new Error(error.message);
    }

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
