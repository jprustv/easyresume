import { NextRequest, NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'crypto';
import { mpPayment } from '@/lib/mercadopago';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * Validate Mercado Pago webhook signature.
 * MP sends x-signature header with ts=xxx,v1=xxx format.
 * Verification: HMAC-SHA256(ts.id.data_id) using webhook secret.
 */
function validateSignature(
  xSignature: string | null,
  xRequestId: string | null,
  dataId: string,
): boolean {
  const secret = process.env.MERCADO_PAGO_WEBHOOK_SECRET;
  if (!secret) return false;
  if (!xSignature) return false;

  const parts: Record<string, string> = {};
  xSignature.split(',').forEach((part) => {
    const [key, val] = part.split('=');
    if (key && val) parts[key.trim()] = val.trim();
  });

  const ts = parts['ts'];
  const hash = parts['v1'];
  if (!ts || !hash) return false;

  const manifest = `id:${dataId};request-id:${xRequestId};ts:${ts};`;
  const expected = createHmac('sha256', secret).update(manifest).digest('hex');

  if (expected.length !== hash.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(hash));
}

/**
 * Compute period_end based on plan interval.
 */
function computePeriodEnd(start: Date, planInterval: string): Date {
  const end = new Date(start);
  if (planInterval === 'yearly') {
    end.setFullYear(end.getFullYear() + 1);
  } else {
    end.setMonth(end.getMonth() + 1);
  }
  return end;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const xSignature = req.headers.get('x-signature');
    const xRequestId = req.headers.get('x-request-id');

    // Mercado Pago sends { action, api_version, data: { id }, ... type }
    const dataId = body?.data?.id?.toString() ?? '';
    const topic = body?.type ?? body?.topic ?? '';

    // Validate signature
    if (!validateSignature(xSignature, xRequestId, dataId)) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    // Only process payment notifications
    if (topic !== 'payment') {
      return NextResponse.json({ received: true });
    }

    if (!dataId) {
      return NextResponse.json({ error: 'Missing data.id' }, { status: 400 });
    }

    // Fetch full payment details from Mercado Pago
    const payment = await mpPayment.get({ id: parseInt(dataId, 10) });
    if (!payment) {
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
    }

    const status = payment.status;
    const metadata = (payment as any).metadata ?? {};
    const userId = metadata.user_id ?? metadata.userId;
    const planInterval = metadata.plan_interval ?? metadata.planInterval ?? 'monthly';
    const language = metadata.language ?? 'pt';

    if (!userId) {
      console.error('PIX webhook: missing userId in metadata', metadata);
      return NextResponse.json({ error: 'Missing userId in metadata' }, { status: 400 });
    }

    if (status === 'approved') {
      const now = new Date();
      const periodEnd = computePeriodEnd(now, planInterval);

      const { error } = await supabaseAdmin.from('subscriptions').upsert(
        {
          user_id: userId,
          payment_method: 'pix',
          mp_payment_id: payment.id?.toString(),
          stripe_customer_id: null,
          stripe_subscription_id: null,
          status: 'active',
          plan_interval: planInterval,
          price_currency: 'brl',
          current_period_start: now.toISOString(),
          current_period_end: periodEnd.toISOString(),
          cancel_at_period_end: false,
          reminder_sent: false,
          updated_at: now.toISOString(),
        },
        { onConflict: 'user_id' },
      );

      if (error) {
        console.error('PIX webhook: failed to upsert subscription', error);
        throw error;
      }
    }

    return NextResponse.json({ received: true });
  } catch (err: any) {
    console.error('PIX webhook error:', err);
    return NextResponse.json(
      { error: err.message || 'Webhook handler failed' },
      { status: 500 },
    );
  }
}
