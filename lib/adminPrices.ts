import { stripe } from '@/lib/stripe';

export interface PriceMap {
  [key: string]: number; // e.g. "usd_monthly" → 999 (cents)
}

let cache: PriceMap | null = null;
let cacheTime = 0;
const TTL = 60 * 60 * 1000; // 1 hour

export async function getCachedPrices(): Promise<PriceMap> {
  if (cache && Date.now() - cacheTime < TTL) return cache;

  const ids = [
    { key: 'usd_monthly', id: process.env.STRIPE_PRICE_ID_MONTHLY_USD! },
    { key: 'usd_yearly', id: process.env.STRIPE_PRICE_ID_YEARLY_USD! },
    { key: 'brl_monthly', id: process.env.STRIPE_PRICE_ID_MONTHLY_BRL! },
    { key: 'brl_yearly', id: process.env.STRIPE_PRICE_ID_YEARLY_BRL! },
  ];

  const prices = await Promise.all(
    ids.map(async ({ key, id }) => {
      const p = await stripe.prices.retrieve(id);
      return { key, amount: p.unit_amount ?? 0 };
    })
  );

  cache = Object.fromEntries(prices.map(p => [p.key, p.amount]));
  cacheTime = Date.now();
  return cache;
}

/** Reset the cache (for testing) */
export function _resetCache() {
  cache = null;
  cacheTime = 0;
}
