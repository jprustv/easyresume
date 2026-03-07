import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { supabaseAdmin } from '@/lib/supabase';
import { getServerUser } from '@/lib/getServerUser';

/**
 * POST /api/subscription/verify
 *
 * Called after the user returns from Stripe Checkout with a session_id.
 * Verifies the session with Stripe, retrieves the subscription, and upserts
 * it into the DB. This handles the race condition where the webhook hasn't
 * fired yet when the user lands back on the app.
 */
export async function POST(req: NextRequest) {
  try {
    const { user, error: authError } = await getServerUser();
    if (!user) {
      return NextResponse.json({ error: authError || 'Not authenticated' }, { status: 401 });
    }

    const { sessionId } = await req.json();
    if (!sessionId || typeof sessionId !== 'string') {
      return NextResponse.json({ error: 'Missing sessionId' }, { status: 400 });
    }

    // Retrieve the checkout session from Stripe
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.mode !== 'subscription' || !session.subscription) {
      return NextResponse.json({ error: 'Not a subscription session' }, { status: 400 });
    }

    // Verify the session belongs to this user
    if (session.metadata?.userId !== user.id) {
      return NextResponse.json({ error: 'Session does not belong to this user' }, { status: 403 });
    }

    // Retrieve the full subscription from Stripe
    const sub = await stripe.subscriptions.retrieve(session.subscription as string);

    const planInterval = session.metadata?.planInterval ?? 'monthly';
    const language = session.metadata?.language ?? 'en';

    const { error: dbError } = await supabaseAdmin.from('subscriptions').upsert(
      {
        user_id: user.id,
        stripe_customer_id: session.customer as string,
        stripe_subscription_id: sub.id,
        status: sub.status,
        plan_interval: planInterval,
        price_currency: language === 'pt' ? 'brl' : 'usd',
        current_period_start: new Date((sub as any).current_period_start * 1000).toISOString(),
        current_period_end: new Date((sub as any).current_period_end * 1000).toISOString(),
        cancel_at_period_end: sub.cancel_at_period_end,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    );

    if (dbError) {
      console.error('Failed to upsert subscription from verify:', dbError);
      return NextResponse.json({ error: 'Failed to save subscription' }, { status: 500 });
    }

    const isActive = sub.status === 'active';

    return NextResponse.json({
      tier: isActive ? 'pro' : 'free',
      status: sub.status,
      planInterval,
      currentPeriodEnd: new Date((sub as any).current_period_end * 1000).toISOString(),
      cancelAtPeriodEnd: sub.cancel_at_period_end,
    });
  } catch (err: any) {
    console.error('Subscription verify error:', err);
    return NextResponse.json({ error: 'Verification failed' }, { status: 500 });
  }
}
