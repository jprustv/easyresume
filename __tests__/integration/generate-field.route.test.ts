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

  it('returns empty bullets array when experience_bullets generation yields nothing', async () => {
    const mockProfile = { fullName: 'Test User' } as any;
    const mockModule = jest.requireMock('../../services/geminiService') as any;
    // Case A: both primary and creative fallback return empty -> final empty
    mockModule.generateExperienceBullets = jest.fn(async () => []);

    let req = new Request('http://localhost', { method: 'POST', body: JSON.stringify({ field: 'experience_bullets', profile: mockProfile }) });
    let res = await POST(req as any);
    let json = await res.json();
    expect(json).toHaveProperty('bullets');
    expect(Array.isArray(json.bullets)).toBe(true);
    expect(json.bullets.length).toBe(0);
    expect(mockModule.generateExperienceBullets).toHaveBeenCalledWith(mockProfile, { experienceIndex: undefined, userLanguage: undefined, creative: undefined });

    // Case B: primary returns empty but creative fallback returns bullets -> final has bullets
    mockModule.generateExperienceBullets = jest.fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce(['Fallback bullet 1', 'Fallback bullet 2']);

    req = new Request('http://localhost', { method: 'POST', body: JSON.stringify({ field: 'experience_bullets', profile: mockProfile }) });
    res = await POST(req as any);
    json = await res.json();
    expect(json.bullets.length).toBeGreaterThan(0);
    expect(mockModule.generateExperienceBullets).toHaveBeenCalledTimes(2);
  });
});
