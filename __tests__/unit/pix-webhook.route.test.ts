/**
 * Spec: POST /api/pix/webhook
 *
 * Tests Mercado Pago PIX webhook (IPN) handler.
 * Verifies: signature validation, topic filtering, payment fetch,
 * subscription upsert for approved payments, metadata handling, error cases.
 */

// --- Mocks must be set up before imports ---

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: any, opts?: any) => ({ body, status: opts?.status ?? 200 })),
  },
}));

const mockPaymentGet = jest.fn();
jest.mock('../../lib/mercadopago', () => ({
  mpPayment: { get: mockPaymentGet },
}));

const mockUpsert = jest.fn(async () => ({ error: null }));
const mockFrom = jest.fn(() => ({ upsert: mockUpsert }));
jest.mock('../../lib/supabase', () => ({
  supabaseAdmin: { from: mockFrom },
}));

import { POST } from '../../app/api/pix/webhook/route';
import { NextRequest } from 'next/server';
import { createHmac } from 'crypto';

const WEBHOOK_SECRET = 'test-webhook-secret-key';
const ORIGINAL_ENV = process.env;

beforeAll(() => {
  process.env = { ...ORIGINAL_ENV, MERCADO_PAGO_WEBHOOK_SECRET: WEBHOOK_SECRET };
});
afterAll(() => {
  process.env = ORIGINAL_ENV;
});

/**
 * Build a valid x-signature header for given dataId and requestId.
 */
function buildSignature(dataId: string, requestId: string): string {
  const ts = '1710000000';
  const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
  const hash = createHmac('sha256', WEBHOOK_SECRET).update(manifest).digest('hex');
  return `ts=${ts},v1=${hash}`;
}

function makeReq(
  body: Record<string, any>,
  opts: { xSignature?: string; xRequestId?: string } = {},
): NextRequest {
  const dataId = body?.data?.id?.toString() ?? '';
  const requestId = opts.xRequestId ?? 'req-123';
  const signature = opts.xSignature ?? buildSignature(dataId, requestId);

  return {
    json: async () => body,
    headers: {
      get: (name: string) => {
        if (name === 'x-signature') return signature;
        if (name === 'x-request-id') return requestId;
        return null;
      },
    },
  } as unknown as NextRequest;
}

const approvedPayment = {
  id: 99001,
  status: 'approved',
  metadata: { user_id: 'user-abc-123', plan_interval: 'monthly', language: 'pt' },
};

const yearlyApproved = {
  id: 99002,
  status: 'approved',
  metadata: { user_id: 'user-xyz-456', plan_interval: 'yearly', language: 'pt' },
};

const pendingPayment = {
  id: 99003,
  status: 'pending',
  metadata: { user_id: 'user-abc-123', plan_interval: 'monthly', language: 'pt' },
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('POST /api/pix/webhook', () => {
  // --- Signature validation ---
  it('returns 401 with invalid signature', async () => {
    const req = makeReq(
      { type: 'payment', data: { id: 99001 } },
      { xSignature: 'ts=123,v1=invalidsig' },
    );
    const res = (await POST(req)) as any;
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid signature');
  });

  it('returns 401 when x-signature header is missing', async () => {
    const body = { type: 'payment', data: { id: 99001 } };
    const req = {
      json: async () => body,
      headers: { get: () => null },
    } as unknown as NextRequest;

    const res = (await POST(req)) as any;
    expect(res.status).toBe(401);
  });

  // --- Topic filtering ---
  it('returns 200 and ignores non-payment topics', async () => {
    const req = makeReq({ type: 'test', data: { id: 1 } });
    const res = (await POST(req)) as any;
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ received: true });
    expect(mockPaymentGet).not.toHaveBeenCalled();
  });

  // --- Approved payment → subscription upsert ---
  it('upserts monthly subscription on approved payment', async () => {
    mockPaymentGet.mockResolvedValue(approvedPayment);
    const req = makeReq({ type: 'payment', data: { id: 99001 } });
    const res = (await POST(req)) as any;

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ received: true });
    expect(mockPaymentGet).toHaveBeenCalledWith({ id: 99001 });
    expect(mockFrom).toHaveBeenCalledWith('subscriptions');
    expect(mockUpsert).toHaveBeenCalledTimes(1);

    const upsertArg = mockUpsert.mock.calls[0][0];
    expect(upsertArg.user_id).toBe('user-abc-123');
    expect(upsertArg.payment_method).toBe('pix');
    expect(upsertArg.mp_payment_id).toBe('99001');
    expect(upsertArg.status).toBe('active');
    expect(upsertArg.plan_interval).toBe('monthly');
    expect(upsertArg.price_currency).toBe('brl');
    expect(upsertArg.cancel_at_period_end).toBe(false);
    expect(upsertArg.reminder_sent).toBe(false);
    expect(upsertArg.stripe_customer_id).toBeNull();
    expect(upsertArg.stripe_subscription_id).toBeNull();

    // Verify period_end is ~1 month after period_start
    const start = new Date(upsertArg.current_period_start);
    const end = new Date(upsertArg.current_period_end);
    const diffDays = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
    expect(diffDays).toBeGreaterThanOrEqual(28);
    expect(diffDays).toBeLessThanOrEqual(31);

    // onConflict should be user_id
    expect(mockUpsert.mock.calls[0][1]).toEqual({ onConflict: 'user_id' });
  });

  it('upserts yearly subscription on approved payment', async () => {
    mockPaymentGet.mockResolvedValue(yearlyApproved);
    const req = makeReq({ type: 'payment', data: { id: 99002 } });
    const res = (await POST(req)) as any;

    expect(res.status).toBe(200);
    const upsertArg = mockUpsert.mock.calls[0][0];
    expect(upsertArg.user_id).toBe('user-xyz-456');
    expect(upsertArg.plan_interval).toBe('yearly');

    // Verify period_end is ~365 days after period_start
    const start = new Date(upsertArg.current_period_start);
    const end = new Date(upsertArg.current_period_end);
    const diffDays = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
    expect(diffDays).toBeGreaterThanOrEqual(365);
    expect(diffDays).toBeLessThanOrEqual(366);
  });

  // --- Non-approved statuses should not upsert ---
  it('does not upsert subscription for pending payments', async () => {
    mockPaymentGet.mockResolvedValue(pendingPayment);
    const req = makeReq({ type: 'payment', data: { id: 99003 } });
    const res = (await POST(req)) as any;

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ received: true });
    expect(mockUpsert).not.toHaveBeenCalled();
  });

  it('does not upsert subscription for rejected payments', async () => {
    mockPaymentGet.mockResolvedValue({
      id: 99004,
      status: 'rejected',
      metadata: { user_id: 'user-abc-123', plan_interval: 'monthly' },
    });
    const req = makeReq({ type: 'payment', data: { id: 99004 } });
    const res = (await POST(req)) as any;

    expect(res.status).toBe(200);
    expect(mockUpsert).not.toHaveBeenCalled();
  });

  // --- Missing metadata ---
  it('returns 400 when metadata lacks userId', async () => {
    mockPaymentGet.mockResolvedValue({
      id: 99005,
      status: 'approved',
      metadata: { plan_interval: 'monthly' },
    });
    const req = makeReq({ type: 'payment', data: { id: 99005 } });
    const res = (await POST(req)) as any;

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Missing userId in metadata');
  });

  // --- Payment not found ---
  it('returns 404 when payment is not found at MP', async () => {
    mockPaymentGet.mockResolvedValue(null);
    const req = makeReq({ type: 'payment', data: { id: 99999 } });
    const res = (await POST(req)) as any;

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Payment not found');
  });

  // --- Supabase upsert error ---
  it('returns 500 when supabase upsert fails', async () => {
    mockPaymentGet.mockResolvedValue(approvedPayment);
    mockUpsert.mockResolvedValueOnce({ error: { message: 'DB error' } });
    const req = makeReq({ type: 'payment', data: { id: 99001 } });
    const res = (await POST(req)) as any;

    expect(res.status).toBe(500);
  });

  // --- MP API error ---
  it('returns 500 when MP API throws', async () => {
    mockPaymentGet.mockRejectedValue(new Error('MP unavailable'));
    const req = makeReq({ type: 'payment', data: { id: 99001 } });
    const res = (await POST(req)) as any;

    expect(res.status).toBe(500);
    expect(res.body.error).toBe('MP unavailable');
  });

  // --- Missing data.id ---
  it('returns 400 when data.id is missing for payment topic', async () => {
    const req = makeReq({ type: 'payment', data: {} });
    const res = (await POST(req)) as any;

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Missing data.id');
  });
});
