/**
 * Reusable mock factory for Stripe in tests.
 * 
 * Usage:
 *   jest.mock('../../lib/stripe', () => require('../helpers/mockStripe').createMockStripe());
 */

import {
  SAMPLE_STRIPE_SESSION,
  SAMPLE_STRIPE_PRICE,
  SAMPLE_STRIPE_PRICE_BRL,
} from './fixtures';

export function createMockStripe(overrides?: {
  checkoutSessionCreate?: jest.Mock;
  pricesRetrieve?: jest.Mock;
  webhooksConstructEvent?: jest.Mock;
}) {
  return {
    stripe: {
      checkout: {
        sessions: {
          create: overrides?.checkoutSessionCreate ??
            jest.fn(async () => SAMPLE_STRIPE_SESSION),
        },
      },
      prices: {
        retrieve: overrides?.pricesRetrieve ??
          jest.fn(async (priceId: string) => {
            if (priceId.includes('brl') || priceId === process.env.STRIPE_PRICE_ID_BRL) {
              return SAMPLE_STRIPE_PRICE_BRL;
            }
            return SAMPLE_STRIPE_PRICE;
          }),
      },
      webhooks: {
        constructEvent: overrides?.webhooksConstructEvent ??
          jest.fn((body: string) => JSON.parse(body)),
      },
    },
  };
}
