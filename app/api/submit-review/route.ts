import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, resumeId, rating, comment, source } = body;

    if (!resumeId) return NextResponse.json({ error: 'Missing resumeId' }, { status: 400 });
    if (!rating || typeof rating !== 'number' || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Rating must be an integer between 1 and 5' }, { status: 400 });
    }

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
