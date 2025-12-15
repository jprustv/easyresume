import * as geminiSvc from '../../services/geminiService';
import { ProfileData } from '../../types';

// Mock the GoogleGenAI SDK so our tests don't perform network calls.
jest.mock('@google/genai', () => {
  return {
    GoogleGenAI: jest.fn().mockImplementation(() => ({
      models: { generateContent: jest.fn() }
    }))
  } as any;
});
const genai = require('@google/genai');

describe('generateExperienceBullets parsing', () => {
  const mockProfile = { fullName: 'Test' } as unknown as ProfileData;

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('parses code-fence JSON responses correctly', async () => {
    const response = { text: '```json\n{ "bullets": ["Led the migration to cloud", "Improved latency by 45%"] }\n```' };
    // Ensure the next GoogleGenAI instance returns our mocked response
    (genai.GoogleGenAI as jest.Mock).mockImplementationOnce(() => ({ models: { generateContent: jest.fn().mockResolvedValue(response) } }));

    const bullets = await geminiSvc.generateExperienceBullets(mockProfile);
    expect(bullets).toEqual(["Led the migration to cloud", "Improved latency by 45%"]);
  });

  it('falls back to newline-splitting when JSON not present', async () => {
    const response = { text: 'Here are some achievements:\n- Built a resilient service\n- Reduced costs by 20%\n' };
    (genai.GoogleGenAI as jest.Mock).mockImplementationOnce(() => ({ models: { generateContent: jest.fn().mockResolvedValue(response) } }));

    const bullets = await geminiSvc.generateExperienceBullets(mockProfile);
    expect(bullets).toEqual(expect.arrayContaining(["Built a resilient service", "Reduced costs by 20%"]));
    // Ensure no empty strings are returned
    expect(bullets.every((b: string) => typeof b === 'string' && b.trim().length > 0)).toBe(true);
  });

  it('returns empty array when model returns nothing useful', async () => {
    const response = { text: '' };
    (genai.GoogleGenAI as jest.Mock).mockImplementationOnce(() => ({ models: { generateContent: jest.fn().mockResolvedValue(response) } }));

    const bullets = await geminiSvc.generateExperienceBullets(mockProfile);
    expect(bullets).toEqual([]);
  });
});
