import { ProfileData } from '@/types';

export async function fetchExampleBulletsClient(
  profile: ProfileData,
  language?: string,
  opts?: { creative?: boolean; timeoutMs?: number },
  outerSignal?: AbortSignal
): Promise<string[]> {
  // Increase default timeout to accommodate model retries and transient 503s.
  // A single Gemini retry + model response can exceed 8s during load spikes, so
  // use 20s to keep the client connection alive for the full retry window.
  const timeoutMs = opts?.timeoutMs ?? 20000;

  console.debug('fetchExampleBulletsClient called', { title: profile.targetJobTitle || profile.role || profile.fullName || 'anon', creative: opts?.creative, timeoutMs });
  console.debug('outerSignal aborted:', outerSignal?.aborted);
  // If the caller already aborted, bail quietly
  if (outerSignal && outerSignal.aborted) return [];

  // Deduplicate concurrent calls per title+creative flag to avoid wasting token usage
  const inFlightKey = (creative: boolean) => `${(profile.targetJobTitle || profile.role || profile.fullName || 'anon').toLowerCase()}::creative=${creative}`;
  const inFlight = (fetchExampleBulletsClient as any).__inFlight ||= new Map<string, Promise<string[]>>();
  const cachedSuccess = (fetchExampleBulletsClient as any).__cache ||= new Map<string, string[]>();
  const controllers = (fetchExampleBulletsClient as any).__controllers ||= new Map<string, AbortController>();

  // Helpful logs to understand why we might *not* call the API (cache, aborted signals, or re-use)
  if (outerSignal && outerSignal.aborted) {
    // eslint-disable-next-line no-console
    console.debug('fetchExampleBulletsClient: outer signal already aborted; skipping fetch');
    return [];
  }

    console.debug('fetchExampleBulletsClient: proceeding to fetch bullets');
  const callApiOnce = async (creative: boolean, signal?: AbortSignal) => {
    const key = inFlightKey(creative);
    if (inFlight.has(key)) return inFlight.get(key) as Promise<string[]>;
    // If we already have a successful cached value (non-creative), return it immediately
    if (!creative) {
      const maybe = cachedSuccess.get(key);
      if (maybe) return maybe;
    }

    const p = (async () => {
        // Visible log: mark when we actually start an API call for this key
        // eslint-disable-next-line no-console
        console.debug(`fetchExampleBulletsClient: starting network call for key=${key}`);
      try {
        // Use absolute URL to avoid subtle devtools/service-worker oddities
        const url = (typeof window !== 'undefined' && window.location) ? `${window.location.origin}/api/generate-field` : '/api/generate-field';
        console.debug(`Calling generate-field API for experience_bullets with creative=${creative} url=${url}`);
        // Create a local controller so we can abort this request externally if needed
        let localController: AbortController;
        if (signal) {
          // Proxy the provided signal into a local controller to allow later aborts
          localController = new AbortController();
          if ((signal as any).aborted) return [];
          signal.addEventListener('abort', () => localController.abort());
        } else {
          localController = new AbortController();
        }
        controllers.set(key, localController);
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ field: 'experience_bullets', profile, language, creative }),
          signal: localController.signal,
        });
        // record controller for potential external aborts (already set)
        // Some environments (tests) may not provide a status field; guard access
        try { console.debug(`API response status: ${res && (res as any).status}`); } catch (_) {}
        const json = await res.json().catch((e) => { console.warn('Failed to parse JSON from generate-field response', e); return null; });
        let bullets: string[] = [];
        if (json?.bullets && Array.isArray(json.bullets)) bullets = json.bullets.map((b: any) => String(b).trim()).filter(Boolean);
        else if (json?.text) bullets = String(json.text).split(/\r?\n/).map((s: string) => s.replace(/^[-•\s]+/, '').trim()).filter(Boolean).slice(0, 6);
        if (bullets && bullets.length > 0) {
          // cache successful non-empty results for the title (avoid refetching)
          cachedSuccess.set(key, bullets.slice(0, 6));
        }
        return bullets;
      } catch (err: any) {
        // AbortErrors are expected when requests are cancelled; log at debug level
        if (err && (err.name === 'AbortError' || /abort/i.test(String(err?.message || '')))) {
          // eslint-disable-next-line no-console
          console.debug('fetchExampleBulletsClient fetch aborted');
        } else {
          // eslint-disable-next-line no-console
          console.error('fetchExampleBulletsClient fetch error', err);
        }
        return [] as string[];
      } finally {
        inFlight.delete(key);
        controllers.delete(key);
      }
    })();
    inFlight.set(key, p);
    return p;
  };

  // If we would be returning early due to an already cached successful result, log that for visibility
  const maybeCachedKey = inFlightKey(false);
  if ((opts?.creative !== true) && cachedSuccess.has(maybeCachedKey)) {
    // eslint-disable-next-line no-console
    console.debug(`fetchExampleBulletsClient: returning cached success for key=${maybeCachedKey}`);
  }

  // If an in-flight promise exists for a key, log that we will reuse it
  const maybeInFlightKey = inFlightKey(opts?.creative ? true : false);
  if (inFlight.has(maybeInFlightKey)) {
    // eslint-disable-next-line no-console
    console.debug(`fetchExampleBulletsClient: re-using in-flight promise for key=${maybeInFlightKey}`);
  }
  console.debug('fetchExampleBulletsClient: proceeding to call API');
  // If caller explicitly asks for a single creative call, do only that one.
    if (opts?.creative) {
      // If a non-creative request is in-flight for this title, abort it to avoid duplicate work
      const nonCreativeKey = inFlightKey(false);
      if (controllers.has(nonCreativeKey)) {
        try {
          controllers.get(nonCreativeKey)?.abort();
          console.debug('Aborted in-flight non-creative request for title to prioritize creative call');
        } catch (e) { /* ignore */ }
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        console.debug('fetchExampleBulletsClient: proceeding to call API for single creative request');
        const primary = await callApiOnce(true, outerSignal ?? controller.signal);
        clearTimeout(timer);
        import('../lib/analytics').then((a) => a.default.trackEvent('ai_generate_examples_complete', { success: primary.length > 0, bullets: primary.length })).catch(() => {});
        return primary.slice(0, 6);
      } catch (err) {
        clearTimeout(timer);
        import('../lib/analytics').then((a) => a.default.trackEvent('ai_generate_examples_complete', { success: false, bullets: 0 })).catch(() => {});
        return [];
      }
  }

  // Default flow: primary (creative=false) then fallback creative=true.
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    console.debug('fetchExampleBulletsClient: proceeding to call API for primary non-creative request');
      const primary = await callApiOnce(false, outerSignal ?? controller.signal);
    clearTimeout(timeoutId);
    if (primary && primary.length > 0) {
        console.debug('fetchExampleBulletsClient: primary call returned bullets, skipping fallback');
      import('../lib/analytics').then((a) => a.default.trackEvent('ai_generate_examples_complete', { success: true, bullets: primary.length })).catch(() => {});
      return primary.slice(0, 6);
    }
  } catch (err) {
    clearTimeout(timeoutId);
  }

console.debug('fetchExampleBulletsClient: primary call returned no bullets, proceeding to fallback creative request');
  const fallbackController = new AbortController();
  const fallbackTimeout = setTimeout(() => fallbackController.abort(), timeoutMs);
  try {
    console.debug('fetchExampleBulletsClient: proceeding to call API for fallback creative request');
    import('../lib/analytics').then((a) => a.default.trackEvent('ai_generate_examples_fallback', {})).catch(() => {});
      const fb = await callApiOnce(true, outerSignal ?? fallbackController.signal);
    clearTimeout(fallbackTimeout);
    if (fb && fb.length > 0) {
      import('../lib/analytics').then((a) => a.default.trackEvent('ai_generate_examples_complete', { success: true, bullets: fb.length })).catch(() => {});
      return fb.slice(0, 6);
    }
  } catch (err) {
    clearTimeout(fallbackTimeout);
  }

  console.debug('fetchExampleBulletsClient: fallback call returned no bullets; returning empty array');
  import('../lib/analytics').then((a) => a.default.trackEvent('ai_generate_examples_complete', { success: false, bullets: 0 })).catch(() => {});
  return [];
}
