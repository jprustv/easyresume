/**
 * Spec: GET /api/pix/status/[chargeId]
 *
 * Tests Mercado Pago payment status polling.
 * Verifies: auth, chargeId validation, status mapping, error handling.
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

const mockGetServerUser = jest.fn();
jest.mock('../../lib/getServerUser', () => ({
  getServerUser: (...args: any[]) => mockGetServerUser(...args),
}));

import { GET } from '../../app/api/pix/status/[chargeId]/route';
import { NextRequest } from 'next/server';

function makeReq(): NextRequest {
  return {} as unknown as NextRequest;
}

function makeParams(chargeId: string) {
  return { params: Promise.resolve({ chargeId }) };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockGetServerUser.mockResolvedValue({
    user: { id: 'user1', email: 'joao@test.com' },
    error: null,
  });
});

describe('GET /api/pix/status/[chargeId]', () => {
  it('returns 401 when not authenticated', async () => {
    mockGetServerUser.mockResolvedValue({ user: null, error: 'Not authenticated' });
    const res = (await GET(makeReq(), makeParams('12345'))) as any;
    expect(res.status).toBe(401);
  });

  it('returns 400 when chargeId is not a number', async () => {
    const res = (await GET(makeReq(), makeParams('abc'))) as any;
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Invalid/i);
  });

  it('returns pending when payment is pending', async () => {
    mockPaymentGet.mockResolvedValue({ status: 'pending' });
    const res = (await GET(makeReq(), makeParams('12345'))) as any;
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'pending' });
    expect(mockPaymentGet).toHaveBeenCalledWith({ id: 12345 });
  });

  it('returns approved when payment is approved', async () => {
    mockPaymentGet.mockResolvedValue({ status: 'approved' });
    const res = (await GET(makeReq(), makeParams('12345'))) as any;
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'approved' });
  });

  it('returns expired when payment is cancelled', async () => {
    mockPaymentGet.mockResolvedValue({ status: 'cancelled' });
    const res = (await GET(makeReq(), makeParams('12345'))) as any;
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'expired' });
  });

  it('returns rejected when payment is rejected', async () => {
    mockPaymentGet.mockResolvedValue({ status: 'rejected' });
    const res = (await GET(makeReq(), makeParams('12345'))) as any;
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'rejected' });
  });

  it('returns pending for in_process status', async () => {
    mockPaymentGet.mockResolvedValue({ status: 'in_process' });
    const res = (await GET(makeReq(), makeParams('12345'))) as any;
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'pending' });
  });

  it('returns 404 when payment not found', async () => {
    mockPaymentGet.mockResolvedValue(null);
    const res = (await GET(makeReq(), makeParams('99999'))) as any;
    expect(res.status).toBe(404);
  });

  it('returns 500 when Mercado Pago throws', async () => {
    mockPaymentGet.mockRejectedValue(new Error('MP API error'));
    const res = (await GET(makeReq(), makeParams('12345'))) as any;
    expect(res.status).toBe(500);
    expect(res.body.error).toBeTruthy();
  });
});
