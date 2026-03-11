/**
 * GET /api/shared/[token] — Public endpoint to fetch a shared resume.
 *
 * No authentication required. Uses supabaseAdmin to bypass RLS.
 * Returns only html_content, author_name, and template_id — never exposes
 * profile_data, ats_score, or any private metadata.
 *
 * Returns 404 identically for nonexistent, expired, and revoked tokens
 * to avoid information leakage.
 */
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '../../../../lib/supabase';
import { getSharedResume } from '../../../../lib/resumeManager';

interface RouteContext {
  params: Promise<{ token: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { token } = await context.params;

    const shared = await getSharedResume(supabaseAdmin, token);

    if (!shared) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json(
      {
        html_content: shared.html_content,
        author_name: shared.share_author_name,
        template_id: shared.template_id,
      },
      {
        headers: {
          'Cache-Control': 'public, max-age=300',
        },
      },
    );
  } catch (err: any) {
    console.error('GET /api/shared/[token] error:', err);
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
}
