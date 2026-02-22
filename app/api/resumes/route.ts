/**
 * GET /api/resumes  — List all resumes for the authenticated user
 * POST /api/resumes — Create a new resume entry
 */
import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '../../../lib/supabase-server';
import { listResumes, createResume } from '../../../lib/resumeManager';

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const resumes = await listResumes(supabase, user.id);
    return NextResponse.json({ resumes });
  } catch (err: any) {
    console.error('GET /api/resumes error:', err);
    return NextResponse.json({ error: err.message ?? 'Internal error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const name = body.name as string | undefined;

    const resume = await createResume(supabase, user.id, name);
    return NextResponse.json({ resume }, { status: 201 });
  } catch (err: any) {
    const isLimit = /max|limit/i.test(err.message ?? '');
    console.error('POST /api/resumes error:', err);
    return NextResponse.json(
      { error: err.message ?? 'Internal error' },
      { status: isLimit ? 409 : 500 },
    );
  }
}
