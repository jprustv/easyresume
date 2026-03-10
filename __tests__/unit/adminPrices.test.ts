/**
 * Unit tests for lib/adminPrices.ts
 */

const mockRetrieve = jest.fn();

jest.mock('../../lib/stripe', () => ({
  stripe: { prices: { retrieve: mockRetrieve } },
}));

import { getCachedPrices, _resetCache } from '../../lib/adminPrices';

beforeEach(() => {
  jest.clearAllMocks();
  _resetCache();
  process.env.STRIPE_PRICE_ID_MONTHLY_USD = 'price_monthly_usd';
  process.env.STRIPE_PRICE_ID_YEARLY_USD = 'price_yearly_usd';
  process.env.STRIPE_PRICE_ID_MONTHLY_BRL = 'price_monthly_brl';
  process.env.STRIPE_PRICE_ID_YEARLY_BRL = 'price_yearly_brl';
});

describe('getCachedPrices', () => {
  it('fetches prices from Stripe on first call', async () => {
    mockRetrieve.mockResolvedValue({ unit_amount: 999 });

    const prices = await getCachedPrices();

    expect(mockRetrieve).toHaveBeenCalledTimes(4);
    expect(mockRetrieve).toHaveBeenCalledWith('price_monthly_usd');
    expect(mockRetrieve).toHaveBeenCalledWith('price_yearly_usd');
    expect(prices.usd_monthly).toBe(999);
    expect(prices.brl_yearly).toBe(999);
  });

  it('returns cached prices on subsequent calls within TTL', async () => {
    mockRetrieve.mockResolvedValue({ unit_amount: 999 });

    await getCachedPrices();
    const prices2 = await getCachedPrices();

    // Should only have called Stripe once (4 prices on first call)
    expect(mockRetrieve).toHaveBeenCalledTimes(4);
    expect(prices2.usd_monthly).toBe(999);
  });

  it('handles null unit_amount gracefully', async () => {
    mockRetrieve.mockResolvedValue({ unit_amount: null });

    const prices = await getCachedPrices();

    expect(prices.usd_monthly).toBe(0);
  });
});
