import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabase';
import { getServerUser } from '@/lib/getServerUser';

const submitReviewSchema = z.object({
  resumeId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(2000).optional(),
  source: z.string().max(50).optional(),
});

export async function POST(req: NextRequest) {
  const { user } = await getServerUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const raw = await req.json();
    const parsed = submitReviewSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors }, { status: 400 });
    }
    const { resumeId, rating, comment, source } = parsed.data;
    const userId = user.id;

    // Verify the resume exists
    const { data: resume, error: resumeError } = await supabaseAdmin
      .from('resumes')
      .select('id')
      .eq('id', resumeId)
      .single();

    if (resumeError || !resume) {
      return NextResponse.json({ error: 'Resume not found' }, { status: 404 });
    }

    // Insert review
    const { error: insertError } = await supabaseAdmin
      .from('reviews')
      .insert({ resume_id: resumeId, user_id: userId || null, rating, comment: comment || null, source: source || null });

    if (insertError) {
      console.error('Failed to insert review:', insertError);
      return NextResponse.json({ error: 'Failed to submit review' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('Submit review error:', err);
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
