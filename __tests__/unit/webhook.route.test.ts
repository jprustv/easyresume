/* eslint-env jest */

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: any, opts?: any) => ({ body, status: opts?.status ?? 200 }))
  }
}));

jest.mock('next/headers', () => ({
  headers: jest.fn(async () => ({ get: jest.fn(() => 'stripe-signature-placeholder') }))
}));

jest.mock('../../lib/supabase', () => ({
  supabaseAdmin: {
    from: jest.fn(() => ({
      upsert: jest.fn(async () => ({ error: null })),
      update: jest.fn(() => ({
        eq: jest.fn(async () => ({ error: null }))
      }))
    }))
  }
}));

const mockSend = jest.fn(async () => ({}));

jest.mock('resend', () => ({
  Resend: jest.fn(() => ({
    emails: { send: mockSend }
  }))
}));

jest.mock('../../lib/stripe', () => ({
  stripe: {
    webhooks: {
      constructEvent: jest.fn((body: any, sig: any, secret: any) => JSON.parse(body))
    }
  }
}));

import { POST } from '../../app/api/webhook/route';
import { NextRequest } from 'next/server';
import { Resend } from 'resend';
import { ResendTemplateId } from '../../lib/resendTemplates';

describe('webhook route', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sends English template when language is en', async () => {
    const event = JSON.stringify({
      type: 'checkout.session.completed',
      data: { object: { metadata: { userId: 'user1', resumeId: 'res1', language: 'en' }, customer_details: { email: 'test@en.com' } } }
    });

    const req = { text: async () => event } as unknown as NextRequest;
    const res = (await POST(req)) as any;

    expect(res.status).toBe(200);
    expect(mockSend).toHaveBeenCalled();

    // Ensure correct template id
    const callArgs = (mockSend as jest.Mock).mock.calls[0][0] as any;
    expect(callArgs.template.id).toBe(ResendTemplateId.DOWNLOAD_EN);
  });

  it('sends Portuguese template when language is pt', async () => {
    const event = JSON.stringify({
      type: 'checkout.session.completed',
      data: { object: { metadata: { userId: 'user1', resumeId: 'res1', language: 'pt' }, customer_details: { email: 'test@pt.com' } } }
    });

    const req = { text: async () => event } as unknown as NextRequest;
    const res = (await POST(req)) as any;

    expect(res.status).toBe(200);
    expect(mockSend).toHaveBeenCalled();

    const callArgs = (mockSend as jest.Mock).mock.calls[0][0] as any;
    expect(callArgs.template.id).toBe(ResendTemplateId.DOWNLOAD_PT);
  });
});
