/**
 * POST   /api/resumes/[id]/share — Generate a share link for a resume
 * DELETE /api/resumes/[id]/share — Revoke (disable) an existing share link
 */
import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '../../../../../lib/supabase-server';
import { enableShare, disableShare } from '../../../../../lib/resumeManager';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_request: Request, context: RouteContext) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: resumeId } = await context.params;
    const { shareToken } = await enableShare(supabase, user.id, resumeId);

    return NextResponse.json({ shareToken, shareUrl: `/r/${shareToken}` });
  } catch (err: any) {
    const message = err.message ?? 'Internal error';
    const status = message === 'Resume not found' ? 404 : 500;
    if (status === 500) console.error('POST /api/resumes/[id]/share error:', err);
    return NextResponse.json({ error: message }, { status });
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
    await disableShare(supabase, user.id, resumeId);

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('DELETE /api/resumes/[id]/share error:', err);
    return NextResponse.json({ error: err.message ?? 'Internal error' }, { status: 500 });
  }
}
