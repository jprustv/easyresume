jest.mock('../../services/geminiService', () => ({
  generateResumeHtml: jest.fn(async () => '<div>INTEGRATION OK</div>'),
  // Also mock optional headline generation to avoid a TypeError when the
  // route tries to call it. This prevents a noisy console warning during
  // the integration test run.
  generateProfileFieldText: jest.fn(async () => 'Generated headline'),
  generateResumeContent: jest.fn(async () => ({
    fullName: 'Test User',
    headline: 'Engineer',
    summary: 'A summary',
    experiences: [],
    education: [],
    skills: [],
  })),
}));

jest.mock('../../templates/render', () => ({
  renderTemplateToHtml: jest.fn(() => '<div>TEMPLATE HTML</div>'),
}));

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: any, opts?: any) => ({ body, status: opts?.status ?? 200 }))
  }
}));

const mockGetServerUser = jest.fn();
jest.mock('../../lib/getServerUser', () => ({
  getServerUser: (...args: any[]) => mockGetServerUser(...args),
}));

const mockFrom = jest.fn();
jest.mock('../../lib/supabase', () => ({
  supabaseAdmin: { from: mockFrom },
}));

import { POST } from '../../app/api/generate-resume/route';
import { NextRequest } from 'next/server';
import { generateResumeHtml } from '../../services/geminiService';
import { NextResponse } from 'next/server';

beforeEach(() => {
  jest.clearAllMocks();
  // Default: authenticated pro user
  mockGetServerUser.mockResolvedValue({ user: { id: 'user123' }, error: null });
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
});

describe('generate-resume API route', () => {
  it('calls generateResumeHtml and returns the result in JSON', async () => {
    const req = { json: async () => ({ data: { name: 'Test' } }) } as unknown as NextRequest;
    const res = (await POST(req as NextRequest)) as unknown as { body: any, status: number };

    // Because the route will generate a headline when missing, assert the
    // generated headline is included in the data passed to generateResumeHtml.
    expect(generateResumeHtml).toHaveBeenCalledWith({ name: 'Test', headline: 'Generated headline' }, undefined, 42, undefined);
    expect(res.status).toBe(200);
    expect(res.body.html).toBe('<div>INTEGRATION OK</div>');
  });

  it('returns 403 when free user requests a pro template', async () => {
    // User has no subscription (free tier)
    mockFrom.mockReturnValue({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(async () => ({ data: null, error: { code: 'PGRST116' } })),
        })),
      })),
    });

    const req = {
      json: async () => ({
        data: { fullName: 'Test User' },
        templateId: 'creative', // pro template
      }),
    } as unknown as NextRequest;
    const res = (await POST(req)) as unknown as { body: any; status: number };

    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/Pro subscription required/i);
  });

  it('allows free user to use a free template', async () => {
    mockFrom.mockReturnValue({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(async () => ({ data: null, error: { code: 'PGRST116' } })),
        })),
      })),
    });

    const req = {
      json: async () => ({
        data: { fullName: 'Test User' },
        templateId: 'modern', // free template
      }),
    } as unknown as NextRequest;
    const res = (await POST(req)) as unknown as { body: any; status: number };

    expect(res.status).toBe(200);
  });
});
