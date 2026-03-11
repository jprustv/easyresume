jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: unknown, opts?: { status?: number }) => ({
      body,
      status: opts?.status ?? 200,
    })),
  },
}));

const mockGetCoverLetter = jest.fn();
const mockUpsertCoverLetter = jest.fn();

jest.mock('../../lib/coverLetterManager', () => ({
  getCoverLetter: (...args: unknown[]) => mockGetCoverLetter(...args),
  upsertCoverLetter: (...args: unknown[]) => mockUpsertCoverLetter(...args),
}));

const mockGetUser = jest.fn();
jest.mock('../../lib/supabase-server', () => ({
  createSupabaseServerClient: jest.fn(async () => ({
    auth: { getUser: () => mockGetUser() },
    from: jest.fn(),
  })),
}));

import { GET, POST } from '../../app/api/resumes/[id]/cover-letter/route';

const mockCoverLetter = {
  id: 'cl-123',
  resume_id: 'resume-456',
  user_id: 'user-789',
  html_content: '<div>Cover Letter</div>',
  content: { greeting: 'Dear Hiring Manager,' },
  created_at: '2026-03-11T00:00:00Z',
  updated_at: '2026-03-11T00:00:00Z',
};

function makeContext(resumeId: string) {
  return { params: Promise.resolve({ id: resumeId }) };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockGetUser.mockResolvedValue({
    data: { user: { id: 'user-789' } },
    error: null,
  });
});

describe('GET /api/resumes/[id]/cover-letter', () => {
  it('returns cover letter when it exists', async () => {
    mockGetCoverLetter.mockResolvedValue(mockCoverLetter);

    const req = new Request('http://localhost/api/resumes/resume-456/cover-letter');
    const res = (await GET(req, makeContext('resume-456'))) as unknown as {
      body: Record<string, unknown>;
      status: number;
    };

    expect(res.status).toBe(200);
    expect(res.body.coverLetter).toEqual(mockCoverLetter);
    expect(mockGetCoverLetter).toHaveBeenCalledWith(expect.anything(), 'user-789', 'resume-456');
  });

  it('returns null when no cover letter exists', async () => {
    mockGetCoverLetter.mockResolvedValue(null);

    const req = new Request('http://localhost/api/resumes/resume-456/cover-letter');
    const res = (await GET(req, makeContext('resume-456'))) as unknown as {
      body: Record<string, unknown>;
      status: number;
    };

    expect(res.status).toBe(200);
    expect(res.body.coverLetter).toBeNull();
  });

  it('returns 401 for unauthenticated user', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: { message: 'No session' } });

    const req = new Request('http://localhost/api/resumes/resume-456/cover-letter');
    const res = (await GET(req, makeContext('resume-456'))) as unknown as {
      body: Record<string, unknown>;
      status: number;
    };

    expect(res.status).toBe(401);
  });
});

describe('POST /api/resumes/[id]/cover-letter', () => {
  it('saves cover letter and returns it', async () => {
    mockUpsertCoverLetter.mockResolvedValue(mockCoverLetter);

    const req = new Request('http://localhost/api/resumes/resume-456/cover-letter', {
      method: 'POST',
      body: JSON.stringify({
        html: '<div>Cover Letter</div>',
        content: { greeting: 'Dear Hiring Manager,' },
      }),
      headers: { 'Content-Type': 'application/json' },
    });
    const res = (await POST(req, makeContext('resume-456'))) as unknown as {
      body: Record<string, unknown>;
      status: number;
    };

    expect(res.status).toBe(200);
    expect(res.body.coverLetter).toEqual(mockCoverLetter);
    expect(mockUpsertCoverLetter).toHaveBeenCalledWith(
      expect.anything(),
      'user-789',
      expect.objectContaining({
        resumeId: 'resume-456',
        htmlContent: '<div>Cover Letter</div>',
      }),
    );
  });

  it('returns 400 when html is missing', async () => {
    const req = new Request('http://localhost/api/resumes/resume-456/cover-letter', {
      method: 'POST',
      body: JSON.stringify({ content: { greeting: 'Hi' } }),
      headers: { 'Content-Type': 'application/json' },
    });
    const res = (await POST(req, makeContext('resume-456'))) as unknown as {
      body: Record<string, unknown>;
      status: number;
    };

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/html/i);
  });

  it('returns 401 for unauthenticated user', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: { message: 'No session' } });

    const req = new Request('http://localhost/api/resumes/resume-456/cover-letter', {
      method: 'POST',
      body: JSON.stringify({ html: '<div>test</div>' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const res = (await POST(req, makeContext('resume-456'))) as unknown as {
      body: Record<string, unknown>;
      status: number;
    };

    expect(res.status).toBe(401);
  });
});
