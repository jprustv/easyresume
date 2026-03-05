import { ProfileData } from '../../types';

// We need a shared mock for generateContent that we can reconfigure per test.
const mockGenerateContent = jest.fn();

// Mock the GoogleGenAI SDK — the module-level `ai` instance will use our shared mock.
jest.mock('@google/genai', () => ({
  GoogleGenAI: jest.fn().mockImplementation(() => ({
    models: { generateContent: mockGenerateContent },
  })),
}));

// Must import AFTER mocking
import * as geminiSvc from '../../services/geminiService';

const mockProfile: ProfileData = {
  avatarUrl: 'data:image/png;base64,abc123',
  fullName: 'Jane Doe',
  email: 'jane@example.com',
  phone: '+1 555-1234',
  location: 'New York, NY',
  linkedinUrl: 'https://linkedin.com/in/janedoe',
  portfolioUrl: '',
  role: 'Software Engineer',
  skills: ['TypeScript', 'React'],
  experience: [
    { title: 'Staff Engineer', company: 'Acme Inc', duration: '2020–Present', bullets: ['Built platform'] },
  ],
  education: [{ school: 'MIT', degree: 'B.S. Computer Science', year: '2016' }],
  certifications: [{ name: 'AWS SA', issuer: 'Amazon', year: '2021', badgeUrl: 'data:image/png;base64,badge1' }],
  courses: [],
  languages: ['English'],
  detectedLanguage: 'en',
};

/** Helper to set up the Gemini mock response for next call(s) */
function mockGeminiResponse(text: string) {
  mockGenerateContent.mockResolvedValueOnce({ text });
}

describe('generateResumeContent', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    mockGenerateContent.mockReset();
  });

  it('returns typed ResumeContent when Gemini outputs valid JSON', async () => {
    const aiJson = JSON.stringify({
      professionalSummary: 'Experienced engineer.',
      headline: 'Staff Engineer · Platform · TypeScript',
      aboutHighlights: ['Built platform serving 10M users'],
      sectionOrder: ['professionalSummary', 'experience', 'education', 'skills'],
      experience: [
        { title: 'Staff Engineer', company: 'Acme Inc', duration: '2020–Present', bullets: ['Led platform migration'] },
      ],
      education: [{ school: 'MIT', degree: 'B.S. Computer Science', year: '2016' }],
      skills: ['TypeScript', 'React', 'Node.js'],
      skillGroups: [{ category: 'Frontend', skills: ['React', 'TypeScript'] }],
      certifications: [{ name: 'AWS SA', issuer: 'Amazon', year: '2021' }],
      courses: [],
      languages: ['English'],
    });

    mockGeminiResponse(aiJson);

    const result = await geminiSvc.generateResumeContent(mockProfile);

    expect(result.professionalSummary).toBe('Experienced engineer.');
    expect(result.headline).toContain('Staff Engineer');
    expect(result.experience).toHaveLength(1);
    expect(result.education).toHaveLength(1);
    expect(result.skills).toContain('TypeScript');
    expect(result.templateId).toBe('modern'); // default
    expect(result.detectedLanguage).toBe('en');
  });

  it('passes through identity fields from ProfileData, not AI response', async () => {
    const aiJson = JSON.stringify({
      professionalSummary: 'Summary.',
      headline: 'Headline',
      fullName: 'AI Invented Name',
      email: 'ai@fake.com',
      experience: [{ title: 'X', company: 'Y', duration: 'Z', bullets: ['A'] }],
      education: [],
      skills: [],
      certifications: [],
      courses: [],
      languages: [],
    });

    mockGeminiResponse(aiJson);

    const result = await geminiSvc.generateResumeContent(mockProfile);

    // Should use ProfileData identity, not the AI-returned values
    expect(result.fullName).toBe('Jane Doe');
    expect(result.email).toBe('jane@example.com');
    expect(result.phone).toBe('+1 555-1234');
    expect(result.location).toBe('New York, NY');
  });

  it('restores badge URLs from original ProfileData', async () => {
    const aiJson = JSON.stringify({
      professionalSummary: 'Summary.',
      headline: 'Headline',
      experience: [],
      education: [],
      skills: [],
      certifications: [{ name: 'AWS SA', issuer: 'Amazon', year: '2021' }],
      courses: [],
      languages: [],
    });

    mockGeminiResponse(aiJson);

    const result = await geminiSvc.generateResumeContent(mockProfile);

    expect(result.certifications[0].badgeUrl).toBe('data:image/png;base64,badge1');
  });

  it('throws when Gemini returns invalid JSON', async () => {
    mockGeminiResponse('This is not JSON at all');

    await expect(geminiSvc.generateResumeContent(mockProfile)).rejects.toThrow(
      /failed to generate resume content/i
    );
  });

  it('throws when required fields are missing from JSON', async () => {
    const incomplete = JSON.stringify({ skills: ['TS'] }); // missing professionalSummary, headline, experience
    mockGeminiResponse(incomplete);

    await expect(geminiSvc.generateResumeContent(mockProfile)).rejects.toThrow(
      /failed to generate resume content/i
    );
  });
});
