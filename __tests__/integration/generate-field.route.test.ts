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
    // Ensure we attempted generation (primary non-creative then creative fallback)
    expect(mockModule.generateExperienceBullets).toHaveBeenCalled();

    // Case B: primary returns empty but creative fallback returns bullets -> final has bullets
    mockModule.generateExperienceBullets = jest.fn(async () => ['Fallback bullet 1','Fallback bullet 2']);

    req = new Request('http://localhost', { method: 'POST', body: JSON.stringify({ field: 'experience_bullets', profile: mockProfile }) });
    res = await POST(req as any);
    json = await res.json();
    expect(json.bullets.length).toBeGreaterThan(0);
    expect(mockModule.generateExperienceBullets).toHaveBeenCalledTimes(1);


  });

  it('returns curated skills when available', async () => {
    const mockProfile = { targetJobTitle: 'Software Engineer' } as any;
    const mockRoleMap = jest.requireActual('../../lib/roleSkillMap') as any;
    // Ensure suggestSkillsForTitle would return a curated set for this title
    const spy = jest.spyOn(mockRoleMap, 'suggestSkillsForTitle').mockImplementation(() => ['JS','React']);

    const req = new Request('http://localhost', { method: 'POST', body: JSON.stringify({ field: 'skill_suggestions', profile: mockProfile, language: 'en' }) });
    const res = await POST(req as any);
    const json = await res.json();
    expect(json).toHaveProperty('skills');
    expect(Array.isArray(json.skills)).toBe(true);
    expect(json.skills).toEqual(expect.arrayContaining(['JS','React']));

    spy.mockRestore?.();
  });

  it('calls server-side gemini when no curated skills exist', async () => {
    const mockProfile = { targetJobTitle: 'Esteticista' } as any;
    const gem = jest.requireMock('../../services/geminiService') as any;
    gem.generateSkillsForTitle = jest.fn(async () => ['Estética','Beleza']);

    const req = new Request('http://localhost', { method: 'POST', body: JSON.stringify({ field: 'skill_suggestions', profile: mockProfile, language: 'pt' }) });
    const res = await POST(req as any);
    const json = await res.json();
    expect(json).toHaveProperty('skills');
    expect(json.skills).toEqual(expect.arrayContaining(['Estética','Beleza']));
    expect(gem.generateSkillsForTitle).toHaveBeenCalled();
  });
});
