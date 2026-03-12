/**
 * Spec: POST /api/cron/expiry-reminders
 *
 * Tests the daily cron route that sends expiry reminder emails for PIX subscriptions.
 * Verifies: auth (CRON_SECRET), query filtering, email sending, reminder_sent update, counts.
 */

// --- Mocks must be set up before imports ---

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: any, opts?: any) => ({ body, status: opts?.status ?? 200 })),
  },
}));

const mockResendSend = jest.fn(async () => ({ data: { id: 'email-1' }, error: null }));
jest.mock('resend', () => ({
  Resend: jest.fn(() => ({ emails: { send: mockResendSend } })),
}));

const mockSelect = jest.fn();
const mockUpdate = jest.fn();
const mockGetUserById = jest.fn();
const mockEq = jest.fn();
const mockLte = jest.fn();
const mockGt = jest.fn();

// Build chainable query builder
const buildChain = (result: any) => {
  const chain: Record<string, jest.Mock> = {};
  chain.select = jest.fn(() => chain);
  chain.eq = jest.fn(() => chain);
  chain.lte = jest.fn(() => chain);
  chain.gt = jest.fn(async () => result);
  chain.update = jest.fn(() => chain);
  return chain;
};

let selectChain: ReturnType<typeof buildChain>;
let updateChain: ReturnType<typeof buildChain>;

const mockFrom = jest.fn((table: string) => {
  // Return appropriate chain based on method called
  return {
    select: (...args: any[]) => {
      selectChain.select(...args);
      return {
        eq: (...a: any[]) => {
          selectChain.eq(...a);
          return {
            eq: (...b: any[]) => {
              selectChain.eq(...b);
              return {
                eq: (...c: any[]) => {
                  selectChain.eq(...c);
                  return {
                    lte: (...d: any[]) => {
                      selectChain.lte(...d);
                      return {
                        gt: selectChain.gt,
                      };
                    },
                  };
                },
              };
            },
          };
        },
      };
    },
    update: (...args: any[]) => {
      updateChain.update(...args);
      return {
        eq: updateChain.eq,
      };
    },
  };
});

jest.mock('../../lib/supabase', () => ({
  supabaseAdmin: {
    from: (...args: any[]) => mockFrom(...args),
    auth: {
      admin: {
        getUserById: (...args: any[]) => mockGetUserById(...args),
      },
    },
  },
}));

import { POST } from '../../app/api/cron/expiry-reminders/route';
import { NextRequest } from 'next/server';

const CRON_SECRET = 'test-cron-secret';
const ORIGINAL_ENV = process.env;

beforeAll(() => {
  process.env = {
    ...ORIGINAL_ENV,
    CRON_SECRET,
    RESEND_API_KEY: 're_test_123',
    RESEND_FROM_EMAIL: 'test@easyresume.com.br',
  };
});
afterAll(() => {
  process.env = ORIGINAL_ENV;
});

function makeReq(secret?: string): NextRequest {
  return {
    headers: {
      get: (name: string) => {
        if (name === 'authorization') return secret ? `Bearer ${secret}` : null;
        return null;
      },
    },
  } as unknown as NextRequest;
}

const twoDaysFromNow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();

beforeEach(() => {
  jest.clearAllMocks();
  selectChain = buildChain({ data: [], error: null });
  updateChain = buildChain({ error: null });
  updateChain.eq.mockResolvedValue({ error: null });
});

describe('POST /api/cron/expiry-reminders', () => {
  it('returns 401 when CRON_SECRET is wrong', async () => {
    const res = (await POST(makeReq('wrong-secret'))) as any;
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Unauthorized');
  });

  it('returns 401 when authorization header is missing', async () => {
    const res = (await POST(makeReq())) as any;
    expect(res.status).toBe(401);
  });

  it('returns sent=0 when no expiring PIX subs found', async () => {
    selectChain.gt.mockResolvedValue({ data: [], error: null });
    const res = (await POST(makeReq(CRON_SECRET))) as any;
    expect(res.status).toBe(200);
    expect(res.body.sent).toBe(0);
    expect(mockResendSend).not.toHaveBeenCalled();
  });

  it('sends reminder for PIX sub expiring within 3 days', async () => {
    selectChain.gt.mockResolvedValue({
      data: [{ user_id: 'user-pix-1', current_period_end: twoDaysFromNow, plan_interval: 'monthly' }],
      error: null,
    });
    mockGetUserById.mockResolvedValue({
      data: { user: { email: 'joao@test.com' } },
      error: null,
    });

    const res = (await POST(makeReq(CRON_SECRET))) as any;
    expect(res.status).toBe(200);
    expect(res.body.sent).toBe(1);
    expect(mockResendSend).toHaveBeenCalledTimes(1);
    expect(mockResendSend.mock.calls[0][0].to).toEqual(['joao@test.com']);
    // Verify reminder_sent updated
    expect(updateChain.update).toHaveBeenCalledWith({ reminder_sent: true });
  });

  it('handles multiple expiring subs', async () => {
    selectChain.gt.mockResolvedValue({
      data: [
        { user_id: 'user-1', current_period_end: twoDaysFromNow, plan_interval: 'monthly' },
        { user_id: 'user-2', current_period_end: twoDaysFromNow, plan_interval: 'yearly' },
      ],
      error: null,
    });
    mockGetUserById
      .mockResolvedValueOnce({ data: { user: { email: 'user1@test.com' } }, error: null })
      .mockResolvedValueOnce({ data: { user: { email: 'user2@test.com' } }, error: null });

    const res = (await POST(makeReq(CRON_SECRET))) as any;
    expect(res.status).toBe(200);
    expect(res.body.sent).toBe(2);
    expect(mockResendSend).toHaveBeenCalledTimes(2);
  });

  it('skips user when email not found', async () => {
    selectChain.gt.mockResolvedValue({
      data: [{ user_id: 'user-no-email', current_period_end: twoDaysFromNow, plan_interval: 'monthly' }],
      error: null,
    });
    mockGetUserById.mockResolvedValue({
      data: { user: { email: null } },
      error: null,
    });

    const res = (await POST(makeReq(CRON_SECRET))) as any;
    expect(res.status).toBe(200);
    expect(res.body.sent).toBe(0);
    expect(mockResendSend).not.toHaveBeenCalled();
  });

  it('returns 500 when query fails', async () => {
    selectChain.gt.mockResolvedValue({
      data: null,
      error: { message: 'DB error' },
    });

    const res = (await POST(makeReq(CRON_SECRET))) as any;
    expect(res.status).toBe(500);
  });

  it('continues processing when individual email fails', async () => {
    selectChain.gt.mockResolvedValue({
      data: [
        { user_id: 'user-1', current_period_end: twoDaysFromNow, plan_interval: 'monthly' },
        { user_id: 'user-2', current_period_end: twoDaysFromNow, plan_interval: 'monthly' },
      ],
      error: null,
    });
    mockGetUserById
      .mockResolvedValueOnce({ data: { user: { email: 'user1@test.com' } }, error: null })
      .mockResolvedValueOnce({ data: { user: { email: 'user2@test.com' } }, error: null });
    mockResendSend
      .mockRejectedValueOnce(new Error('Email failed'))
      .mockResolvedValueOnce({ data: { id: 'email-2' }, error: null });

    const res = (await POST(makeReq(CRON_SECRET))) as any;
    expect(res.status).toBe(200);
    // First failed, second succeeded
    expect(res.body.sent).toBe(1);
  });
});
