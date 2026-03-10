/**
 * Spec: GET /api/admin/users
 * Tests admin users route: auth, admin gate, pagination, search, filter.
 */

jest.mock('next/server', () => {
  const actual = jest.requireActual('next/server');
  return { NextResponse: actual.NextResponse };
});

jest.mock('@sentry/nextjs', () => ({
  captureException: jest.fn(),
  flush: jest.fn(async () => {}),
}));

const mockGetServerUser = jest.fn();
jest.mock('../../lib/getServerUser', () => ({
  getServerUser: (...args: any[]) => mockGetServerUser(...args),
}));

const mockVerifyAdmin = jest.fn();
jest.mock('../../lib/adminAuth', () => ({
  verifyAdmin: (...args: any[]) => mockVerifyAdmin(...args),
}));

const mockGetCachedPrices = jest.fn();
jest.mock('../../lib/adminPrices', () => ({
  getCachedPrices: (...args: any[]) => mockGetCachedPrices(...args),
}));

const mockListUsers = jest.fn();
const mockFrom = jest.fn();

jest.mock('../../lib/supabase', () => ({
  supabaseAdmin: {
    auth: { admin: { listUsers: (...args: any[]) => mockListUsers(...args) } },
    from: (...args: any[]) => mockFrom(...args),
  },
}));

import { GET } from '../../app/api/admin/users/route';
import { createMockRequest } from '../helpers/mockNextRequest';

function makeReq(params: Record<string, string> = {}) {
  return createMockRequest({ searchParams: params });
}

const fakeUsers = [
  { id: 'u1', email: 'alice@test.com', created_at: '2025-01-01T00:00:00Z', last_sign_in_at: '2025-06-01T00:00:00Z' },
  { id: 'u2', email: 'bob@test.com', created_at: '2025-02-01T00:00:00Z', last_sign_in_at: '2025-06-20T00:00:00Z' },
  { id: 'u3', email: 'carol@test.com', created_at: '2025-03-01T00:00:00Z', last_sign_in_at: null },
];

beforeEach(() => {
  jest.clearAllMocks();
  mockGetServerUser.mockResolvedValue({ user: { id: 'admin-1' }, error: null });
  mockVerifyAdmin.mockResolvedValue(true);
  mockListUsers.mockResolvedValue({ data: { users: fakeUsers }, error: null });
  mockGetCachedPrices.mockResolvedValue({ usd_monthly: 999, usd_yearly: 9999 });

  // subscriptions query
  mockFrom.mockImplementation((table: string) => {
    const chain: Record<string, any> = {};
    let result: Promise<any>;
    if (table === 'subscriptions') {
      result = Promise.resolve({
        data: [
          { user_id: 'u1', status: 'active', stripe_price_id: 'price_monthly', current_period_end: '2025-12-31T00:00:00Z' },
        ],
        error: null,
      });
    } else if (table === 'resumes') {
      result = Promise.resolve({
        data: [{ user_id: 'u1' }, { user_id: 'u1' }, { user_id: 'u2' }],
        error: null,
      });
    } else {
      result = Promise.resolve({ data: [], error: null });
    }
    for (const m of ['select', 'eq', 'gte', 'order', 'limit', 'single', 'in']) {
      chain[m] = jest.fn(() => chain);
    }
    chain.then = result.then.bind(result);
    chain.catch = result.catch.bind(result);
    return chain;
  });
});

describe('GET /api/admin/users', () => {
  it('returns 401 when not authenticated', async () => {
    mockGetServerUser.mockResolvedValue({ user: null, error: 'Not auth' });
    const res = await GET(makeReq());
    expect(res.status).toBe(401);
  });

  it('returns 403 for non-admin user', async () => {
    mockVerifyAdmin.mockResolvedValue(false);
    const res = await GET(makeReq());
    expect(res.status).toBe(403);
  });

  it('returns paginated user list for admin', async () => {
    const res = await GET(makeReq());
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.users).toBeDefined();
    expect(Array.isArray(json.users)).toBe(true);
    expect(json).toHaveProperty('total');
    expect(json).toHaveProperty('page');
  });

  it('filters users by email search', async () => {
    const res = await GET(makeReq({ search: 'alice' }));
    const json = await res.json();
    expect(res.status).toBe(200);
    // should filter to only alice
    const emails = json.users.map((u: any) => u.email);
    expect(emails).toContain('alice@test.com');
    expect(emails).not.toContain('bob@test.com');
  });
});
