/**
 * Spec: GET /api/download
 * 
 * Tests the resume PDF download route.
 * Verifies: input validation, payment verification, file retrieval, streaming, error handling.
 */

jest.mock('next/server', () => {
  const actualNextResponse = jest.requireActual('next/server').NextResponse;
  return {
    NextResponse: actualNextResponse,
    NextRequest: jest.requireActual('next/server').NextRequest,
  };
});

const mockFrom = jest.fn();
const mockStorageFrom = jest.fn();

jest.mock('../../lib/supabase', () => ({
  supabaseAdmin: {
    from: (...args: any[]) => mockFrom(...args),
    storage: {
      from: (...args: any[]) => mockStorageFrom(...args),
    },
  },
}));

import { GET } from '../../app/api/download/route';
import { NextRequest } from 'next/server';

beforeEach(() => {
  jest.clearAllMocks();
});

function makeRequest(params: Record<string, string> = {}) {
  const url = new URL('http://localhost:3000/api/download');
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  return new NextRequest(url);
}

describe('GET /api/download', () => {
  it('returns 400 when resumeId is missing', async () => {
    const req = makeRequest({});
    const res = await GET(req);
    expect(res.status).toBe(400);
  });

  it('returns 403 when no payment exists', async () => {
    mockFrom.mockImplementation((table: string) => {
      if (table === 'payments') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              eq: jest.fn(() => ({
                order: jest.fn(() => ({
                  limit: jest.fn(async () => ({ data: [], error: null })),
                })),
              })),
            })),
          })),
        };
      }
    });

    const req = makeRequest({ resumeId: 'no-payment-id' });
    const res = await GET(req);
    expect(res.status).toBe(403);
  });

  it('returns 403 when payment query errors', async () => {
    mockFrom.mockImplementation((table: string) => {
      if (table === 'payments') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              eq: jest.fn(() => ({
                order: jest.fn(() => ({
                  limit: jest.fn(async () => ({ data: null, error: { message: 'DB error' } })),
                })),
              })),
            })),
          })),
        };
      }
    });

    const req = makeRequest({ resumeId: 'error-id' });
    const res = await GET(req);
    expect(res.status).toBe(403);
  });

  it('returns 404 when resume record not found', async () => {
    mockFrom.mockImplementation((table: string) => {
      if (table === 'payments') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              eq: jest.fn(() => ({
                order: jest.fn(() => ({
                  limit: jest.fn(async () => ({
                    data: [{ has_paid: true, resume_id: 'res123' }],
                    error: null,
                  })),
                })),
              })),
            })),
          })),
        };
      }
      if (table === 'resumes') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn(async () => ({
                data: null,
                error: { message: 'Not found' },
              })),
            })),
          })),
        };
      }
    });

    const req = makeRequest({ resumeId: 'res123' });
    const res = await GET(req);
    expect(res.status).toBe(404);
  });

  it('returns PDF with correct headers on successful download', async () => {
    const mockPdfContent = new Uint8Array([37, 80, 68, 70]); // %PDF header bytes
    const mockBlob = new Blob([mockPdfContent], { type: 'application/pdf' });

    mockFrom.mockImplementation((table: string) => {
      if (table === 'payments') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              eq: jest.fn(() => ({
                order: jest.fn(() => ({
                  limit: jest.fn(async () => ({
                    data: [{ has_paid: true, resume_id: 'res123' }],
                    error: null,
                  })),
                })),
              })),
            })),
          })),
        };
      }
      if (table === 'resumes') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn(async () => ({
                data: { storage_path: 'user1/resumes/res123.pdf' },
                error: null,
              })),
            })),
          })),
        };
      }
    });

    mockStorageFrom.mockReturnValue({
      download: jest.fn(async () => ({
        data: mockBlob,
        error: null,
      })),
    });

    const req = makeRequest({ resumeId: 'res123' });
    const res = await GET(req);

    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toBe('application/pdf');
    expect(res.headers.get('Content-Disposition')).toContain('Resume_Final.pdf');
  });

  it('returns 404 when file not found in storage', async () => {
    mockFrom.mockImplementation((table: string) => {
      if (table === 'payments') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              eq: jest.fn(() => ({
                order: jest.fn(() => ({
                  limit: jest.fn(async () => ({
                    data: [{ has_paid: true, resume_id: 'res123' }],
                    error: null,
                  })),
                })),
              })),
            })),
          })),
        };
      }
      if (table === 'resumes') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn(async () => ({
                data: { storage_path: 'user1/resumes/res123.pdf' },
                error: null,
              })),
            })),
          })),
        };
      }
    });

    mockStorageFrom.mockReturnValue({
      download: jest.fn(async () => ({
        data: null,
        error: { message: 'File not found' },
      })),
    });

    const req = makeRequest({ resumeId: 'res123' });
    const res = await GET(req);
    expect(res.status).toBe(404);
  });
});
