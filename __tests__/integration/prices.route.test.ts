/**
 * Spec: GET /api/prices (subscription pricing)
 *
 * Tests 4-price subscription retrieval grouped by interval (monthly/yearly) × currency (usd/brl).
 * Verifies: env var validation, Stripe price fetching, formatting, grouping, error handling.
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
    STRIPE_PRICE_ID_MONTHLY_USD: 'price_mo_usd',
    STRIPE_PRICE_ID_YEARLY_USD: 'price_yr_usd',
    STRIPE_PRICE_ID_MONTHLY_BRL: 'price_mo_brl',
    STRIPE_PRICE_ID_YEARLY_BRL: 'price_yr_brl',
  };

  const priceMap: Record<string, any> = {
    price_mo_usd: { id: 'price_mo_usd', unit_amount: 999, currency: 'usd', recurring: { interval: 'month' } },
    price_yr_usd: { id: 'price_yr_usd', unit_amount: 5999, currency: 'usd', recurring: { interval: 'year' } },
    price_mo_brl: { id: 'price_mo_brl', unit_amount: 4990, currency: 'brl', recurring: { interval: 'month' } },
    price_yr_brl: { id: 'price_yr_brl', unit_amount: 29990, currency: 'brl', recurring: { interval: 'year' } },
  };
  mockPricesRetrieve.mockImplementation(async (id: string) => priceMap[id]);
});

afterAll(() => {
  process.env = ORIGINAL_ENV;
});

describe('GET /api/prices (subscription)', () => {
  it('returns 500 when any price ID is missing', async () => {
    delete process.env.STRIPE_PRICE_ID_MONTHLY_USD;
    const res = (await GET()) as any;
    expect(res.status).toBe(500);
    expect(res.body.error).toMatch(/not configured/i);
  });

  it('returns prices grouped by monthly/yearly with usd/brl', async () => {
    const res = (await GET()) as any;
    expect(res.status).toBe(200);

    // monthly.usd
    expect(res.body.monthly.usd).toEqual(
      expect.objectContaining({ id: 'price_mo_usd', amount: 999, currency: 'usd', interval: 'month' }),
    );
    // monthly.brl
    expect(res.body.monthly.brl).toEqual(
      expect.objectContaining({ id: 'price_mo_brl', amount: 4990, currency: 'brl', interval: 'month' }),
    );
    // yearly.usd
    expect(res.body.yearly.usd).toEqual(
      expect.objectContaining({ id: 'price_yr_usd', amount: 5999, currency: 'usd', interval: 'year' }),
    );
    // yearly.brl
    expect(res.body.yearly.brl).toEqual(
      expect.objectContaining({ id: 'price_yr_brl', amount: 29990, currency: 'brl', interval: 'year' }),
    );
  });

  it('includes display strings', async () => {
    const res = (await GET()) as any;
    expect(res.body.monthly.usd.display).toBeTruthy();
    expect(res.body.yearly.brl.display).toBeTruthy();
  });

  it('fetches all 4 prices in parallel', async () => {
    await GET();
    expect(mockPricesRetrieve).toHaveBeenCalledTimes(4);
    expect(mockPricesRetrieve).toHaveBeenCalledWith('price_mo_usd');
    expect(mockPricesRetrieve).toHaveBeenCalledWith('price_yr_usd');
    expect(mockPricesRetrieve).toHaveBeenCalledWith('price_mo_brl');
    expect(mockPricesRetrieve).toHaveBeenCalledWith('price_yr_brl');
  });

  it('returns 500 when Stripe API throws', async () => {
    mockPricesRetrieve.mockRejectedValue(new Error('Stripe unavailable'));
    const res = (await GET()) as any;
    expect(res.status).toBe(500);
    expect(res.body.error).toBeTruthy();
  });
});
