import * as geminiSvc from '../../services/geminiService';
import { ProfileData } from '../../types';

jest.mock('@google/genai', () => ({
  GoogleGenAI: jest.fn().mockImplementation(() => ({ models: { generateContent: jest.fn() } }))
}));
const genai = require('@google/genai');

describe('generateExperienceBullets logging on no bullets', () => {
  const profile = { fullName: 'Test', targetJobTitle: 'Esteticista' } as unknown as ProfileData;

  afterEach(() => { jest.restoreAllMocks(); });

  it('logs a warning and returns [] when model output cannot be parsed', async () => {
    // Case A: empty string -> no bullets, warn
    const emptyResp = { text: '' };
    (genai.GoogleGenAI as jest.Mock).mockImplementationOnce(() => ({ models: { generateContent: jest.fn().mockResolvedValue(emptyResp) } }));
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const resEmpty = await geminiSvc.generateExperienceBullets(profile, { userLanguage: 'pt' });
    expect(Array.isArray(resEmpty)).toBe(true);
    expect(resEmpty.length).toBe(0);
    expect(warnSpy).toHaveBeenCalledWith('generateExperienceBullets: no bullets parsed from model output');

    // Case B: single paragraph -> treat as a single-line bullet, do not warn
    const paragraphResp = { text: 'This is a single paragraph with no bullet list and no JSON' };
    (genai.GoogleGenAI as jest.Mock).mockImplementationOnce(() => ({ models: { generateContent: jest.fn().mockResolvedValue(paragraphResp) } }));
    const resPara = await geminiSvc.generateExperienceBullets(profile, { userLanguage: 'pt' });
    expect(Array.isArray(resPara)).toBe(true);
    expect(resPara.length).toBe(1);
  });
});
