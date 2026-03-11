jest.mock('../../services/geminiService', () => ({
  generateCoverLetterContent: jest.fn(async () => ({
    greeting: 'Dear Hiring Manager,',
    opening: 'I am writing to apply...',
    bodyParagraphs: ['Body paragraph 1'],
    closing: 'Thank you for your consideration.',
    signOff: 'Sincerely,',
    fullName: 'Test User',
    email: 'test@example.com',
    phone: '+1234567890',
    templateId: '',
    detectedLanguage: 'en',
  })),
}));

jest.mock('../../templates/coverLetterRender', () => ({
  renderCoverLetterToHtml: jest.fn(() => '<div>Cover Letter HTML</div>'),
}));

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: unknown, opts?: { status?: number }) => ({
      body,
      status: opts?.status ?? 200,
    })),
  },
}));

const mockGetServerUser = jest.fn();
jest.mock('../../lib/getServerUser', () => ({
  getServerUser: (...args: unknown[]) => mockGetServerUser(...args),
}));

const mockFrom = jest.fn();
jest.mock('../../lib/supabase', () => ({
  supabaseAdmin: { from: mockFrom },
}));

jest.mock('@sentry/nextjs', () => ({
  captureException: jest.fn(),
  flush: jest.fn(async () => true),
}));

import { POST } from '../../app/api/generate-cover-letter/route';
import { NextRequest } from 'next/server';

function fakeProSubscription() {
  mockFrom.mockReturnValue({
    select: jest.fn(() => ({
      eq: jest.fn(() => ({
        single: jest.fn(async () => ({
          data: { status: 'active', current_period_end: '2026-04-01T00:00:00Z' },
          error: null,
        })),
      })),
    })),
  });
}

function fakeFreeUser() {
  mockFrom.mockReturnValue({
    select: jest.fn(() => ({
      eq: jest.fn(() => ({
        single: jest.fn(async () => ({
          data: null,
          error: { code: 'PGRST116' },
        })),
      })),
    })),
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockGetServerUser.mockResolvedValue({ user: { id: 'user123' }, error: null });
  fakeProSubscription();
});

describe('POST /api/generate-cover-letter', () => {
  it('returns 200 with html and coverLetterContent for pro user', async () => {
    const req = {
      json: async () => ({
        profileData: { fullName: 'Test User', email: 'test@example.com', phone: '+1234567890' },
        templateId: 'modern',
        resumeId: 'resume-123',
      }),
    } as unknown as NextRequest;

    const res = (await POST(req)) as unknown as { body: Record<string, unknown>; status: number };
    expect(res.status).toBe(200);
    expect(res.body.html).toBe('<div>Cover Letter HTML</div>');
    expect((res.body.coverLetterContent as Record<string, unknown>).greeting).toBe('Dear Hiring Manager,');
  });

  it('returns 403 for free user', async () => {
    fakeFreeUser();

    const req = {
      json: async () => ({
        profileData: { fullName: 'Test User' },
        templateId: 'modern',
        resumeId: 'resume-123',
      }),
    } as unknown as NextRequest;

    const res = (await POST(req)) as unknown as { body: Record<string, unknown>; status: number };
    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/Pro subscription required/i);
  });

  it('returns 401 for unauthenticated user', async () => {
    mockGetServerUser.mockResolvedValue({ user: null, error: 'Not authenticated' });

    const req = {
      json: async () => ({
        profileData: { fullName: 'Test' },
        templateId: 'modern',
        resumeId: 'resume-123',
      }),
    } as unknown as NextRequest;

    const res = (await POST(req)) as unknown as { body: Record<string, unknown>; status: number };
    expect(res.status).toBe(401);
  });

  it('returns 400 when profileData.fullName is missing', async () => {
    const req = {
      json: async () => ({
        profileData: {},
        templateId: 'modern',
        resumeId: 'resume-123',
      }),
    } as unknown as NextRequest;

    const res = (await POST(req)) as unknown as { body: Record<string, unknown>; status: number };
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/fullName/i);
  });

  it('returns 400 when resumeId is missing', async () => {
    const req = {
      json: async () => ({
        profileData: { fullName: 'Test' },
        templateId: 'modern',
      }),
    } as unknown as NextRequest;

    const res = (await POST(req)) as unknown as { body: Record<string, unknown>; status: number };
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/resumeId/i);
  });

  it('passes job description and company to Gemini service', async () => {
    const { generateCoverLetterContent } = require('../../services/geminiService');

    const req = {
      json: async () => ({
        profileData: { fullName: 'Test User' },
        templateId: 'modern',
        resumeId: 'resume-123',
        jobDescription: 'Looking for a senior engineer...',
        companyName: 'Google',
        hiringManagerName: 'Jane Smith',
      }),
    } as unknown as NextRequest;

    await POST(req);

    expect(generateCoverLetterContent).toHaveBeenCalledWith(
      expect.objectContaining({ fullName: 'Test User' }),
      expect.objectContaining({
        jobDescription: 'Looking for a senior engineer...',
        companyName: 'Google',
        hiringManagerName: 'Jane Smith',
      }),
    );
  });
});
