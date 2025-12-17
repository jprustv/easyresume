import { fetchExampleBulletsClient } from '../../lib/exampleBulletsClient';

describe('fetchExampleBulletsClient', () => {
  beforeEach(() => {
    // @ts-ignore
    global.fetch = jest.fn();
    // Clear module-level caches to avoid cross-test interference
    const mod = require('../../lib/exampleBulletsClient') as any;
    if (mod && mod.fetchExampleBulletsClient) {
      (mod.fetchExampleBulletsClient as any).__inFlight = new Map();
      (mod.fetchExampleBulletsClient as any).__cache = new Map();
    }
  });
  afterEach(() => {
    jest.resetAllMocks();
  });

  it('returns bullets from primary call', async () => {
    // primary returns bullets
    (global.fetch as jest.Mock).mockResolvedValueOnce({ json: async () => ({ bullets: ['a', 'b'] }) });
    const res = await fetchExampleBulletsClient({ fullName: 'X' }, 'en');
    expect(res).toEqual(['a', 'b']);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('falls back to creative when primary empty', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce({ json: async () => ({ bullets: [] }) })
      .mockResolvedValueOnce({ json: async () => ({ bullets: ['c'] }) });
    const res = await fetchExampleBulletsClient({ fullName: 'X' }, 'en');
    expect(res).toEqual(['c']);
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  it('returns empty array on error', async () => {
    (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('network'));
    const res = await fetchExampleBulletsClient({ fullName: 'X' }, 'en');
    expect(res).toEqual([]);
  });

  it('creative option performs a single creative call', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce({ json: async () => ({ bullets: ['creative'] }) });
    const res = await fetchExampleBulletsClient({ fullName: 'X' }, 'en', { creative: true });
    expect(res).toEqual(['creative']);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('default timeout is increased to avoid premature client aborts', async () => {
    const logSpy = jest.spyOn(console, 'debug').mockImplementation(() => {});
    (global.fetch as jest.Mock).mockResolvedValueOnce({ json: async () => ({ bullets: ['x'] }) });
    const res = await fetchExampleBulletsClient({ fullName: 'X' }, 'en');
    expect(res).toEqual(['x']);
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('fetchExampleBulletsClient called'), expect.objectContaining({ timeoutMs: 20000 }));
    logSpy.mockRestore();
  });
});
