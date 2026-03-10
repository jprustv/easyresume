/**
 * Spec: GET /api/admin/overview
 * Tests admin overview KPI route: auth, admin gate, data aggregation.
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

import { GET } from '../../app/api/admin/overview/route';

function makeReq() {
  return {} as any;
}

function mockQueryResult(data: any, count?: number) {
  const chain: Record<string, jest.Mock> = {};
  const terminal = async () => ({ data, error: null, count: count ?? data?.length ?? 0 });
  for (const m of ['select', 'eq', 'gte', 'order', 'limit', 'single']) {
    chain[m] = jest.fn(() => chain);
  }
  // Override terminal methods
  chain.select = jest.fn(() => {
    // Return chain that resolves at terminal
    const inner: Record<string, jest.Mock> = {};
    for (const m of ['eq', 'gte', 'order', 'limit', 'single']) {
      inner[m] = jest.fn(() => inner);
    }
    // Make it awaitable by adding then
    (inner as any).then = (resolve: any) => resolve({ data, error: null, count: count ?? data?.length ?? 0 });
    return inner;
  });
  return chain;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockGetServerUser.mockResolvedValue({ user: { id: 'admin-1' }, error: null });
  mockVerifyAdmin.mockResolvedValue(true);
  mockListUsers.mockResolvedValue({ data: { users: [{ id: 'u1' }, { id: 'u2' }] }, error: null });
  mockGetCachedPrices.mockResolvedValue({ usd_monthly: 999, usd_yearly: 9999 });

  // Default: all from() queries return empty
  mockFrom.mockImplementation(() => {
    const chain: Record<string, any> = {};
    const result = Promise.resolve({ data: [], error: null, count: 0 });
    for (const m of ['select', 'eq', 'gte', 'order', 'limit', 'single', 'in']) {
      chain[m] = jest.fn(() => chain);
    }
    chain.then = result.then.bind(result);
    chain.catch = result.catch.bind(result);
    return chain;
  });
});

describe('GET /api/admin/overview', () => {
  it('returns 401 when not authenticated', async () => {
    mockGetServerUser.mockResolvedValue({ user: null, error: 'Not auth' });
    const res = await GET();
    const json = await res.json();
    expect(res.status).toBe(401);
    expect(json.error).toBeDefined();
  });

  it('returns 403 for non-admin user', async () => {
    mockVerifyAdmin.mockResolvedValue(false);
    const res = await GET();
    const json = await res.json();
    expect(res.status).toBe(403);
    expect(json.error).toBe('Forbidden');
  });

  it('returns KPI data for admin user', async () => {
    const res = await GET();
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json).toHaveProperty('totalUsers', 2);
    expect(json).toHaveProperty('totalResumes');
    expect(json).toHaveProperty('activeSubscriptions');
    expect(json).toHaveProperty('mrr');
    expect(json).toHaveProperty('churnCount');
    expect(json).toHaveProperty('activeUsers7d');
    expect(json).toHaveProperty('activeUsers30d');
  });
});
