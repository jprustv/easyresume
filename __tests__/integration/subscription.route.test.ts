/**
 * Spec: Subscription API routes
 *
 * Tests GET /api/subscription, POST /api/subscription/cancel, POST /api/subscription/portal
 * Verifies: tier derivation, cancel logic, portal session creation, auth gating.
 */

// --- Mocks must be set up before imports ---

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: any, opts?: any) => ({ body, status: opts?.status ?? 200 })),
  },
}));

const mockSubscriptionsUpdate = jest.fn();
const mockPortalCreate = jest.fn();
jest.mock('../../lib/stripe', () => ({
  stripe: {
    subscriptions: { update: mockSubscriptionsUpdate },
    billingPortal: { sessions: { create: mockPortalCreate } },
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

import { SAMPLE_USER_ID, SAMPLE_SUBSCRIPTION, EXPIRED_SUBSCRIPTION } from '../helpers/fixtures';

const ORIGINAL_ENV = process.env;
beforeAll(() => {
  process.env = { ...ORIGINAL_ENV, NEXT_PUBLIC_APP_URL: 'https://easyresume.app' };
});
afterAll(() => { process.env = ORIGINAL_ENV; });

beforeEach(() => {
  jest.clearAllMocks();
  mockGetServerUser.mockResolvedValue({ user: { id: SAMPLE_USER_ID }, error: null });
});

// --------------- Helpers ---------------

/** Build a fluent Supabase mock chain that resolves from .single() */
function mockSelectChain(data: any, error: any = null) {
  return {
    select: jest.fn(() => ({
      eq: jest.fn(() => ({
        single: jest.fn(async () => ({ data, error })),
      })),
    })),
    update: jest.fn(() => ({
      eq: jest.fn(async () => ({ error: null })),
    })),
  };
}

// ======================== GET /api/subscription ========================

describe('GET /api/subscription', () => {
  let GET: any;
  beforeAll(async () => {
    ({ GET } = await import('../../app/api/subscription/route'));
  });

  it('returns pro tier for active subscription', async () => {
    mockFrom.mockReturnValue(mockSelectChain(SAMPLE_SUBSCRIPTION));
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.body.tier).toBe('pro');
    expect(res.body.status).toBe('active');
    expect(res.body.planInterval).toBe('monthly');
  });

  it('returns free tier when no subscription exists', async () => {
    mockFrom.mockReturnValue(mockSelectChain(null, { code: 'PGRST116', message: 'No rows' }));
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.body.tier).toBe('free');
  });

  it('returns free tier for expired subscription', async () => {
    mockFrom.mockReturnValue(mockSelectChain(EXPIRED_SUBSCRIPTION));
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.body.tier).toBe('free');
  });

  it('returns 401 when not authenticated', async () => {
    mockGetServerUser.mockResolvedValue({ user: null, error: 'Not authenticated' });
    const res = await GET();
    expect(res.status).toBe(401);
  });
});

// ======================== POST /api/subscription/cancel ========================

describe('POST /api/subscription/cancel', () => {
  let POST: any;
  beforeAll(async () => {
    ({ POST } = await import('../../app/api/subscription/cancel/route'));
  });

  it('cancels subscription at period end', async () => {
    const updateMock = jest.fn(() => ({ eq: jest.fn(async () => ({ error: null })) }));
    mockFrom.mockImplementation((table: string) => {
      if (table === 'subscriptions') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn(async () => ({
                data: {
                  stripe_subscription_id: 'sub_test123',
                  current_period_end: '2026-04-01T00:00:00Z',
                  status: 'active',
                },
                error: null,
              })),
            })),
          })),
          update: updateMock,
        };
      }
      return {};
    });

    mockSubscriptionsUpdate.mockResolvedValue({ id: 'sub_test123', cancel_at_period_end: true });

    const res = await POST();
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.currentPeriodEnd).toBe('2026-04-01T00:00:00Z');
    expect(mockSubscriptionsUpdate).toHaveBeenCalledWith('sub_test123', { cancel_at_period_end: true });
    expect(updateMock).toHaveBeenCalled();
  });

  it('returns 404 when no active subscription', async () => {
    mockFrom.mockReturnValue(mockSelectChain(null, { code: 'PGRST116', message: 'No rows' }));
    const res = await POST();
    expect(res.status).toBe(404);
  });

  it('returns 401 when not authenticated', async () => {
    mockGetServerUser.mockResolvedValue({ user: null, error: 'Not authenticated' });
    const res = await POST();
    expect(res.status).toBe(401);
  });
});

// ======================== POST /api/subscription/portal ========================

describe('POST /api/subscription/portal', () => {
  let POST: any;
  beforeAll(async () => {
    ({ POST } = await import('../../app/api/subscription/portal/route'));
  });

  it('returns portal URL', async () => {
    mockFrom.mockReturnValue(mockSelectChain({ stripe_customer_id: 'cus_test123' }));
    mockPortalCreate.mockResolvedValue({ url: 'https://billing.stripe.com/session/test' });

    const res = await POST();
    expect(res.status).toBe(200);
    expect(res.body.url).toBe('https://billing.stripe.com/session/test');
    expect(mockPortalCreate).toHaveBeenCalledWith(
      expect.objectContaining({ customer: 'cus_test123' }),
    );
  });

  it('returns 404 when no subscription found', async () => {
    mockFrom.mockReturnValue(mockSelectChain(null, { code: 'PGRST116' }));
    const res = await POST();
    expect(res.status).toBe(404);
  });

  it('returns 401 when not authenticated', async () => {
    mockGetServerUser.mockResolvedValue({ user: null, error: 'Not authenticated' });
    const res = await POST();
    expect(res.status).toBe(401);
  });
});
