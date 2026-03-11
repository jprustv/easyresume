import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '../../../../../lib/supabase-server';
import {
  getCoverLetter,
  upsertCoverLetter,
} from '../../../../../lib/coverLetterManager';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: resumeId } = await context.params;
    const coverLetter = await getCoverLetter(supabase, user.id, resumeId);

    return NextResponse.json({ coverLetter });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal error';
    console.error('GET /api/resumes/[id]/cover-letter error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: resumeId } = await context.params;
    const body = await request.json().catch(() => ({}));
    const { html, content } = body as { html?: string; content?: Record<string, unknown> };

    if (!html) {
      return NextResponse.json({ error: 'html is required' }, { status: 400 });
    }

    const coverLetter = await upsertCoverLetter(supabase, user.id, {
      resumeId,
      htmlContent: html,
      content: content as unknown as import('../../../../../types').CoverLetterContent,
    });

    return NextResponse.json({ coverLetter });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal error';
    console.error('POST /api/resumes/[id]/cover-letter error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
