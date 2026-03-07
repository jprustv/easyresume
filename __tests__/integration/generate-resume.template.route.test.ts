// Mock gemini service — include all functions the route imports
jest.mock('../../services/geminiService', () => ({
  generateResumeHtml: jest.fn(async () => '<div>legacy html</div>'),
  generateProfileFieldText: jest.fn(async () => 'Generated headline'),
  generateResumeContent: jest.fn(async () => ({
    professionalSummary: 'Smart engineer.',
    headline: 'Engineer · Platform',
    fullName: 'Test User',
    email: 'test@example.com',
    phone: '+1 555-0000',
    location: 'SF, CA',
    experience: [{ title: 'Eng', company: 'Co', duration: '2020–Now', bullets: ['Did stuff'] }],
    education: [],
    skills: ['TS'],
    certifications: [],
    courses: [],
    languages: ['English'],
    templateId: 'modern',
  })),
}));

// Mock templates
jest.mock('../../templates', () => ({
  getTemplate: jest.fn((id: string) => {
    if (id === 'modern') return { id: 'modern', name: 'Modern', tier: 'free' };
    return undefined;
  }),
  TEMPLATES: [
    { id: 'modern', name: 'Modern', tier: 'free' },
  ],
}));

jest.mock('../../templates/render', () => ({
  renderTemplateToHtml: jest.fn(() => '<div class="modern-template">rendered</div>'),
}));

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: any, opts?: any) => ({ body, status: opts?.status ?? 200 })),
  },
}));

// Mock getServerUser — return a fake user by default (auth succeeds)
jest.mock('../../lib/getServerUser', () => ({
  getServerUser: jest.fn(async () => ({ id: 'user-123' })),
}));

// Mock supabaseAdmin — getUserTier returns 'free' by default
jest.mock('../../lib/supabase', () => ({
  supabaseAdmin: {
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(async () => ({ data: null, error: null })),
        })),
      })),
      insert: jest.fn(async () => ({ error: null })),
      upsert: jest.fn(async () => ({ error: null })),
    })),
  },
}));

import { POST } from '../../app/api/generate-resume/route';
import { NextRequest } from 'next/server';
import { generateResumeHtml, generateResumeContent } from '../../services/geminiService';
import { getTemplate } from '../../templates';
import { renderTemplateToHtml } from '../../templates/render';

const FULL_PROFILE = {
  fullName: 'Test User',
  email: 'test@example.com',
  phone: '+1 555-0000',
  location: 'SF, CA',
  skills: ['TS'],
  experience: [{ title: 'Eng', company: 'Co', duration: '2020–Now', bullets: ['Did stuff'] }],
  education: [],
  certifications: [],
  courses: [],
  languages: ['English'],
};

describe('generate-resume route — template-aware', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('uses new pipeline when templateId is provided', async () => {
    const req = {
      json: async () => ({
        data: FULL_PROFILE,
        templateId: 'modern',
      }),
    } as unknown as NextRequest;

    const res = (await POST(req)) as unknown as { body: any; status: number };

    expect(generateResumeContent).toHaveBeenCalled();
    expect(renderTemplateToHtml).toHaveBeenCalledWith('modern', expect.objectContaining({ templateId: 'modern' }));
    expect(res.status).toBe(200);
    expect(res.body.html).toContain('modern-template');
    expect(res.body.resumeContent).toBeDefined();
    expect(res.body.resumeContent.professionalSummary).toBe('Smart engineer.');
  });

  it('falls back to legacy pipeline when no templateId', async () => {
    const req = {
      json: async () => ({
        data: FULL_PROFILE,
      }),
    } as unknown as NextRequest;

    const res = (await POST(req)) as unknown as { body: any; status: number };

    expect(generateResumeHtml).toHaveBeenCalled();
    expect(generateResumeContent).not.toHaveBeenCalled();
    expect(res.status).toBe(200);
    expect(res.body.html).toContain('legacy html');
    expect(res.body.resumeContent).toBeUndefined();
  });

  it('returns 400 for invalid templateId', async () => {
    const req = {
      json: async () => ({
        data: FULL_PROFILE,
        templateId: 'nonexistent',
      }),
    } as unknown as NextRequest;

    const res = (await POST(req)) as unknown as { body: any; status: number };
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('nonexistent');
  });
});
