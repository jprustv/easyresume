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

    // Verify payment status for this resumeId
    const { data: payments, error: paymentsError } = await supabaseAdmin
      .from('payments')
      .select('has_paid, resume_id')
      .eq('resume_id', resumeId)
      .eq('has_paid', true)
      .order('created_at', { ascending: false })
      .limit(1);

    if (paymentsError) {
      console.error('Payments lookup error:', paymentsError);
      return NextResponse.json({ error: 'Payment verification failed' }, { status: 403 });
    }

    const payment = Array.isArray(payments) && payments.length > 0 ? payments[0] : null;

    if (!payment || !payment.has_paid || !payment.resume_id) {
      return NextResponse.json({ error: 'Payment not found or not completed' }, { status: 403 });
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
