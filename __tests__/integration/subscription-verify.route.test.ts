/* eslint-env jest */
jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: any, opts?: any) => ({ body, status: opts?.status ?? 200 })),
  },
}));

const mockGetServerUser = jest.fn();
jest.mock('../../lib/getServerUser', () => ({
  getServerUser: (...args: any[]) => mockGetServerUser(...args),
}));

const mockRetrieveSession = jest.fn();
const mockRetrieveSubscription = jest.fn();
jest.mock('../../lib/stripe', () => ({
  stripe: {
    checkout: { sessions: { retrieve: (...args: any[]) => mockRetrieveSession(...args) } },
    subscriptions: { retrieve: (...args: any[]) => mockRetrieveSubscription(...args) },
  },
}));

const mockUpsert = jest.fn();
jest.mock('../../lib/supabase', () => ({
  supabaseAdmin: {
    from: jest.fn(() => ({
      upsert: mockUpsert,
    })),
  },
}));

import { POST } from '../../app/api/subscription/verify/route';
import { NextRequest } from 'next/server';

function makeReq(body: any): NextRequest {
  return { json: async () => body } as unknown as NextRequest;
}

describe('POST /api/subscription/verify', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns 401 if not authenticated', async () => {
    mockGetServerUser.mockResolvedValue({ user: null, error: 'No session' });
    const res = (await POST(makeReq({ sessionId: 'cs_test_123' }))) as any;
    expect(res.status).toBe(401);
  });

  it('returns 400 if sessionId is missing', async () => {
    mockGetServerUser.mockResolvedValue({ user: { id: 'u1' } });
    const res = (await POST(makeReq({}))) as any;
    expect(res.status).toBe(400);
  });

  it('returns 403 if session belongs to different user', async () => {
    mockGetServerUser.mockResolvedValue({ user: { id: 'u1' } });
    mockRetrieveSession.mockResolvedValue({
      mode: 'subscription',
      subscription: 'sub_123',
      metadata: { userId: 'u-other' },
      customer: 'cus_123',
    });
    const res = (await POST(makeReq({ sessionId: 'cs_test_123' }))) as any;
    expect(res.status).toBe(403);
  });

  it('upserts subscription and returns pro tier on success', async () => {
    mockGetServerUser.mockResolvedValue({ user: { id: 'u1' } });
    mockRetrieveSession.mockResolvedValue({
      mode: 'subscription',
      subscription: 'sub_123',
      metadata: { userId: 'u1', planInterval: 'monthly', language: 'en' },
      customer: 'cus_123',
    });
    mockRetrieveSubscription.mockResolvedValue({
      id: 'sub_123',
      status: 'active',
      current_period_start: Math.floor(Date.now() / 1000) - 86400,
      current_period_end: Math.floor(Date.now() / 1000) + 86400 * 30,
      cancel_at_period_end: false,
    });
    mockUpsert.mockResolvedValue({ error: null });

    const res = (await POST(makeReq({ sessionId: 'cs_test_123' }))) as any;
    expect(res.status).toBe(200);
    expect(res.body.tier).toBe('pro');
    expect(res.body.status).toBe('active');
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: 'u1',
        stripe_subscription_id: 'sub_123',
        status: 'active',
      }),
      { onConflict: 'user_id' },
    );
  });
});
