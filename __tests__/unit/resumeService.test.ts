import { parseResume } from '../../services/resumeService';

// Simple unit test that mocks fetch and verifies age is passed through
describe('resumeService.parseResume', () => {
  beforeEach(() => {
    (global as any).fetch = jest.fn();
    // Mock FileReader for Node test environment
    (global as any).FileReader = class {
      result: string | null = null;
      onloadend: (() => void) | null = null;
      readAsDataURL(_blob: any) {
        // Return a fake data URL; tests only need to ensure parseResume proceeds to fetch
        this.result = 'data:application/pdf;base64,SGVsbG8=';
        if (typeof this.onloadend === 'function') this.onloadend();
      }
    };
  });

  afterEach(() => {
    jest.resetAllMocks();
    // Clean up mocked FileReader
    try { delete (global as any).FileReader; } catch {}
  });

  it('returns parsed data including age from the API', async () => {
    const fakeResponse = { fullName: 'Test User', detectedLanguage: 'en', age: 42 };
    (global as any).fetch.mockResolvedValueOnce({ ok: true, json: async () => fakeResponse });

    const file = new File(["dummy content"], 'resume.pdf', { type: 'application/pdf' });
    const result = await parseResume(file as any);

    expect(result.age).toBe(42);
    expect(result.fullName).toBe('Test User');
    expect((global as any).fetch).toHaveBeenCalledWith('/api/parse-resume', expect.any(Object));
  });

  it('throws a helpful error when the server returns non-ok', async () => {
    (global as any).fetch.mockResolvedValueOnce({ ok: false });
    const file = new File(["dummy content"], 'resume.pdf', { type: 'application/pdf' });
    await expect(parseResume(file as any)).rejects.toThrow('Failed to parse resume');
  });
});
