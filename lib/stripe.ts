
import Stripe from 'stripe';

let client: Stripe | null = null;

/**
 * Created on first use rather than at import, so the app (and `next build`)
 * works without Stripe keys, as in local mode. Using Stripe without
 * STRIPE_SECRET_KEY still fails loudly.
 */
function getStripe(): Stripe {
  if (!client) {
    const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
    if (!STRIPE_SECRET_KEY) {
      throw new Error('STRIPE_SECRET_KEY is not set in environment variables');
    }
    client = new Stripe(STRIPE_SECRET_KEY, {
      // Fix: Cast apiVersion to any to resolve type mismatch with specific installed Stripe SDK version
      apiVersion: '2025-02-24.acacia' as any, // Use latest API version
      typescript: true,
    });
  }
  return client;
}

export const stripe: Stripe = new Proxy({} as Stripe, {
  get: (_target, prop) => {
    const real = getStripe();
    const value = Reflect.get(real, prop);
    return typeof value === 'function' ? value.bind(real) : value;
  },
});
