/**
 * Spec: GET /api/preview
 *
 * Tests the resume HTML preview retrieval route.
 * Verifies: input validation, auth, user ownership, HTML retrieval from storage, error handling.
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

const mockGetServerUser = jest.fn();
jest.mock('../../lib/getServerUser', () => ({
  getServerUser: (...args: any[]) => mockGetServerUser(...args),
}));

import { GET } from '../../app/api/preview/route';
import { NextRequest } from 'next/server';

beforeEach(() => {
  jest.clearAllMocks();
  mockGetServerUser.mockResolvedValue({ user: { id: 'user1' }, error: null });
});

function makeRequest(params: Record<string, string> = {}) {
  const url = new URL('http://localhost:3000/api/preview');
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  return new NextRequest(url);
}

/** Set up mocks for an owned resume with HTML in storage */
function setupOwnedResumeWithHtml(html: string = '<div>Resume</div>') {
  mockFrom.mockImplementation((table: string) => {
    if (table === 'resumes') {
      return {
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            single: jest.fn(async () => ({
              data: { storage_path: 'user1/resumes/res123.pdf', user_id: 'user1' },
              error: null,
            })),
          })),
        })),
      };
    }
  });

  const htmlBlob = new Blob([html], { type: 'text/html' });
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

  it('returns 401 when not authenticated', async () => {
    mockGetServerUser.mockResolvedValue({ user: null, error: 'Not authenticated' });
    const req = makeRequest({ resumeId: 'res123' });
    const res = await GET(req);
    expect(res.status).toBe(401);
  });

  it('returns 403 when resume belongs to different user', async () => {
    mockFrom.mockImplementation((table: string) => {
      if (table === 'resumes') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn(async () => ({
                data: { storage_path: 'other/resumes/res123.pdf', user_id: 'other_user' },
                error: null,
              })),
            })),
          })),
        };
      }
    });

    const req = makeRequest({ resumeId: 'res123' });
    const res = await GET(req);
    expect(res.status).toBe(403);
  });

  it('returns 404 when resume record not found', async () => {
    mockFrom.mockImplementation((table: string) => {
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

  it('returns HTML preview for owned resume', async () => {
    const expectedHtml = '<div class="resume">Jane Doe</div>';
    setupOwnedResumeWithHtml(expectedHtml);

    const req = makeRequest({ resumeId: 'res123' });
    const res = await GET(req);

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.html).toBe(expectedHtml);
  });

  it('returns 404 when HTML file not in storage', async () => {
    mockFrom.mockImplementation((table: string) => {
      if (table === 'resumes') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn(async () => ({
                data: { storage_path: 'user1/resumes/res123.pdf', user_id: 'user1' },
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
    setupOwnedResumeWithHtml('<div>test</div>');

    const req = makeRequest({ resumeId: 'res123' });
    await GET(req);

    const downloadMock = mockStorageFrom.mock.results[0]?.value?.download;
    expect(downloadMock).toHaveBeenCalledWith(
      expect.stringContaining('.html'),
    );
  });
});
