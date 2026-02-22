/**
 * Spec: GET /api/preview
 *
 * Tests the resume HTML preview retrieval route.
 * Verifies: input validation, payment verification, HTML retrieval from storage, error handling.
 */

jest.mock('next/server', () => {
  const actual = jest.requireActual('next/server');
  return {
    NextResponse: actual.NextResponse,
    NextRequest: actual.NextRequest,
  };
});

// Silence Sentry in tests
jest.mock('@sentry/nextjs', () => ({
  captureException: jest.fn(),
  flush: jest.fn(async () => {}),
}));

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

import { GET } from '../../app/api/preview/route';
import { NextRequest } from 'next/server';

beforeEach(() => {
  jest.clearAllMocks();
});

function makeRequest(params: Record<string, string> = {}) {
  const url = new URL('http://localhost:3000/api/preview');
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  return new NextRequest(url);
}

/** Set up mocks for a paid resume with HTML in storage */
function setupPaidResumeWithHtml(html: string = '<div>Resume</div>') {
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

  const htmlBlob = new Blob([html], { type: 'text/html' });
  // Add .text() method since Node Blob may need it
  (htmlBlob as any).text = async () => html;

  mockStorageFrom.mockReturnValue({
    download: jest.fn(async () => ({
      data: htmlBlob,
      error: null,
    })),
  });
}

describe('GET /api/preview', () => {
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

    const req = makeRequest({ resumeId: 'unpaid-id' });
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

  it('returns HTML preview for paid resume', async () => {
    const expectedHtml = '<div class="resume">Jane Doe</div>';
    setupPaidResumeWithHtml(expectedHtml);

    const req = makeRequest({ resumeId: 'res123' });
    const res = await GET(req);

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.html).toBe(expectedHtml);
  });

  it('returns 404 when HTML file not in storage', async () => {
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

  it('derives .html path from .pdf storage path', async () => {
    setupPaidResumeWithHtml('<div>test</div>');

    const req = makeRequest({ resumeId: 'res123' });
    await GET(req);

    // The storage download should have been called with .html extension
    const downloadMock = mockStorageFrom.mock.results[0]?.value?.download;
    expect(downloadMock).toHaveBeenCalledWith(
      expect.stringContaining('.html'),
    );
  });
});
