jest.mock('../../services/geminiService', () => ({
  generateResumeHtml: jest.fn(async () => '<div>TAILORED HTML</div>'),
  generateProfileFieldText: jest.fn(async () => 'Generated headline'),
  generateResumeContent: jest.fn(async () => ({
    fullName: 'Jane Doe',
    headline: 'Senior Software Engineer',
    professionalSummary: 'Tailored summary for the role',
    experience: [
      { title: 'Software Engineer', company: 'Acme Corp', duration: '2022 - Present', bullets: ['Built scalable services'] },
    ],
    education: [{ school: 'MIT', degree: 'BSc Computer Science', year: '2020' }],
    skills: ['TypeScript', 'React', 'Node.js'],
    certifications: [],
    courses: [],
    languages: ['English'],
  })),
}));

jest.mock('../../templates/render', () => ({
  renderTemplateToHtml: jest.fn(() => '<div>TAILORED TEMPLATE HTML</div>'),
}));

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: any, opts?: any) => ({ body, status: opts?.status ?? 200 })),
  },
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
import { generateResumeContent } from '../../services/geminiService';
import { MINIMAL_PROFILE } from '../helpers/fixtures';

const SAMPLE_JOB_DESCRIPTION = `
  Senior Software Engineer at TechCorp.
  Requirements: 5+ years experience with TypeScript, React, Node.js.
  Experience with microservices architecture and cloud platforms (AWS/GCP).
  Strong problem-solving skills and ability to mentor junior developers.
`;

/** Helper: mock an authenticated pro user with active subscription */
function mockProUser() {
  mockGetServerUser.mockResolvedValue({ user: { id: 'user-pro' }, error: null });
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

/** Helper: mock a free user (no subscription) */
function mockFreeUser() {
  mockGetServerUser.mockResolvedValue({ user: { id: 'user-free' }, error: null });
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
  mockProUser();
});

describe('job-tailoring API route', () => {
  it('passes jobDescription to generateResumeContent for pro user', async () => {
    const req = {
      json: async () => ({
        data: MINIMAL_PROFILE,
        templateId: 'modern',
        jobDescription: SAMPLE_JOB_DESCRIPTION,
      }),
    } as unknown as NextRequest;

    const res = (await POST(req)) as unknown as { body: any; status: number };

    expect(generateResumeContent).toHaveBeenCalledWith(
      expect.objectContaining({ fullName: 'Jane Doe' }),
      undefined, // userInstructions
      42,        // seed
      SAMPLE_JOB_DESCRIPTION.trim(), // jobDescription (trimmed)
    );
    expect(res.status).toBe(200);
    expect(res.body.html).toBe('<div>TAILORED TEMPLATE HTML</div>');
  });

  it('returns 403 when free user sends jobDescription', async () => {
    mockFreeUser();

    const req = {
      json: async () => ({
        data: MINIMAL_PROFILE,
        jobDescription: SAMPLE_JOB_DESCRIPTION,
      }),
    } as unknown as NextRequest;

    const res = (await POST(req)) as unknown as { body: any; status: number };

    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/pro/i);
  });

  it('generates normally when jobDescription is not provided', async () => {
    const req = {
      json: async () => ({
        data: MINIMAL_PROFILE,
        templateId: 'modern',
      }),
    } as unknown as NextRequest;

    const res = (await POST(req)) as unknown as { body: any; status: number };

    // generateResumeContent should NOT receive a jobDescription
    expect(generateResumeContent).toHaveBeenCalledWith(
      expect.anything(),
      undefined,
      42,
      undefined, // no jobDescription
    );
    expect(res.status).toBe(200);
  });

  it('truncates very long job descriptions to 3000 chars', async () => {
    const longJd = 'x'.repeat(5000);

    const req = {
      json: async () => ({
        data: MINIMAL_PROFILE,
        templateId: 'modern',
        jobDescription: longJd,
      }),
    } as unknown as NextRequest;

    await POST(req);

    expect(generateResumeContent).toHaveBeenCalledWith(
      expect.anything(),
      undefined,
      42,
      'x'.repeat(3000), // truncated
    );
  });
});
