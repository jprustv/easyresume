import { POST } from '../../app/api/generate-field/route';
import { generateProfileFieldText } from '../../services/geminiService';

jest.mock('../../services/geminiService', () => ({
  generateProfileFieldText: jest.fn(async () => 'Generated text'),
}));

describe('generate-field API route', () => {
  it('returns generated text for field', async () => {
    const mockProfile = { fullName: 'Test User' } as any;
    const req = new Request('http://localhost', { method: 'POST', body: JSON.stringify({ field: 'headline', profile: mockProfile }) });
    const res = await POST(req as any);
    const json = await res.json();
    expect(json).toHaveProperty('text');
    expect(json.text).toBe('Generated text');
  expect(generateProfileFieldText).toHaveBeenCalledWith(mockProfile, 'headline', { experienceIndex: undefined, userLanguage: undefined });
  });

  it('accepts a language and forwards it', async () => {
    const mockProfile = { fullName: 'Test User' } as any;
    const req = new Request('http://localhost', { method: 'POST', body: JSON.stringify({ field: 'about', profile: mockProfile, language: 'pt' }) });
    const res = await POST(req as any);
    const json = await res.json();
    expect(json).toHaveProperty('text');
    expect(generateProfileFieldText).toHaveBeenCalledWith(mockProfile, 'about', { experienceIndex: undefined, userLanguage: 'pt' });
  });
});
