/**
 * Spec: POST /api/pix/create
 *
 * Tests Mercado Pago PIX charge creation.
 * Verifies: auth, planInterval validation, language gate, amount lookup, MP API call, response shape.
 */

// --- Mocks must be set up before imports ---

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: any, opts?: any) => ({ body, status: opts?.status ?? 200 })),
  },
}));

const mockPaymentCreate = jest.fn();
jest.mock('../../lib/mercadopago', () => ({
  mpPayment: { create: mockPaymentCreate },
}));

const mockGetServerUser = jest.fn();
jest.mock('../../lib/getServerUser', () => ({
  getServerUser: (...args: any[]) => mockGetServerUser(...args),
}));

import { POST } from '../../app/api/pix/create/route';
import { NextRequest } from 'next/server';

const ORIGINAL_ENV = process.env;
beforeAll(() => {
  process.env = {
    ...ORIGINAL_ENV,
    PIX_PRICE_MONTHLY_BRL: '29.90',
    PIX_PRICE_YEARLY_BRL: '149.90',
  };
});
afterAll(() => {
  process.env = ORIGINAL_ENV;
});

const mockPixPaymentResponse = {
  id: 12345,
  status: 'pending',
  point_of_interaction: {
    transaction_data: {
      qr_code: '00020126580014br.gov.bcb.pix',
      qr_code_base64: 'iVBORw0KGgoAAAANSUhEUgAAA',
      ticket_url: 'https://www.mercadopago.com.br/payments/12345',
    },
  },
  date_of_expiration: '2026-03-11T12:30:00.000-03:00',
};

function makeReq(body: Record<string, any>) {
  return { json: async () => body } as unknown as NextRequest;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockGetServerUser.mockResolvedValue({
    user: { id: 'user1', email: 'joao@test.com' },
    error: null,
  });
  mockPaymentCreate.mockResolvedValue(mockPixPaymentResponse);
});

describe('POST /api/pix/create', () => {
  it('returns 401 when not authenticated', async () => {
    mockGetServerUser.mockResolvedValue({ user: null, error: 'Not authenticated' });
    const res = (await POST(makeReq({ planInterval: 'monthly', language: 'pt' }))) as any;
    expect(res.status).toBe(401);
  });

  it('returns 400 when planInterval is missing', async () => {
    const res = (await POST(makeReq({ language: 'pt' }))) as any;
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/planInterval/i);
  });

  it('returns 400 when planInterval is invalid', async () => {
    const res = (await POST(makeReq({ planInterval: 'weekly', language: 'pt' }))) as any;
    expect(res.status).toBe(400);
  });

  it('returns 400 when language is not pt', async () => {
    const res = (await POST(makeReq({ planInterval: 'monthly', language: 'en' }))) as any;
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Brazilian/i);
  });

  it('returns 400 when language is missing', async () => {
    const res = (await POST(makeReq({ planInterval: 'monthly' }))) as any;
    expect(res.status).toBe(400);
  });

  it('creates PIX charge with correct amount for monthly', async () => {
    const res = (await POST(makeReq({ planInterval: 'monthly', language: 'pt' }))) as any;
    expect(res.status).toBe(200);
    expect(mockPaymentCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({
          payment_method_id: 'pix',
          transaction_amount: 29.90,
          payer: { email: 'joao@test.com' },
          metadata: expect.objectContaining({
            userId: 'user1',
            planInterval: 'monthly',
            language: 'pt',
          }),
        }),
      }),
    );
    expect(res.body).toMatchObject({
      chargeId: 12345,
      qrCode: 'iVBORw0KGgoAAAANSUhEUgAAA',
      pixCopyPaste: '00020126580014br.gov.bcb.pix',
      expiresAt: '2026-03-11T12:30:00.000-03:00',
    });
  });

  it('creates PIX charge with correct amount for yearly', async () => {
    const res = (await POST(makeReq({ planInterval: 'yearly', language: 'pt' }))) as any;
    expect(res.status).toBe(200);
    expect(mockPaymentCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({
          transaction_amount: 149.90,
        }),
      }),
    );
  });

  it('returns 500 when Mercado Pago throws', async () => {
    mockPaymentCreate.mockRejectedValue(new Error('MP API error'));
    const res = (await POST(makeReq({ planInterval: 'monthly', language: 'pt' }))) as any;
    expect(res.status).toBe(500);
    expect(res.body.error).toBeTruthy();
  });
});
