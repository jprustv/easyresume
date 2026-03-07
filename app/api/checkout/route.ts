import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { getServerUser } from '@/lib/getServerUser';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * Price ID lookup: language × planInterval → env var.
 */
function getPriceId(language: string, planInterval: string): string | undefined {
  const key =
    planInterval === 'yearly'
      ? language === 'pt'
        ? 'STRIPE_PRICE_ID_YEARLY_BRL'
        : 'STRIPE_PRICE_ID_YEARLY_USD'
      : language === 'pt'
        ? 'STRIPE_PRICE_ID_MONTHLY_BRL'
        : 'STRIPE_PRICE_ID_MONTHLY_USD';
  return process.env[key];
}

export async function POST(req: NextRequest) {
  try {
    const { user, error: authError } = await getServerUser();
    if (!user) {
      return NextResponse.json({ error: authError || 'Not authenticated' }, { status: 401 });
    }

    const { planInterval, language } = await req.json();

    if (!planInterval || !['monthly', 'yearly'].includes(planInterval)) {
      return NextResponse.json(
        { error: 'planInterval must be "monthly" or "yearly"' },
        { status: 400 },
      );
    }

    const priceId = getPriceId(language ?? 'en', planInterval);
    if (!priceId) {
      return NextResponse.json({ error: 'Price not configured' }, { status: 500 });
    }

    // Look up or create Stripe customer
    let customerId: string | undefined;

    const { data: existingSub } = await supabaseAdmin
      .from('subscriptions')
      .select('stripe_customer_id')
      .eq('user_id', user.id)
      .single();

    if (existingSub?.stripe_customer_id) {
      customerId = existingSub.stripe_customer_id;
    } else {
      const customer = await stripe.customers.create({
        metadata: { userId: user.id },
        email: user.email,
      });
      customerId = customer.id;
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [{ price: priceId, quantity: 1 }],
      mode: 'subscription',
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?subscription_success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?canceled=true`,
      metadata: {
        userId: user.id,
        planInterval,
        language: language ?? 'en',
      },
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error('Stripe Checkout Error:', error);
    return NextResponse.json({ error: 'Checkout creation failed' }, { status: 500 });
  }
}
