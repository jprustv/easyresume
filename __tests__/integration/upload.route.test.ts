/**
 * Spec: POST /api/upload
 *
 * Tests the resume upload route.
 * Verifies: input validation, PDF upload to Supabase Storage, DB record creation,
 *           optional HTML upload, error handling.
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
  withScope: jest.fn(),
}));

const mockStorageUpload = jest.fn();
const mockDbInsert = jest.fn();

jest.mock('../../lib/supabase', () => ({
  supabaseAdmin: {
    from: jest.fn((table: string) => {
      if (table === 'resumes') {
        return {
          insert: jest.fn((data: any) => {
            mockDbInsert(data);
            return {
              select: jest.fn(() => ({
                single: jest.fn(async () => ({
                  data: { id: 'generated-uuid' },
                  error: null,
                })),
              })),
            };
          }),
          update: jest.fn(() => ({
            eq: jest.fn(() => ({
              select: jest.fn(() => ({
                single: jest.fn(async () => ({
                  data: { id: 'existing-uuid' },
                  error: null,
                })),
              })),
            })),
          })),
          // Fallback query: .select('id').eq(...).is(...).order(...).limit(...).single()
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              is: jest.fn(() => ({
                order: jest.fn(() => ({
                  limit: jest.fn(() => ({
                    single: jest.fn(async () => ({
                      data: null, // no existing resume found by default
                      error: null,
                    })),
                  })),
                })),
              })),
            })),
          })),
        };
      }
      return {};
    }),
    storage: {
      from: jest.fn(() => ({
        upload: mockStorageUpload,
      })),
    },
  },
}));

// Mock crypto.randomUUID
jest.mock('crypto', () => ({
  ...jest.requireActual('crypto'),
  randomUUID: () => 'generated-uuid',
}));

import { POST } from '../../app/api/upload/route';
import { NextRequest } from 'next/server';

beforeEach(() => {
  jest.clearAllMocks();
  mockStorageUpload.mockResolvedValue({ error: null });
});

function createFormData(fields: Record<string, string | Blob>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    if (value instanceof Blob) {
      fd.append(key, value, 'resume.pdf');
    } else {
      fd.append(key, value);
    }
  }
  return fd;
}

function makeUploadRequest(formData: FormData) {
  const req = {
    formData: async () => formData,
  } as unknown as NextRequest;
  return req;
}

describe('POST /api/upload', () => {
  it('returns 400 when file is missing', async () => {
    const fd = createFormData({ userId: 'user1', type: 'final' });
    const req = makeUploadRequest(fd);
    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json.error).toMatch(/missing/i);
  });

  it('returns 400 when userId is missing', async () => {
    const file = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
    const fd = createFormData({ file: file, type: 'final' });
    const req = makeUploadRequest(fd);
    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json.error).toMatch(/missing/i);
  });

  it('returns 400 when type is missing', async () => {
    const file = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
    const fd = createFormData({ file: file, userId: 'user1' });
    const req = makeUploadRequest(fd);
    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json.error).toMatch(/missing/i);
  });

  it('uploads PDF to Supabase Storage and creates DB record', async () => {
    const file = new Blob(['%PDF-1.4 mock content'], { type: 'application/pdf' });
    const fd = createFormData({ file: file, userId: 'user1', type: 'final' });
    const req = makeUploadRequest(fd);
    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.resumeId).toBe('generated-uuid');

    // Verify storage upload was called
    expect(mockStorageUpload).toHaveBeenCalledWith(
      expect.stringContaining('user1/resumes/'),
      expect.any(ArrayBuffer),
      expect.objectContaining({ contentType: 'application/pdf' }),
    );

    // Verify DB insert was called
    expect(mockDbInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'generated-uuid',
        user_id: 'user1',
        status: 'generated',
      }),
    );
  });

  it('uploads HTML alongside PDF when provided', async () => {
    const file = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
    const fd = new FormData();
    fd.append('file', file, 'resume.pdf');
    fd.append('userId', 'user1');
    fd.append('type', 'final');
    fd.append('html', '<div>Resume HTML</div>');

    const req = makeUploadRequest(fd);
    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.htmlUploaded).toBe(true);
    expect(json.htmlPath).toContain('.html');

    // Should have been called twice: once for PDF, once for HTML
    expect(mockStorageUpload).toHaveBeenCalledTimes(2);
  });

  it('returns 500 when storage upload fails', async () => {
    mockStorageUpload.mockResolvedValue({ error: { message: 'Storage full' } });

    const file = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
    const fd = createFormData({ file: file, userId: 'user1', type: 'final' });
    const req = makeUploadRequest(fd);
    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(500);
    expect(json.error).toBeTruthy();
  });

  it('succeeds even if HTML upload fails (non-critical)', async () => {
    // First call (PDF) succeeds, second call (HTML) fails
    mockStorageUpload
      .mockResolvedValueOnce({ error: null })
      .mockResolvedValueOnce({ error: { message: 'HTML upload failed' } });

    const file = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
    const fd = new FormData();
    fd.append('file', file, 'resume.pdf');
    fd.append('userId', 'user1');
    fd.append('type', 'final');
    fd.append('html', '<div>Resume</div>');

    const req = makeUploadRequest(fd);
    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.htmlUploaded).toBe(false);
  });
});
