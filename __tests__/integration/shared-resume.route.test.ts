/**
 * Integration tests for GET /api/shared/[token] — public shared resume endpoint
 */
import type { NextRequest } from 'next/server';

// ── Mocks ────────────────────────────────────────────────────────────────────

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: any, opts?: any) => ({ body, status: opts?.status ?? 200, headers: opts?.headers })),
  },
}));

const mockFrom = jest.fn();
jest.mock('../../lib/supabase', () => ({
  supabaseAdmin: { from: mockFrom },
}));

// Import AFTER mocks
import { GET } from '../../app/api/shared/[token]/route';

// ── Helpers ──────────────────────────────────────────────────────────────────

function makeContext(token: string) {
  return { params: Promise.resolve({ token }) };
}

function mockSelectReturning(data: any, error: any = null) {
  mockFrom.mockReturnValue({
    select: jest.fn(() => ({
      eq: jest.fn().mockReturnThis(),
      gt: jest.fn().mockReturnThis(),
      single: jest.fn(async () => ({ data, error })),
    })),
  });
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('GET /api/shared/[token]', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns resume HTML for valid active token', async () => {
    mockSelectReturning({
      html_content: '<div>My Resume</div>',
      share_author_name: 'John Doe',
      template_id: 'modern',
    });

    const res = (await GET({} as NextRequest, makeContext('valid-token'))) as any;

    expect(res.status).toBe(200);
    expect(res.body.html_content).toBe('<div>My Resume</div>');
    expect(res.body.author_name).toBe('John Doe');
    expect(res.body.template_id).toBe('modern');
  });

  it('returns 404 for nonexistent token', async () => {
    mockSelectReturning(null, { code: 'PGRST116' });

    const res = (await GET({} as NextRequest, makeContext('nonexistent'))) as any;

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Not found');
  });

  it('returns 404 for expired token (same response as nonexistent)', async () => {
    // DB query filters by share_expires_at > now(), so expired tokens get null
    mockSelectReturning(null, { code: 'PGRST116' });

    const res = (await GET({} as NextRequest, makeContext('expired-token'))) as any;

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Not found');
  });

  it('returns 404 for disabled share (same response)', async () => {
    // DB query filters by share_enabled=true, so disabled tokens get null
    mockSelectReturning(null, { code: 'PGRST116' });

    const res = (await GET({} as NextRequest, makeContext('disabled-token'))) as any;

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Not found');
  });

  it('does not expose profile_data or ats_score', async () => {
    mockSelectReturning({
      html_content: '<div>Resume</div>',
      share_author_name: 'Jane',
      template_id: 'classic',
    });

    const res = (await GET({} as NextRequest, makeContext('valid-token'))) as any;

    expect(res.body).not.toHaveProperty('profile_data');
    expect(res.body).not.toHaveProperty('ats_score');
    expect(res.body).not.toHaveProperty('user_id');
  });

  it('sets Cache-Control header on success', async () => {
    mockSelectReturning({
      html_content: '<div>Resume</div>',
      share_author_name: 'Jane',
      template_id: 'modern',
    });

    const res = (await GET({} as NextRequest, makeContext('valid-token'))) as any;

    expect(res.headers?.['Cache-Control']).toBe('public, max-age=300');
  });
});
