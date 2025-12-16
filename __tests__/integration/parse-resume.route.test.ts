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
    // Age must only be present if supported by evidence; in this mocked
    // baseline the gemini response did not provide ageEvidence so we expect
    // age to be normalized to null.
    expect(res.body.age).toBeNull();
    expect(res.body.ageEvidence).toBeNull();
    // about should be converted into aboutBullets
    expect(Array.isArray(res.body.aboutBullets)).toBe(true);
    expect(res.body.aboutBullets[0]).toBe('Profissional dedicado');
    expect(res.body.about).toBeUndefined();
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

  it('converts experience.description into bullets when present', async () => {
    (retryGeminiCall as jest.Mock).mockImplementationOnce(async (fn) => ({ text: JSON.stringify({ fullName: 'Marco', detectedLanguage: 'en', age: 35, role: 'Engineer', skills: [], experience: [{ title: 'Dev', company: 'Acme', duration: '2020-2021', description: 'Built feature X' }], education: [], certifications: [], courses: [], languages: [] }) }));

    const fakeFile = { inlineData: { data: 'FAKE_PDF_BYTES', mimeType: 'application/pdf' } };
    const req = { json: async () => ({ prompt: 'Parse this resume', filePart: fakeFile }) } as unknown as NextRequest;
    const res = (await POST(req as NextRequest)) as unknown as { body: any, status: number };

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.experience)).toBe(true);
    expect(res.body.experience[0].bullets).toBeDefined();
    expect(res.body.experience[0].bullets[0]).toBe('Built feature X');
    expect(res.body.experience[0].description).toBeUndefined();
  });

  it('nulls out age when provided without evidence (model guessed)', async () => {
    // model returns an age number but no ageEvidence; we should null it
    (retryGeminiCall as jest.Mock).mockImplementationOnce(async (fn) => ({ text: JSON.stringify({ fullName: 'Guessy', detectedLanguage: 'en', age: 32, skills: [], experience: [], education: [], certifications: [], courses: [], languages: [] }) }));

    const fakeFile = { inlineData: { data: 'FAKE_PDF_BYTES', mimeType: 'application/pdf' } };
    const req = { json: async () => ({ prompt: 'Parse this resume', filePart: fakeFile }) } as unknown as NextRequest;
    const res = (await POST(req as NextRequest)) as unknown as { body: any, status: number };

    expect(res.status).toBe(200);
    expect(res.body.age).toBeNull();
    expect(res.body.ageEvidence).toBeNull();
  });

  it('keeps age when model provides evidence', async () => {
    (retryGeminiCall as jest.Mock).mockImplementationOnce(async (fn) => ({ text: JSON.stringify({ fullName: 'Bob', detectedLanguage: 'en', age: 45, ageEvidence: 'Age: 45', skills: [], experience: [], education: [], certifications: [], courses: [], languages: [] }) }));

    const fakeFile = { inlineData: { data: 'FAKE_PDF_BYTES', mimeType: 'application/pdf' } };
    const req = { json: async () => ({ prompt: 'Parse this resume', filePart: fakeFile }) } as unknown as NextRequest;
    const res = (await POST(req as NextRequest)) as unknown as { body: any, status: number };

    expect(res.status).toBe(200);
    expect(res.body.age).toBe(45);
    expect(res.body.ageEvidence).toBe('Age: 45');
  });

  it('nulls out age when evidence is not present verbatim in the document', async () => {
    // Mock pdf-parse to return document text that does NOT include the evidence
    jest.doMock('pdf-parse', () => jest.fn(async (buf: Buffer) => ({ text: 'This resume contains no age information whatsoever.' })));

    // Re-import the route so the mocked pdf-parse is used inside it
    const mod = await import('../../app/api/parse-resume/route');
    const { POST: POST2 } = mod;

    (retryGeminiCall as jest.Mock).mockImplementationOnce(async (fn) => ({ text: JSON.stringify({ fullName: 'Fabricator', detectedLanguage: 'en', age: 42, ageEvidence: 'Maria Angélica Izidoro is a 42-year-old receptionist', skills: [], experience: [], education: [], certifications: [], courses: [], languages: [] }) }));

    const fakeFile = { inlineData: { data: Buffer.from('%PDF-1.4 fake payload').toString('base64'), mimeType: 'application/pdf' } };
    const req = { json: async () => ({ prompt: 'Parse this resume', filePart: fakeFile }) } as unknown as NextRequest;
    const res = (await POST2(req as NextRequest)) as unknown as { body: any, status: number };

    expect(res.status).toBe(200);
    // Since the evidence string is not found inside the extracted PDF text,
    // age should be nulled out and evidence removed.
    expect(res.body.age).toBeNull();
    expect(res.body.ageEvidence).toBeNull();

    // Clean up the mock so other tests aren't affected
    jest.dontMock('pdf-parse');
  });
});
