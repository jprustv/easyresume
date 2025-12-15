jest.mock('../../services/geminiService', () => ({
  generateResumeHtml: jest.fn(async () => '<div>INTEGRATION OK</div>'),
  // Also mock optional headline generation to avoid a TypeError when the
  // route tries to call it. This prevents a noisy console warning during
  // the integration test run.
  generateProfileFieldText: jest.fn(async () => 'Generated headline'),
}));

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: any, opts?: any) => ({ body, status: opts?.status ?? 200 }))
  }
}));

import { POST } from '../../app/api/generate-resume/route';
import { NextRequest } from 'next/server';
import { generateResumeHtml } from '../../services/geminiService';
import { NextResponse } from 'next/server';

describe('generate-resume API route', () => {
  it('calls generateResumeHtml and returns the result in JSON', async () => {
    const req = { json: async () => ({ data: { name: 'Test' } }) } as unknown as NextRequest;
    const res = (await POST(req as NextRequest)) as unknown as { body: any, status: number };

    // Because the route will generate a headline when missing, assert the
    // generated headline is included in the data passed to generateResumeHtml.
    expect(generateResumeHtml).toHaveBeenCalledWith({ name: 'Test', headline: 'Generated headline' }, undefined, 42);
    expect(res.status).toBe(200);
    expect(res.body.html).toBe('<div>INTEGRATION OK</div>');
  });
});
