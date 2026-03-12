import { NextRequest, NextResponse } from 'next/server';
import { getServerUser } from '@/lib/getServerUser';
import { mpPayment } from '@/lib/mercadopago';

/**
 * BRL price lookup (in reais, not cents) for PIX payments.
 * Uses the same values as the Stripe BRL prices.
 */
function getPixAmount(planInterval: string): number | undefined {
  const key =
    planInterval === 'yearly'
      ? 'PIX_PRICE_YEARLY_BRL'
      : 'PIX_PRICE_MONTHLY_BRL';
  const raw = process.env[key];
  if (!raw) return undefined;
  return parseFloat(raw);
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

    if (language !== 'pt') {
      return NextResponse.json(
        { error: 'PIX is only available for Brazilian users (language=pt)' },
        { status: 400 },
      );
    }

    const amount = getPixAmount(planInterval);
    if (!amount) {
      return NextResponse.json({ error: 'PIX price not configured' }, { status: 500 });
    }

    const description =
      planInterval === 'yearly'
        ? 'EasyResume Pro — Plano Anual'
        : 'EasyResume Pro — Plano Mensal';

    const payment = await mpPayment.create({
      body: {
        transaction_amount: amount,
        description,
        payment_method_id: 'pix',
        payer: { email: user.email! },
        metadata: {
          userId: user.id,
          planInterval,
          language,
        },
      },
    });

    const txData = (payment as any).point_of_interaction?.transaction_data;

    return NextResponse.json({
      chargeId: payment.id,
      qrCode: txData?.qr_code_base64 ?? null,
      pixCopyPaste: txData?.qr_code ?? null,
      expiresAt: (payment as any).date_of_expiration ?? null,
    });
  } catch (err: any) {
    console.error('PIX create error:', err);
    return NextResponse.json(
      { error: err.message || 'Failed to create PIX payment' },
      { status: 500 },
    );
  }
}
