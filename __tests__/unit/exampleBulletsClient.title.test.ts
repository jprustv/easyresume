import { fetchExampleBulletsClient as _fetchExampleBulletsClient } from '../../lib/exampleBulletsClient';

describe('fetchExampleBulletsClient with non-English title', () => {
  beforeEach(() => {
    // Clear module-level caches that the helper may keep between tests
    const fn: any = _fetchExampleBulletsClient as any;
    if (fn.__cache) fn.__cache.clear();
    if (fn.__inFlight) fn.__inFlight.clear();
    if (fn.__controllers) fn.__controllers.clear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('calls the generate-field API for title "Esteticista"', async () => {
    const mockFetch = jest.spyOn(global, 'fetch' as any).mockImplementation(async (url: any, opts: any) => {
      // Basic assertion that caller posted JSON with the expected shape
      const body = JSON.parse(opts.body || '{}');
      expect(body.field).toBe('experience_bullets');
      expect(body.profile?.targetJobTitle).toBe('Esteticista');
      return {
        status: 200,
        json: async () => ({ bullets: ['Fez massagens faciais', 'Aplicou tratamentos estéticos'] }),
      } as any;
    });

    const profile = { targetJobTitle: 'Esteticista' } as any;
    const bullets = await _fetchExampleBulletsClient(profile, 'pt');
    expect(Array.isArray(bullets)).toBe(true);
    expect(bullets.length).toBeGreaterThan(0);
    expect(mockFetch).toHaveBeenCalled();
  });
});
