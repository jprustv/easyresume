/**
 * Spec: POST /api/checkout
 * 
 * Tests the Stripe Checkout session creation route.
 * Verifies: input validation, language-based pricing, Stripe integration, error handling.
 */

// --- Mocks must be set up before imports ---

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: any, opts?: any) => ({ body, status: opts?.status ?? 200 })),
  },
}));

const mockSessionCreate = jest.fn();
jest.mock('../../lib/stripe', () => ({
  stripe: {
    checkout: {
      sessions: {
        create: mockSessionCreate,
      },
    },
  },
}));

import { POST } from '../../app/api/checkout/route';
import { NextRequest } from 'next/server';

// Set required env vars
const ORIGINAL_ENV = process.env;
beforeAll(() => {
  process.env = {
    ...ORIGINAL_ENV,
    STRIPE_PRICE_ID_USD: 'price_usd_test',
    STRIPE_PRICE_ID_BRL: 'price_brl_test',
    NEXT_PUBLIC_APP_URL: 'https://easyresume.app',
  };
});
afterAll(() => {
  process.env = ORIGINAL_ENV;
});

beforeEach(() => {
  jest.clearAllMocks();
  mockSessionCreate.mockResolvedValue({
    id: 'cs_test_session_123',
    url: 'https://checkout.stripe.com/pay/cs_test_session_123',
  });
});

describe('POST /api/checkout', () => {
  it('returns 400 when userId is missing', async () => {
    const req = { json: async () => ({ resumeId: 'res123' }) } as unknown as NextRequest;
    const res = (await POST(req)) as any;
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/User ID.*required|required/i);
  });

  it('returns 400 when resumeId is missing', async () => {
    const req = { json: async () => ({ userId: 'user123' }) } as unknown as NextRequest;
    const res = (await POST(req)) as any;
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/resume.*required|required/i);
  });

  it('creates Stripe session with USD pricing for English users', async () => {
    const req = {
      json: async () => ({ userId: 'user123', resumeId: 'res123', language: 'en' }),
    } as unknown as NextRequest;
    const res = (await POST(req)) as any;

    expect(res.status).toBe(200);
    expect(res.body.url).toBe('https://checkout.stripe.com/pay/cs_test_session_123');
    expect(mockSessionCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        line_items: [{ price: 'price_usd_test', quantity: 1 }],
        mode: 'payment',
        metadata: expect.objectContaining({
          userId: 'user123',
          resumeId: 'res123',
          language: 'en',
        }),
      }),
    );
  });

  it('creates Stripe session with BRL pricing for Portuguese users', async () => {
    const req = {
      json: async () => ({ userId: 'user123', resumeId: 'res123', language: 'pt' }),
    } as unknown as NextRequest;
    const res = (await POST(req)) as any;

    expect(res.status).toBe(200);
    expect(mockSessionCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        line_items: [{ price: 'price_brl_test', quantity: 1 }],
      }),
    );
  });

  it('includes correct success and cancel URLs', async () => {
    const req = {
      json: async () => ({ userId: 'user123', resumeId: 'res123', language: 'en' }),
    } as unknown as NextRequest;
    await POST(req);

    expect(mockSessionCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        success_url: expect.stringContaining('payment_success=true'),
        cancel_url: expect.stringContaining('canceled=true'),
      }),
    );
  });

  it('returns 500 when Stripe throws', async () => {
    mockSessionCreate.mockRejectedValue(new Error('Stripe API error'));

    const req = {
      json: async () => ({ userId: 'user123', resumeId: 'res123', language: 'en' }),
    } as unknown as NextRequest;
    const res = (await POST(req)) as any;

    expect(res.status).toBe(500);
    expect(res.body.error).toBeTruthy();
  });

  it('defaults to USD when language is not provided', async () => {
    const req = {
      json: async () => ({ userId: 'user123', resumeId: 'res123' }),
    } as unknown as NextRequest;
    await POST(req);

    expect(mockSessionCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        line_items: [{ price: 'price_usd_test', quantity: 1 }],
      }),
    );
  });
});
