import { NextResponse } from 'next/server';
import { getServerUser } from '@/lib/getServerUser';
import { supabaseAdmin } from '@/lib/supabase';
import { stripe } from '@/lib/stripe';

export async function POST() {
  const { user, error } = await getServerUser();
  if (!user) {
    return NextResponse.json({ error: error || 'Not authenticated' }, { status: 401 });
  }

  // Find active subscription
  const { data: sub, error: dbError } = await supabaseAdmin
    .from('subscriptions')
    .select('stripe_subscription_id, current_period_end, status')
    .eq('user_id', user.id)
    .single();

  if (dbError || !sub || sub.status !== 'active') {
    return NextResponse.json({ error: 'No active subscription found' }, { status: 404 });
  }

  try {
    // Cancel at period end (don't terminate immediately)
    await stripe.subscriptions.update(sub.stripe_subscription_id, {
      cancel_at_period_end: true,
    });

    // Update local record
    await supabaseAdmin
      .from('subscriptions')
      .update({ cancel_at_period_end: true, updated_at: new Date().toISOString() })
      .eq('user_id', user.id);

    return NextResponse.json({
      success: true,
      currentPeriodEnd: sub.current_period_end,
    });
  } catch (err: any) {
    console.error('Subscription cancel error:', err);
    return NextResponse.json({ error: 'Failed to cancel subscription' }, { status: 500 });
  }
}
