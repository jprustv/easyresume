/**
 * Integration tests for POST/DELETE /api/resumes/[id]/share
 */
import type { NextRequest } from 'next/server';

// ── Mocks ────────────────────────────────────────────────────────────────────

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: any, opts?: any) => ({ body, status: opts?.status ?? 200 })),
  },
}));

const mockGetUser = jest.fn();
const mockFrom = jest.fn();

jest.mock('../../lib/supabase-server', () => ({
  createSupabaseServerClient: jest.fn(async () => ({
    auth: { getUser: () => mockGetUser() },
    from: mockFrom,
  })),
}));

// Import AFTER mocks
import { POST, DELETE } from '../../app/api/resumes/[id]/share/route';

// ── Helpers ──────────────────────────────────────────────────────────────────

function makeContext(id: string) {
  return { params: Promise.resolve({ id }) };
}

function mockSelectChain(data: any, error: any = null) {
  return {
    select: jest.fn(() => ({
      eq: jest.fn().mockReturnThis(),
      single: jest.fn(async () => ({ data, error })),
    })),
  };
}

function mockUpdateChain(error: any = null) {
  return {
    update: jest.fn(() => ({
      eq: jest.fn(() => ({
        eq: jest.fn(() => ({ error })),
      })),
    })),
  };
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('POST /api/resumes/[id]/share', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'user-789' } },
      error: null,
    });
  });

  it('returns 401 when not authenticated', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: { message: 'No session' } });

    const res = (await POST({} as NextRequest, makeContext('r1'))) as any;

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Unauthorized');
  });

  it('returns 404 when resume not found', async () => {
    mockFrom.mockReturnValue({
      ...mockSelectChain(null, { message: 'not found' }),
    });

    const res = (await POST({} as NextRequest, makeContext('r1'))) as any;

    expect(res.status).toBe(404);
  });

  it('generates share token and returns share URL', async () => {
    // First call: select (fetch resume) — returns resume with no active share
    // Second call: update — succeeds
    let callCount = 0;
    mockFrom.mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        return {
          select: jest.fn(() => ({
            eq: jest.fn().mockReturnThis(),
            single: jest.fn(async () => ({
              data: {
                id: 'r1',
                share_token: null,
                share_enabled: false,
                share_expires_at: null,
                profile_data: { fullName: 'Jane Smith' },
              },
              error: null,
            })),
          })),
        };
      }
      return mockUpdateChain(null);
    });

    const res = (await POST({} as NextRequest, makeContext('r1'))) as any;

    expect(res.status).toBe(200);
    expect(res.body.shareToken).toBeDefined();
    expect(res.body.shareUrl).toMatch(/^\/r\//);
  });

  it('returns existing token when share is active', async () => {
    const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    mockFrom.mockReturnValue({
      select: jest.fn(() => ({
        eq: jest.fn().mockReturnThis(),
        single: jest.fn(async () => ({
          data: {
            id: 'r1',
            share_token: 'existing-abc',
            share_enabled: true,
            share_expires_at: futureDate,
            profile_data: { fullName: 'Jane' },
          },
          error: null,
        })),
      })),
    });

    const res = (await POST({} as NextRequest, makeContext('r1'))) as any;

    expect(res.status).toBe(200);
    expect(res.body.shareToken).toBe('existing-abc');
    expect(res.body.shareUrl).toBe('/r/existing-abc');
  });
});

describe('DELETE /api/resumes/[id]/share', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetUser.mockResolvedValue({
      data: { user: { id: 'user-789' } },
      error: null,
    });
  });

  it('returns 401 when not authenticated', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: { message: 'No session' } });

    const res = (await DELETE({} as NextRequest, makeContext('r1'))) as any;

    expect(res.status).toBe(401);
  });

  it('disables sharing and returns success', async () => {
    mockFrom.mockReturnValue(mockUpdateChain(null));

    const res = (await DELETE({} as NextRequest, makeContext('r1'))) as any;

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
