import { ProfileData } from '../../types';

// Shared mock for generateContent, reconfigurable per test.
const mockGenerateContent = jest.fn();

jest.mock('@google/genai', () => ({
  GoogleGenAI: jest.fn().mockImplementation(() => ({
    models: { generateContent: mockGenerateContent },
  })),
}));

// Must import AFTER mocking
import { scoreResumeWithAI, AiAtsResult } from '../../services/geminiService';

const mockProfile: ProfileData = {
  avatarUrl: '',
  fullName: 'Jane Doe',
  email: 'jane@example.com',
  phone: '+1 555-1234',
  location: 'New York, NY',
  linkedinUrl: '',
  portfolioUrl: '',
  role: 'Software Engineer',
  skills: ['TypeScript', 'React'],
  experience: [
    { title: 'Engineer', company: 'Acme', duration: '2022–Present', bullets: ['Built services'] },
  ],
  education: [{ school: 'MIT', degree: 'BSc CS', year: '2020' }],
  certifications: [],
  courses: [],
  languages: ['English'],
  detectedLanguage: 'en',
};

const mockAtsResponse = JSON.stringify({
  score: 72,
  breakdown: { contactInfo: 90, experience: 65, education: 80, skills: 70, formatting: 85 },
  summary: 'Good resume but lacks metrics.',
  suggestions: ['Add quantifiable metrics', 'Include more industry keywords'],
  keywordMatches: ['JavaScript', 'React'],
  quickActions: [
    'Add quantifiable metrics to achievements',
    'Use stronger action verbs',
    'Expand the skills section',
  ],
});

const mockAtsResponseNoActions = JSON.stringify({
  score: 98,
  breakdown: { contactInfo: 100, experience: 95, education: 100, skills: 98, formatting: 95 },
  summary: 'Excellent resume.',
  suggestions: [],
  keywordMatches: ['JavaScript', 'React', 'Node.js'],
  quickActions: [],
});

describe('scoreResumeWithAI — quickActions', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    mockGenerateContent.mockReset();
  });

  it('parses quickActions from Gemini response', async () => {
    mockGenerateContent.mockResolvedValueOnce({ text: mockAtsResponse });
    const result = await scoreResumeWithAI('<html>test</html>', mockProfile, 'en');
    expect(result.quickActions).toEqual([
      'Add quantifiable metrics to achievements',
      'Use stronger action verbs',
      'Expand the skills section',
    ]);
  });

  it('returns empty quickActions when Gemini provides none', async () => {
    mockGenerateContent.mockResolvedValueOnce({ text: mockAtsResponseNoActions });
    const result = await scoreResumeWithAI('<html>test</html>', mockProfile, 'en');
    expect(result.quickActions).toEqual([]);
  });

  it('defaults to empty array when quickActions field is missing', async () => {
    const noField = JSON.stringify({
      score: 80,
      breakdown: { contactInfo: 90, experience: 80, education: 80, skills: 75, formatting: 85 },
      summary: 'ok',
      suggestions: [],
      keywordMatches: [],
      // no quickActions field
    });
    mockGenerateContent.mockResolvedValueOnce({ text: noField });
    const result = await scoreResumeWithAI('<html>test</html>', mockProfile, 'en');
    expect(result.quickActions).toEqual([]);
  });

  it('caps quickActions at 5 items', async () => {
    const tooMany = JSON.stringify({
      score: 60,
      breakdown: { contactInfo: 70, experience: 50, education: 60, skills: 55, formatting: 70 },
      summary: 'needs work',
      suggestions: [],
      keywordMatches: [],
      quickActions: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
    });
    mockGenerateContent.mockResolvedValueOnce({ text: tooMany });
    const result = await scoreResumeWithAI('<html>test</html>', mockProfile, 'en');
    expect(result.quickActions).toHaveLength(5);
  });
});
