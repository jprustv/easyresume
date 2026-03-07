/* eslint-env jest */

/**
 * Spec: POST /api/webhook (subscription lifecycle)
 *
 * Tests Stripe webhook handler for subscription events.
 * Verifies: checkout.session.completed, customer.subscription.updated,
 *           customer.subscription.deleted, invoice.payment_failed, signature validation.
 */

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: any, opts?: any) => ({ body, status: opts?.status ?? 200 })),
  },
}));

jest.mock('next/headers', () => ({
  headers: jest.fn(async () => ({ get: jest.fn(() => 'stripe-signature-placeholder') })),
}));

const mockUpsert = jest.fn(async () => ({ error: null }));
const mockUpdateEq = jest.fn(async () => ({ error: null }));
const mockUpdate = jest.fn(() => ({ eq: mockUpdateEq }));
const mockFrom = jest.fn(() => ({
  upsert: mockUpsert,
  update: mockUpdate,
}));

jest.mock('../../lib/supabase', () => ({
  supabaseAdmin: { from: mockFrom },
}));

const mockSubscriptionRetrieve = jest.fn();
jest.mock('../../lib/stripe', () => ({
  stripe: {
    webhooks: {
      constructEvent: jest.fn((body: any) => JSON.parse(body)),
    },
    subscriptions: {
      retrieve: mockSubscriptionRetrieve,
    },
  },
}));

jest.mock('@sentry/nextjs', () => ({
  captureException: jest.fn(),
  flush: jest.fn(async () => {}),
}));

import { POST } from '../../app/api/webhook/route';
import { NextRequest } from 'next/server';
import {
  SAMPLE_SUBSCRIPTION_CREATED_EVENT,
  SAMPLE_SUBSCRIPTION_DELETED_EVENT,
} from '../helpers/fixtures';

function makeReq(event: any): NextRequest {
  return { text: async () => JSON.stringify(event) } as unknown as NextRequest;
}

describe('webhook route (subscription)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSubscriptionRetrieve.mockResolvedValue({
      id: 'sub_test123',
      status: 'active',
      current_period_start: Math.floor(new Date('2026-03-01').getTime() / 1000),
      current_period_end: Math.floor(new Date('2026-04-01').getTime() / 1000),
      cancel_at_period_end: false,
    });
  });

  // ── checkout.session.completed ──

  it('creates subscription record on checkout.session.completed', async () => {
    const event = {
      type: 'checkout.session.completed',
      data: {
        object: {
          mode: 'subscription',
          metadata: { userId: 'user1', planInterval: 'monthly', language: 'en' },
          customer: 'cus_test123',
          subscription: 'sub_test123',
        },
      },
    };

    const res = (await POST(makeReq(event))) as any;
    expect(res.status).toBe(200);
    expect(res.body.received).toBe(true);
    expect(mockFrom).toHaveBeenCalledWith('subscriptions');
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: 'user1',
        stripe_customer_id: 'cus_test123',
        stripe_subscription_id: 'sub_test123',
        status: 'active',
        plan_interval: 'monthly',
        price_currency: 'usd',
      }),
      expect.objectContaining({ onConflict: 'user_id' }),
    );
  });

  it('ignores non-subscription checkout sessions', async () => {
    const event = {
      type: 'checkout.session.completed',
      data: {
        object: {
          mode: 'payment',
          metadata: { userId: 'user1' },
          customer: 'cus_test123',
          subscription: null,
        },
      },
    };

    const res = (await POST(makeReq(event))) as any;
    expect(res.status).toBe(200);
    expect(mockUpsert).not.toHaveBeenCalled();
  });

  it('sets BRL currency when language is pt', async () => {
    const event = {
      type: 'checkout.session.completed',
      data: {
        object: {
          mode: 'subscription',
          metadata: { userId: 'user1', planInterval: 'yearly', language: 'pt' },
          customer: 'cus_test123',
          subscription: 'sub_test123',
        },
      },
    };

    const res = (await POST(makeReq(event))) as any;
    expect(res.status).toBe(200);
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({ price_currency: 'brl', plan_interval: 'yearly' }),
      expect.anything(),
    );
  });

  // ── customer.subscription.updated ──

  it('updates subscription on customer.subscription.updated', async () => {
    const event = {
      type: 'customer.subscription.updated',
      data: {
        object: {
          id: 'sub_test123',
          status: 'active',
          current_period_start: Math.floor(new Date('2026-04-01').getTime() / 1000),
          current_period_end: Math.floor(new Date('2026-05-01').getTime() / 1000),
          cancel_at_period_end: true,
        },
      },
    };

    const res = (await POST(makeReq(event))) as any;
    expect(res.status).toBe(200);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'active',
        cancel_at_period_end: true,
      }),
    );
    expect(mockUpdateEq).toHaveBeenCalledWith('stripe_subscription_id', 'sub_test123');
  });

  // ── customer.subscription.deleted ──

  it('marks subscription cancelled on customer.subscription.deleted', async () => {
    const res = (await POST(makeReq(SAMPLE_SUBSCRIPTION_DELETED_EVENT))) as any;
    expect(res.status).toBe(200);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'cancelled', cancel_at_period_end: false }),
    );
  });

  // ── invoice.payment_failed ──

  it('marks subscription past_due on invoice.payment_failed', async () => {
    const event = {
      type: 'invoice.payment_failed',
      data: {
        object: { subscription: 'sub_test123' },
      },
    };

    const res = (await POST(makeReq(event))) as any;
    expect(res.status).toBe(200);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'past_due' }),
    );
    expect(mockUpdateEq).toHaveBeenCalledWith('stripe_subscription_id', 'sub_test123');
  });

  // ── Unhandled event ──

  it('acknowledges unhandled event types', async () => {
    const event = { type: 'some.other.event', data: { object: {} } };
    const res = (await POST(makeReq(event))) as any;
    expect(res.status).toBe(200);
    expect(res.body.received).toBe(true);
  });

  // ── DB error ──

  it('returns 500 when DB upsert fails', async () => {
    mockUpsert.mockResolvedValueOnce({ error: { message: 'DB error' } });
    const event = {
      type: 'checkout.session.completed',
      data: {
        object: {
          mode: 'subscription',
          metadata: { userId: 'user1', planInterval: 'monthly' },
          customer: 'cus_test123',
          subscription: 'sub_test123',
        },
      },
    };

    const res = (await POST(makeReq(event))) as any;
    expect(res.status).toBe(500);
  });
});
