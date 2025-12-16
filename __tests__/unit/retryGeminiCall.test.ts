import { retryGeminiCall } from '../../services/geminiService';

describe('retryGeminiCall fallback model usage', () => {
  const originalEnv = { ...process.env };
  afterEach(() => { process.env = { ...originalEnv }; jest.restoreAllMocks(); });

  test('uses fallback model on final attempt when set', async () => {
    process.env.GEMINI_MODEL_FALLBACK = 'fallback-model';
    const calls: Array<any> = [];
    let attempt = 0;
    const fn = jest.fn(async (modelOverride?: string) => {
      attempt += 1;
      calls.push(modelOverride);
      if (attempt < 3) {
        const err: any = new Error('Service overloaded');
        err.status = 503;
        throw err;
      }
      return { text: 'success' } as any;
    });

    const res = await retryGeminiCall(fn, { maxAttempts: 3, model: 'primary-model' });
    expect(res.text).toBe('success');
    expect(calls.length).toBe(3);
    // final call should use fallback
    expect(calls[2]).toBe('fallback-model');
  });

  test('does not use fallback when not set', async () => {
    delete process.env.GEMINI_MODEL_FALLBACK;
    const calls: Array<any> = [];
    let attempt = 0;
    const fn = jest.fn(async (modelOverride?: string) => {
      attempt += 1;
      calls.push(modelOverride);
      if (attempt < 2) {
        const err: any = new Error('Service overloaded');
        err.status = 503;
        throw err;
      }
      return { text: 'ok' } as any;
    });

    const res = await retryGeminiCall(fn, { maxAttempts: 2, model: 'primary-model' });
    expect(res.text).toBe('ok');
    expect(calls.length).toBe(2);
    expect(calls[1]).toBe('primary-model');
  });
});