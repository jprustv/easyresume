import { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { ProfileData } from '../types';
import { suggestExampleBulletsForTitle } from '../lib/roleSkillMap';

interface UseProfileSuggestionsOptions {
  data: ProfileData;
  suggestionDebounceMs?: number;
}

export function useProfileSuggestions({ data, suggestionDebounceMs }: UseProfileSuggestionsOptions) {
  const { language, t } = useLanguage();

  // Per-experience suggestion lists (null = loading, undefined = not requested)
  const [suggestionsByIndex, setSuggestionsByIndex] = useState<Record<number, string[] | null | undefined>>({});
  const suggestionControllersRef = useRef<Record<string, AbortController | null>>({});
  const [suggestionsErrorByIndex, setSuggestionsErrorByIndex] = useState<Record<number, boolean>>({});

  // Skill suggestions
  const [skillSuggestions, setSkillSuggestions] = useState<string[]>([]);
  const [skillSuggestionsLoading, setSkillSuggestionsLoading] = useState(false);
  const [removedSkillSuggestions, setRemovedSkillSuggestions] = useState<string[]>([]);

  // AI wand usage tracking (in-memory per session)
  const [aiWandUses, setAiWandUses] = useState(0);
  const AI_WAND_LIMIT = 15;
  const isAiWandBlocked = aiWandUses >= AI_WAND_LIMIT;
  const blockedTooltip = t('profileEditor.blockedTooltip');
  const [generatingExperience, setGeneratingExperience] = useState<number | null>(null);

  // ----------------------------------------------------------------
  // Effect: allocate suggestions per experience (debounced)
  // ----------------------------------------------------------------
  useEffect(() => {
    const SUGGESTION_DEBOUNCE_MS = suggestionDebounceMs ?? 500;
    const title = (data.targetJobTitle || data.role || '').toLowerCase().trim();
    if (!title) return;

    let controller: AbortController | null = null;
    let timeout: ReturnType<typeof setTimeout> | null = null;

    const allocate = async () => {
      // Mark all as loading
      setSuggestionsByIndex(() => {
        const next: Record<number, null> = {};
        for (let i = 0; i < data.experience.length; i += 1) next[i] = null;
        return next;
      });

      try {
        const curated = suggestExampleBulletsForTitle(data.targetJobTitle || data.role) as string[] | undefined;
        let source: string[] | undefined;

        if (Array.isArray(curated) && curated.length > 0) {
          source = curated.slice();
        } else {
          controller = new AbortController();
          suggestionControllersRef.current['global'] = controller;
          const mod = await import('../lib/exampleBulletsClient');
          const fetchExampleBulletsClient =
            (mod as any).fetchExampleBulletsClient ||
            (typeof (mod as any).default === 'function' ? (mod as any).default : (mod as any).default?.fetchExampleBulletsClient);
          if (typeof fetchExampleBulletsClient === 'function') {
            source = await fetchExampleBulletsClient(data, language, { creative: false }, controller.signal);
          } else {
            source = [];
          }
        }

        // Remove items already present in experience bullets
        const presentBullets = new Set<string>();
        data.experience.forEach((e) => { (e.bullets || []).forEach(b => presentBullets.add(b)); });
        const available = (source || []).filter(s => !presentBullets.has(s));

        // Sequentially allocate up to 2 per experience
        const allocations: Record<number, string[]> = {};
        let pos = 0;
        for (let i = 0; i < data.experience.length; i += 1) {
          if ((data.experience[i]?.bullets || []).length > 0) {
            allocations[i] = [];
            continue;
          }
          allocations[i] = [];
          while (allocations[i].length < 2 && pos < available.length) {
            allocations[i].push(available[pos]);
            pos += 1;
          }
        }

        setSuggestionsByIndex(prev => ({ ...prev, ...allocations }));
        setSuggestionsErrorByIndex(prev => {
          const next = { ...prev };
          for (let i = 0; i < data.experience.length; i += 1) next[i] = false;
          return next;
        });
      } catch (err) {
        console.error('Error allocating suggestions:', err);
        const nextEmpty: Record<number, string[]> = {};
        const errorFlags: Record<number, boolean> = {};
        for (let i = 0; i < data.experience.length; i += 1) {
          nextEmpty[i] = [];
          errorFlags[i] = true;
        }
        setSuggestionsByIndex(prev => ({ ...prev, ...nextEmpty }));
        setSuggestionsErrorByIndex(prev => ({ ...prev, ...errorFlags }));
      }
    };

    timeout = setTimeout(() => { allocate(); }, SUGGESTION_DEBOUNCE_MS);
    return () => { if (timeout) clearTimeout(timeout); if (controller) controller.abort(); };
  }, [data.experience, data.targetJobTitle, data.role, language]);

  // ----------------------------------------------------------------
  // Effect: hydrate cache from localStorage on mount
  // ----------------------------------------------------------------
  useEffect(() => {
    try {
      const raw = localStorage.getItem('exampleBulletsCache');
      if (raw) {
        // Cache hydrated for backward compat — currently not consumed in rendering
        JSON.parse(raw);
      }
    } catch (_e) { /* ignore */ }
  }, []);

  // ----------------------------------------------------------------
  // Effect: sync suggestions with experience bullets (remove used)
  // ----------------------------------------------------------------
  useEffect(() => {
    const present = new Set<string>();
    data.experience.forEach((e) => { (e.bullets || []).forEach(b => present.add(b)); });
    if (present.size === 0) return;
    setSuggestionsByIndex(prev => {
      const next: typeof prev = { ...prev };
      Object.keys(next).forEach((k) => {
        const idx = Number(k);
        const arr = next[idx];
        if (Array.isArray(arr) && arr.length > 0) {
          const filtered = arr.filter(s => !present.has(s));
          if (filtered.length !== arr.length) next[idx] = filtered;
        }
      });
      return next;
    });
  }, [data.experience]);

  // ----------------------------------------------------------------
  // Effect: clean up removedSkillSuggestions when skills change
  // ----------------------------------------------------------------
  useEffect(() => {
    if (!removedSkillSuggestions || removedSkillSuggestions.length === 0) return;
    setRemovedSkillSuggestions(prev => prev.filter(s => !data.skills.includes(s)));
  }, [data.skills]);

  // ----------------------------------------------------------------
  // Effect: fetch skill suggestions (curated first, Gemini fallback)
  // ----------------------------------------------------------------
  useEffect(() => {
    const title = (data.targetJobTitle || data.role || '').trim();
    if (!title) { setSkillSuggestions([]); return; }

    setSkillSuggestionsLoading(true);
    let mounted = true;
    (async () => {
      try {
        const { suggestSkillsForTitleAsync } = await import('../lib/roleSkillMap');
        const result = await suggestSkillsForTitleAsync(title, language as 'en' | 'pt');
        if (mounted) setSkillSuggestions(result || []);
      } catch (err) {
        console.error('Error fetching skills from server', err);
        if (mounted) setSkillSuggestions([]);
      } finally {
        if (mounted) setSkillSuggestionsLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [data.targetJobTitle, data.role, language]);

  // ----------------------------------------------------------------
  // Handlers
  // ----------------------------------------------------------------

  const handleHelpMe = async (idx: number) => {
    if (isAiWandBlocked) return;
    setAiWandUses((v) => v + 1);
    try { const analytics = await import('../lib/analytics'); analytics.default.trackEvent('help_me_describe_role_start', { index: idx }); } catch (_e) { /* ignore */ }
    try {
      setSuggestionsErrorByIndex(prev => ({ ...prev, [idx]: false }));
      setGeneratingExperience(idx);
      const curated = suggestExampleBulletsForTitle(data.targetJobTitle || data.role);
      if (Array.isArray(curated) && curated.length > 0) {
        setSuggestionsByIndex(prev => ({ ...prev, [idx]: curated.slice(0, 6) }));
        try { const a = await import('../lib/analytics'); a.default.trackEvent('help_me_describe_role_complete', { index: idx, success: true, source: 'curated', bullets: curated.length }); } catch (_e) { /* ignore */ }
      } else {
        const { fetchExampleBulletsClient } = await import('../lib/exampleBulletsClient');
        const bullets = await fetchExampleBulletsClient(data, language, { creative: true });
        if (bullets && bullets.length > 0) {
          setSuggestionsByIndex(prev => ({ ...prev, [idx]: bullets.slice(0, 6) }));
          try { const a = await import('../lib/analytics'); a.default.trackEvent('help_me_describe_role_complete', { index: idx, success: true, source: 'ai', bullets: bullets.length }); } catch (_e) { /* ignore */ }
        } else {
          try { const a = await import('../lib/analytics'); a.default.trackEvent('help_me_describe_role_complete', { index: idx, success: false }); } catch (_e) { /* ignore */ }
        }
      }
    } catch (e) {
      console.error('AI experience bullets error', e);
      setSuggestionsErrorByIndex(prev => ({ ...prev, [idx]: true }));
    } finally {
      setGeneratingExperience(null);
    }
  };

  const handleTryAgain = async (idx: number) => {
    if (isAiWandBlocked) return;
    setAiWandUses((v) => v + 1);
    try { const analytics = await import('../lib/analytics'); analytics.default.trackEvent('help_me_describe_role_try_again', { index: idx }); } catch (_e) { /* ignore */ }
    try {
      setSuggestionsErrorByIndex(prev => ({ ...prev, [idx]: false }));
      setGeneratingExperience(idx);
      const { fetchExampleBulletsClient } = await import('../lib/exampleBulletsClient');
      const bullets = await fetchExampleBulletsClient(data, language, { creative: true });
      if (bullets && bullets.length > 0) {
        setSuggestionsByIndex(prev => ({ ...prev, [idx]: bullets.slice(0, 6) }));
        try { const a = await import('../lib/analytics'); a.default.trackEvent('help_me_describe_role_complete', { index: idx, success: true, source: 'ai', bullets: bullets.length }); } catch (_e) { /* ignore */ }
      }
    } catch (e) {
      console.error('Try again (Help me) error', e);
      setSuggestionsErrorByIndex(prev => ({ ...prev, [idx]: true }));
    } finally {
      setGeneratingExperience(null);
    }
  };

  const handleSuggestionUsed = (idx: number, text: string) => {
    setSuggestionsByIndex(prev => {
      const next: typeof prev = {};
      Object.keys(prev).forEach(k => {
        const i = Number(k);
        const arr = prev[i];
        if (!arr) { next[i] = arr; return; }
        next[i] = arr.filter(s => s !== text);
      });
      return next;
    });
  };

  const handleSkillSuggestionUsed = async (skill: string) => {
    setRemovedSkillSuggestions(prev => Array.from(new Set([...prev, skill])));
    try { const analytics = await import('../lib/analytics'); analytics.default.trackEvent('skill_suggestion_click', { skill }); } catch (_e) { /* ignore */ }
  };

  return {
    suggestionsByIndex,
    suggestionsErrorByIndex,
    generatingExperience,
    isAiWandBlocked,
    blockedTooltip,
    skillSuggestions,
    skillSuggestionsLoading,
    removedSkillSuggestions,
    handleHelpMe,
    handleTryAgain,
    handleSuggestionUsed,
    handleSkillSuggestionUsed,
  };
}
