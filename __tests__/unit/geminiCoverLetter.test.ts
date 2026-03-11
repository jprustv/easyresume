import { FULL_PROFILE } from '../helpers/fixtures';

const mockGenerateContent = jest.fn();

jest.mock('@google/genai', () => ({
  GoogleGenAI: jest.fn().mockImplementation(() => ({
    models: { generateContent: mockGenerateContent },
  })),
}));

import { generateCoverLetterContent } from '../../services/geminiService';

const validGeminiResponse = {
  greeting: 'Dear Hiring Manager,',
  opening: 'I am excited to apply for the Senior Software Engineer position.',
  bodyParagraphs: [
    'With extensive experience in TypeScript, React, and Node.js...',
    'At Acme Corp, I led a team of 5 developers...',
  ],
  closing: 'I look forward to discussing how I can contribute to your team.',
  signOff: 'Sincerely,',
};

describe('generateCoverLetterContent', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns valid CoverLetterContent from JSON response', async () => {
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify(validGeminiResponse),
    });

    const result = await generateCoverLetterContent(FULL_PROFILE);

    expect(result.greeting).toBe('Dear Hiring Manager,');
    expect(result.opening).toContain('Senior Software Engineer');
    expect(result.bodyParagraphs).toHaveLength(2);
    expect(result.closing).toBeTruthy();
    expect(result.signOff).toBe('Sincerely,');
    // Identity fields injected from profileData
    expect(result.fullName).toBe(FULL_PROFILE.fullName);
    expect(result.email).toBe(FULL_PROFILE.email);
    expect(result.phone).toBe(FULL_PROFILE.phone);
    expect(result.detectedLanguage).toBe('en');
  });

  it('handles code-fenced JSON response', async () => {
    mockGenerateContent.mockResolvedValueOnce({
      text: '```json\n' + JSON.stringify(validGeminiResponse) + '\n```',
    });

    const result = await generateCoverLetterContent(FULL_PROFILE);
    expect(result.greeting).toBe('Dear Hiring Manager,');
    expect(result.bodyParagraphs).toHaveLength(2);
  });

  it('uses hiring manager name in greeting when provided', async () => {
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({ ...validGeminiResponse, greeting: 'Dear Jane Smith,' }),
    });

    const result = await generateCoverLetterContent(FULL_PROFILE, {
      hiringManagerName: 'Jane Smith',
    });
    expect(result.greeting).toBe('Dear Jane Smith,');
  });

  it('includes job description in prompt when provided', async () => {
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify(validGeminiResponse),
    });

    await generateCoverLetterContent(FULL_PROFILE, {
      jobDescription: 'We are looking for a senior engineer...',
    });

    const callArgs = mockGenerateContent.mock.calls[0][0];
    expect(callArgs.contents).toContain('We are looking for a senior engineer...');
    expect(callArgs.config.systemInstruction).toContain('JOB TAILORING MODE');
  });

  it('includes company name in prompt when provided', async () => {
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify(validGeminiResponse),
    });

    await generateCoverLetterContent(FULL_PROFILE, {
      companyName: 'Google',
    });

    const callArgs = mockGenerateContent.mock.calls[0][0];
    expect(callArgs.contents).toContain('Target company: Google');
  });

  it('uses detected language for system instruction', async () => {
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({ ...validGeminiResponse, signOff: 'Atenciosamente,' }),
    });

    const result = await generateCoverLetterContent(FULL_PROFILE, {
      detectedLanguage: 'pt',
    });

    const callArgs = mockGenerateContent.mock.calls[0][0];
    expect(callArgs.config.systemInstruction).toContain('Portuguese');
    expect(result.detectedLanguage).toBe('pt');
  });

  it('throws on invalid JSON response', async () => {
    mockGenerateContent.mockResolvedValueOnce({
      text: 'This is not JSON at all',
    });

    await expect(generateCoverLetterContent(FULL_PROFILE)).rejects.toThrow(
      'Gemini returned invalid JSON for cover letter content.',
    );
  });

  it('throws when required fields are missing', async () => {
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({ greeting: 'Hi', signOff: 'Bye' }),
    });

    await expect(generateCoverLetterContent(FULL_PROFILE)).rejects.toThrow(
      'Gemini JSON response missing required cover letter fields',
    );
  });

  it('provides default signOff when not in response', async () => {
    const { signOff, ...responseWithoutSignOff } = validGeminiResponse;
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify(responseWithoutSignOff),
    });

    const result = await generateCoverLetterContent(FULL_PROFILE);
    expect(result.signOff).toBe('Sincerely,');
  });
});
