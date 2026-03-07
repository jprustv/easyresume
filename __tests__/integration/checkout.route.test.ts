/**
 * Spec: POST /api/checkout (subscription mode)
 *
 * Tests Stripe Checkout session creation for subscriptions.
 * Verifies: auth, planInterval validation, language-based pricing, customer lookup/creation,
 *           subscription mode, success/cancel URLs, error handling.
 */

// --- Mocks must be set up before imports ---

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: any, opts?: any) => ({ body, status: opts?.status ?? 200 })),
  },
}));

const mockSessionCreate = jest.fn();
const mockCustomerCreate = jest.fn();
jest.mock('../../lib/stripe', () => ({
  stripe: {
    checkout: { sessions: { create: mockSessionCreate } },
    customers: { create: mockCustomerCreate },
  },
}));

const mockFrom = jest.fn();
jest.mock('../../lib/supabase', () => ({
  supabaseAdmin: { from: mockFrom },
}));

const mockGetServerUser = jest.fn();
jest.mock('../../lib/getServerUser', () => ({
  getServerUser: (...args: any[]) => mockGetServerUser(...args),
}));

import { POST } from '../../app/api/checkout/route';
import { NextRequest } from 'next/server';

// Set required env vars
const ORIGINAL_ENV = process.env;
beforeAll(() => {
  process.env = {
    ...ORIGINAL_ENV,
    STRIPE_PRICE_ID_MONTHLY_USD: 'price_monthly_usd_test',
    STRIPE_PRICE_ID_YEARLY_USD: 'price_yearly_usd_test',
    STRIPE_PRICE_ID_MONTHLY_BRL: 'price_monthly_brl_test',
    STRIPE_PRICE_ID_YEARLY_BRL: 'price_yearly_brl_test',
    NEXT_PUBLIC_APP_URL: 'https://easyresume.app',
  };
});
afterAll(() => {
  process.env = ORIGINAL_ENV;
});

beforeEach(() => {
  jest.clearAllMocks();
  mockGetServerUser.mockResolvedValue({ user: { id: 'user123', email: 'u@test.com' }, error: null });
  mockSessionCreate.mockResolvedValue({
    id: 'cs_test_session_123',
    url: 'https://checkout.stripe.com/pay/cs_test_session_123',
  });
  mockCustomerCreate.mockResolvedValue({ id: 'cus_new_123' });
  // Default: no existing subscription
  mockFrom.mockReturnValue({
    select: jest.fn(() => ({
      eq: jest.fn(() => ({
        single: jest.fn(async () => ({ data: null, error: { code: 'PGRST116' } })),
      })),
    })),
  });
});

function makeReq(body: Record<string, any>) {
  return { json: async () => body } as unknown as NextRequest;
}

describe('POST /api/checkout (subscription)', () => {
  it('returns 401 when not authenticated', async () => {
    mockGetServerUser.mockResolvedValue({ user: null, error: 'Not authenticated' });
    const res = (await POST(makeReq({ planInterval: 'monthly' }))) as any;
    expect(res.status).toBe(401);
  });

  it('returns 400 when planInterval is missing', async () => {
    const res = (await POST(makeReq({}))) as any;
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/planInterval/i);
  });

  it('returns 400 when planInterval is invalid', async () => {
    const res = (await POST(makeReq({ planInterval: 'weekly' }))) as any;
    expect(res.status).toBe(400);
  });

  it('creates new Stripe customer when none exists', async () => {
    const res = (await POST(makeReq({ planInterval: 'monthly', language: 'en' }))) as any;
    expect(res.status).toBe(200);
    expect(mockCustomerCreate).toHaveBeenCalledWith(
      expect.objectContaining({ metadata: { userId: 'user123' } }),
    );
    expect(mockSessionCreate).toHaveBeenCalledWith(
      expect.objectContaining({ customer: 'cus_new_123' }),
    );
  });

  it('reuses existing Stripe customer', async () => {
    mockFrom.mockReturnValue({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(async () => ({ data: { stripe_customer_id: 'cus_existing' }, error: null })),
        })),
      })),
    });
    const res = (await POST(makeReq({ planInterval: 'monthly', language: 'en' }))) as any;
    expect(res.status).toBe(200);
    expect(mockCustomerCreate).not.toHaveBeenCalled();
    expect(mockSessionCreate).toHaveBeenCalledWith(
      expect.objectContaining({ customer: 'cus_existing' }),
    );
  });

  it('uses monthly USD pricing for English + monthly', async () => {
    await POST(makeReq({ planInterval: 'monthly', language: 'en' }));
    expect(mockSessionCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        line_items: [{ price: 'price_monthly_usd_test', quantity: 1 }],
        mode: 'subscription',
      }),
    );
  });

  it('uses yearly BRL pricing for Portuguese + yearly', async () => {
    await POST(makeReq({ planInterval: 'yearly', language: 'pt' }));
    expect(mockSessionCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        line_items: [{ price: 'price_yearly_brl_test', quantity: 1 }],
      }),
    );
  });

  it('defaults to USD when language not provided', async () => {
    await POST(makeReq({ planInterval: 'monthly' }));
    expect(mockSessionCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        line_items: [{ price: 'price_monthly_usd_test', quantity: 1 }],
      }),
    );
  });

  it('includes correct success and cancel URLs', async () => {
    await POST(makeReq({ planInterval: 'monthly', language: 'en' }));
    expect(mockSessionCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        success_url: expect.stringContaining('subscription_success=true'),
        cancel_url: expect.stringContaining('canceled=true'),
      }),
    );
  });

  it('sets metadata with userId, planInterval, language', async () => {
    await POST(makeReq({ planInterval: 'yearly', language: 'pt' }));
    expect(mockSessionCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        metadata: expect.objectContaining({
          userId: 'user123',
          planInterval: 'yearly',
          language: 'pt',
        }),
      }),
    );
  });

  it('returns 500 when Stripe throws', async () => {
    mockSessionCreate.mockRejectedValue(new Error('Stripe API error'));
    const res = (await POST(makeReq({ planInterval: 'monthly' }))) as any;
    expect(res.status).toBe(500);
    expect(res.body.error).toBeTruthy();
  });
});
