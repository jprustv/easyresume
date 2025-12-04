import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';

export async function GET() {
  try {
    const priceIdUsd = process.env.STRIPE_PRICE_ID_USD;
    const priceIdBrl = process.env.STRIPE_PRICE_ID_BRL;

    if (!priceIdUsd || !priceIdBrl) {
      return NextResponse.json({ error: 'Price IDs not configured' }, { status: 500 });
    }

    const [priceUsd, priceBrl] = await Promise.all([
      stripe.prices.retrieve(priceIdUsd),
      stripe.prices.retrieve(priceIdBrl)
    ]);

    // Helper to format currency
    const formatPrice = (amount: number | null, currency: string) => {
      if (amount === null) return 'N/A';
      return new Intl.NumberFormat(currency === 'brl' ? 'pt-BR' : 'en-US', {
        style: 'currency',
        currency: currency.toUpperCase(),
      }).format(amount / 100);
    };

    return NextResponse.json({
      usd: {
        amount: priceUsd.unit_amount,
        currency: priceUsd.currency,
        display: formatPrice(priceUsd.unit_amount, priceUsd.currency)
      },
      brl: {
        amount: priceBrl.unit_amount,
        currency: priceBrl.currency,
        display: formatPrice(priceBrl.unit_amount, priceBrl.currency)
      }
    });
  } catch (error) {
    console.error('Error fetching prices:', error);
    return NextResponse.json({ error: 'Failed to fetch prices' }, { status: 500 });
  }
}
