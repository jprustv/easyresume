/* eslint-env jest */
jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: any, opts?: any) => ({ body, status: opts?.status ?? 200 }))
  }
}));
jest.mock('../../lib/supabase', () => {
  const resumeResponse = { data: { id: 'res123' }, error: null };
  const insertResponse = { error: null };

  return {
    supabaseAdmin: {
      from: jest.fn((table: string) => {
        if (table === 'resumes') {
          return {
            select: jest.fn(() => ({
              eq: jest.fn(() => ({ single: jest.fn(async () => resumeResponse) }))
            }))
          };
        }
        if (table === 'reviews') {
          return {
            insert: jest.fn(async () => insertResponse)
          };
        }
        return {}
      })
    }
  };
});

import { POST } from '../../app/api/submit-review/route';
import { NextRequest } from 'next/server';

describe('submit-review API', () => {
  it('returns 400 when resumeId is missing', async () => {
    const req = { json: async () => ({ rating: 5 }) } as unknown as NextRequest;
    const res = (await POST(req)) as any;
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Missing resumeId');
  });

  it('returns 404 when resume not found', async () => {
    // Override mock to return no resume (only for this test)
    const supabase = require('../../lib/supabase').supabaseAdmin;
    const originalFrom = supabase.from;
    supabase.from = jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(async () => ({ data: null, error: { message: 'Not found' } }))
        }))
      }))
    }));

    const req = { json: async () => ({ resumeId: 'notfound', rating: 5 }) } as unknown as NextRequest;
    const res = (await POST(req)) as any;
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Resume not found');

    // Restore original so other tests are unaffected
    supabase.from = originalFrom;
  });

  it('inserts review and returns success', async () => {
    const req = { json: async () => ({ resumeId: 'res123', rating: 5, comment: 'Nice!' }) } as unknown as NextRequest;
    const res = (await POST(req)) as any;
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
