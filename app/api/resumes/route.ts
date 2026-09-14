/**
 * GET  /api/resumes — List all resumes for the authenticated user
 * POST /api/resumes — Create or save a resume entry (with optional HTML + profile data)
 */
import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '../../../lib/supabase-server';
import { getServerUser, authFailureResponse } from '../../../lib/getServerUser';
import { listResumes, createResume, saveResumeContent } from '../../../lib/resumeManager';

export async function GET() {
  try {
    const auth = await getServerUser();
    if (!auth.user) {
      const fail = authFailureResponse(auth);
      return NextResponse.json(fail.body, { status: fail.status });
    }
    const user = auth.user;
    const supabase = await createSupabaseServerClient();

    const resumes = await listResumes(supabase, user.id);
    return NextResponse.json({ resumes });
  } catch (err: any) {
    console.error('GET /api/resumes error:', err);
    return NextResponse.json({ error: err.message ?? 'Internal error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await getServerUser();
    if (!auth.user) {
      const fail = authFailureResponse(auth);
      return NextResponse.json(fail.body, { status: fail.status });
    }
    const user = auth.user;
    const supabase = await createSupabaseServerClient();

    const body = await request.json().catch(() => ({}));
    const name = body.name as string | undefined;
    const htmlContent = body.htmlContent as string | undefined;
    const profileData = body.profileData as Record<string, unknown> | undefined;
    const resumeId = body.resumeId as string | undefined;
    const templateId = body.templateId as string | undefined;

    // If HTML and profile data are provided, save/upsert the full resume content
    if (htmlContent && profileData) {
      const resume = await saveResumeContent(supabase, user.id, {
        resumeId,
        name,
        htmlContent,
        profileData,
        templateId,
      });
      return NextResponse.json({ resume }, { status: resumeId ? 200 : 201 });
    }

    // Otherwise create a blank entry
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
