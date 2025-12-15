jest.mock('../../services/geminiService', () => ({
  retryGeminiCall: jest.fn(async (fn) => ({ text: JSON.stringify({ fullName: 'João Silva', detectedLanguage: 'pt', age: 29, role: 'Esteticista', about: 'Profissional dedicado', skills: ['Estética', 'Atendimento'], experience: [], education: [], certifications: [], courses: [], languages: ['Português'] }) }))
}));

jest.mock('next/server', () => ({
  NextResponse: {
    json: jest.fn((body: any, opts?: any) => ({ body, status: opts?.status ?? 200 }))
  }
}));

import { POST } from '../../app/api/parse-resume/route';
import { NextRequest } from 'next/server';
import { retryGeminiCall } from '../../services/geminiService';

describe('parse-resume API route', () => {
  it('returns parsed resume in detected language (Portuguese)', async () => {
    const fakeFile = { inlineData: { data: 'FAKE_PDF_BYTES', mimeType: 'application/pdf' } };
    const req = { json: async () => ({ prompt: 'Parse this resume', filePart: fakeFile }) } as unknown as NextRequest;
    const res = (await POST(req as NextRequest)) as unknown as { body: any, status: number };

    expect(retryGeminiCall).toHaveBeenCalled();
    expect(res.status).toBe(200);
    expect(res.body.fullName).toBe('João Silva');
    expect(res.body.detectedLanguage).toBe('pt');
    expect(res.body.role).toBe('Esteticista');
    expect(Array.isArray(res.body.courses)).toBe(true);
    expect(res.body.age).toBe(29);
  });

  it('handles unknown age as null', async () => {
    // mock the next call to return null age
    (retryGeminiCall as jest.Mock).mockImplementationOnce(async (fn) => ({ text: JSON.stringify({ fullName: 'Ana', detectedLanguage: 'pt', age: null, role: 'Designer', skills: [], experience: [], education: [], certifications: [], courses: [], languages: [] }) }));

    const fakeFile = { inlineData: { data: 'FAKE_PDF_BYTES', mimeType: 'application/pdf' } };
    const req = { json: async () => ({ prompt: 'Parse this resume', filePart: fakeFile }) } as unknown as NextRequest;
    const res = (await POST(req as NextRequest)) as unknown as { body: any, status: number };

    expect(res.status).toBe(200);
    expect(res.body.fullName).toBe('Ana');
    expect(res.body.age).toBeNull();
  });
});
