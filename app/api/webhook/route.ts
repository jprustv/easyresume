
import { headers } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { stripe } from '@/lib/stripe';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * In-memory set of recently-processed Stripe event IDs to prevent
 * duplicate processing from webhook retries.
 * For multi-instance deployments, replace with a database/Redis check.
 */
const processedEvents = new Set<string>();
const MAX_PROCESSED_EVENTS = 10_000;

function markEventProcessed(eventId: string) {
  processedEvents.add(eventId);
  // Prevent unbounded growth
  if (processedEvents.size > MAX_PROCESSED_EVENTS) {
    const first = processedEvents.values().next().value;
    if (first) processedEvents.delete(first);
  }
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = (await headers()).get('Stripe-Signature') as string;

  let event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch (err: any) {
    try { Sentry.captureException(err); await Sentry.flush(2000); } catch {}
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 });
  }

  // Idempotency: skip already-processed events
  if (processedEvents.has(event.id)) {
    return NextResponse.json({ received: true });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutCompleted(event.data.object);
        break;
      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(event.data.object);
        break;
      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object);
        break;
      case 'invoice.payment_failed':
        await handleInvoicePaymentFailed(event.data.object);
        break;
      default:
        // Unhandled event type — acknowledge silently
        break;
    }
  } catch (handlerError: any) {
    console.error(`Webhook handler error [${event.type}]:`, handlerError);
    try { Sentry.captureException(handlerError); await Sentry.flush(2000); } catch {}
    return NextResponse.json({ error: 'Handler failed' }, { status: 500 });
  }

  markEventProcessed(event.id);
  return NextResponse.json({ received: true });
}

// ────────────────── Event Handlers ──────────────────

async function handleCheckoutCompleted(session: any) {
  // Only process subscription checkouts
  if (session.mode !== 'subscription') return;

  const userId = session.metadata?.userId;
  const planInterval = session.metadata?.planInterval ?? 'monthly';
  const language = session.metadata?.language ?? 'en';
  const customerId = session.customer;
  const subscriptionId = session.subscription;

  if (!userId || !subscriptionId) return;

  // Fetch subscription details from Stripe
  const sub = await stripe.subscriptions.retrieve(subscriptionId as string);

  const { error } = await supabaseAdmin.from('subscriptions').upsert(
    {
      user_id: userId,
      stripe_customer_id: customerId,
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

  if (error) {
    console.error('Failed to upsert subscription:', error);
    throw error;
  }
}

async function handleSubscriptionUpdated(subscription: any) {
  const { error } = await supabaseAdmin
    .from('subscriptions')
    .update({
      status: subscription.status,
      current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
      current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
      cancel_at_period_end: subscription.cancel_at_period_end,
      updated_at: new Date().toISOString(),
    })
    .eq('stripe_subscription_id', subscription.id);

  if (error) {
    console.error('Failed to update subscription:', error);
    throw error;
  }
}

async function handleSubscriptionDeleted(subscription: any) {
  const { error } = await supabaseAdmin
    .from('subscriptions')
    .update({
      status: 'cancelled',
      cancel_at_period_end: false,
      updated_at: new Date().toISOString(),
    })
    .eq('stripe_subscription_id', subscription.id);

  if (error) {
    console.error('Failed to mark subscription deleted:', error);
    throw error;
  }
}

async function handleInvoicePaymentFailed(invoice: any) {
  const subscriptionId = invoice.subscription;
  if (!subscriptionId) return;

  const { error } = await supabaseAdmin
    .from('subscriptions')
    .update({
      status: 'past_due',
      updated_at: new Date().toISOString(),
    })
    .eq('stripe_subscription_id', subscriptionId);

  if (error) {
    console.error('Failed to mark subscription past_due:', error);
    throw error;
  }
}
