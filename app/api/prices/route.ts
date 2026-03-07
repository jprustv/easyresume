import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';

/** Format a Stripe amount to a display string based on currency. */
function formatPrice(amount: number | null, currency: string): string {
  if (amount === null) return 'N/A';
  return new Intl.NumberFormat(currency === 'brl' ? 'pt-BR' : 'en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(amount / 100);
}

export async function GET() {
  try {
    const ids = {
      monthlyUsd: process.env.STRIPE_PRICE_ID_MONTHLY_USD,
      yearlyUsd: process.env.STRIPE_PRICE_ID_YEARLY_USD,
      monthlyBrl: process.env.STRIPE_PRICE_ID_MONTHLY_BRL,
      yearlyBrl: process.env.STRIPE_PRICE_ID_YEARLY_BRL,
    };

    if (!ids.monthlyUsd || !ids.yearlyUsd || !ids.monthlyBrl || !ids.yearlyBrl) {
      return NextResponse.json({ error: 'Price IDs not configured' }, { status: 500 });
    }

    const [monthlyUsd, yearlyUsd, monthlyBrl, yearlyBrl] = await Promise.all([
      stripe.prices.retrieve(ids.monthlyUsd),
      stripe.prices.retrieve(ids.yearlyUsd),
      stripe.prices.retrieve(ids.monthlyBrl),
      stripe.prices.retrieve(ids.yearlyBrl),
    ]);

    const toPrice = (p: any) => ({
      id: p.id,
      amount: p.unit_amount,
      currency: p.currency,
      interval: p.recurring?.interval ?? null,
      display: formatPrice(p.unit_amount, p.currency),
    });

    return NextResponse.json({
      monthly: {
        usd: toPrice(monthlyUsd),
        brl: toPrice(monthlyBrl),
      },
      yearly: {
        usd: toPrice(yearlyUsd),
        brl: toPrice(yearlyBrl),
      },
    });
  } catch (error) {
    console.error('Error fetching prices:', error);
    return NextResponse.json({ error: 'Failed to fetch prices' }, { status: 500 });
  }
}
