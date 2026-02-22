/**
 * Spec: GET /api/prices
 *
 * Tests the Stripe price retrieval route.
 * Verifies: env var validation, Stripe price fetching, formatting, error handling.
 */

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: any, opts?: any) => ({ body, status: opts?.status ?? 200 })),
  },
}));

const mockPricesRetrieve = jest.fn();
jest.mock('../../lib/stripe', () => ({
  stripe: {
    prices: {
      retrieve: mockPricesRetrieve,
    },
  },
}));

import { GET } from '../../app/api/prices/route';

const ORIGINAL_ENV = process.env;

beforeEach(() => {
  jest.clearAllMocks();
  process.env = {
    ...ORIGINAL_ENV,
    STRIPE_PRICE_ID_USD: 'price_usd_test',
    STRIPE_PRICE_ID_BRL: 'price_brl_test',
  };
});

afterAll(() => {
  process.env = ORIGINAL_ENV;
});

describe('GET /api/prices', () => {
  it('returns 500 when price IDs are not configured', async () => {
    delete process.env.STRIPE_PRICE_ID_USD;
    delete process.env.STRIPE_PRICE_ID_BRL;

    const res = (await GET()) as any;
    expect(res.status).toBe(500);
    expect(res.body.error).toMatch(/not configured/i);
  });

  it('returns formatted USD and BRL prices', async () => {
    mockPricesRetrieve.mockImplementation(async (priceId: string) => {
      if (priceId === 'price_usd_test') {
        return { unit_amount: 499, currency: 'usd' };
      }
      if (priceId === 'price_brl_test') {
        return { unit_amount: 2499, currency: 'brl' };
      }
    });

    const res = (await GET()) as any;
    expect(res.status).toBe(200);

    // USD price
    expect(res.body.usd).toEqual(
      expect.objectContaining({
        amount: 499,
        currency: 'usd',
        display: expect.any(String),
      }),
    );

    // BRL price
    expect(res.body.brl).toEqual(
      expect.objectContaining({
        amount: 2499,
        currency: 'brl',
        display: expect.any(String),
      }),
    );
  });

  it('returns 500 when Stripe API throws', async () => {
    mockPricesRetrieve.mockRejectedValue(new Error('Stripe unavailable'));

    const res = (await GET()) as any;
    expect(res.status).toBe(500);
    expect(res.body.error).toBeTruthy();
  });

  it('calls Stripe with both price IDs in parallel', async () => {
    mockPricesRetrieve.mockResolvedValue({ unit_amount: 499, currency: 'usd' });

    await GET();

    expect(mockPricesRetrieve).toHaveBeenCalledTimes(2);
    expect(mockPricesRetrieve).toHaveBeenCalledWith('price_usd_test');
    expect(mockPricesRetrieve).toHaveBeenCalledWith('price_brl_test');
  });
});
