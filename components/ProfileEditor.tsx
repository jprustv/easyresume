import React, { useRef, useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { ProfileData, Experience, Education, Certification, Course } from '../types';
import { Trash2, Plus, Upload, User, Award, Wand, Loader2 } from 'lucide-react';
import BulletInput from './profile-editor/BulletInput';
import { resizeImageToDataUrl } from '../lib/image';
import Stepper from './profile-editor/Stepper';
import { suggestSkillsForTitle, suggestExampleBulletsForTitle } from '../lib/roleSkillMap';

interface ProfileEditorProps {
  data: ProfileData;
  onChange: (data: ProfileData) => void;
  // Optional initial step to jump to when the editor mounts (e.g., after RoleModal submit)
  initialStep?: number | null;
  onInitialStepConsumed?: () => void;
  // Optional override to debounce duration (useful for tests)
  suggestionDebounceMs?: number;
}

const ProfileEditor: React.FC<ProfileEditorProps> = ({ data, onChange, initialStep, onInitialStepConsumed, suggestionDebounceMs }) => {
  const { language, t } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement>(null);
  // We will have a per-cert file input; we'll use a dynamic handler rather than a global loading state

  // Local UI state
  const [processingAvatar, setProcessingAvatar] = useState(false);
  const [processingBadgeIndex, setProcessingBadgeIndex] = useState<number | null>(null);
  const [exampleBulletsCache, setExampleBulletsCache] = useState<Record<string, string[] | null | undefined>>({});
  // Per-experience suggestion lists. Each experience has its own list of
  // suggestions (either curated or AI-provided). null indicates loading,
  // undefined means not requested/none.
  const [suggestionsByIndex, setSuggestionsByIndex] = useState<Record<number, string[] | null | undefined>>({});
  const suggestionControllersRef = React.useRef<Record<number, AbortController | null>>({});
  // Track per-experience suggestion load errors so we can show a Try Again only
  // when a previous attempt errored.
  const [suggestionsErrorByIndex, setSuggestionsErrorByIndex] = useState<Record<number, boolean>>({});
  // Track skills suggestions that were dismissed/used so we don't show them
  // again in the suggestions list for the session.
  const [removedSkillSuggestions, setRemovedSkillSuggestions] = useState<string[]>([]);
  // Skill suggestions: prefer curated map, but fetch from Gemini when none
  const [skillSuggestions, setSkillSuggestions] = useState<string[]>([]);
  const [skillSuggestionsLoading, setSkillSuggestionsLoading] = useState(false);

  // AI wand usage tracking (in-memory per session/page load). This is intentionally
  // not persisted, so refreshing the page resets the counter as desired.
  const [aiWandUses, setAiWandUses] = useState(0);
  const AI_WAND_LIMIT = 15;
  const isAiWandBlocked = aiWandUses >= AI_WAND_LIMIT;
  const blockedTooltip = t('profileEditor.blockedTooltip');
  const [generatingExperience, setGeneratingExperience] = useState<number | null>(null);


  const handleChange = (field: keyof ProfileData, value: any) => {
    // Avoid noisy no-op updates: if the new value is deeply equal-ish to the
    // current value for this field, don't call `onChange`. This reduces
    // needless re-renders and helps prevent potential re-entry loops.
    try {
      const prevField = (data as any)[field];
      const prevStr = JSON.stringify(prevField === undefined ? null : prevField);
      const nextStr = JSON.stringify(value === undefined ? null : value);
      if (prevStr === nextStr) return;
    } catch (e) {
      // ignore serialization errors and fall through to update
    }
    onChange({ ...data, [field]: value });
  };

  const handleArrayChange = (field: 'skills' | 'languages', index: number, value: string) => {
    const newArray = [...data[field]];
    newArray[index] = value;
    handleChange(field, newArray);
  };

  const addItem = (field: 'skills' | 'languages') => {
    handleChange(field, [...data[field], '']);
  };

  const removeItem = (field: 'skills' | 'languages', index: number) => {
    const newArray = [...data[field]];
    newArray.splice(index, 1);
    handleChange(field, newArray);
  };

  // Helper to update example bullets cache and persist to localStorage
  const setExampleCacheAndPersist = (updater: (prev: Record<string, string[] | null | undefined>) => Record<string, string[] | null | undefined>) => {
    setExampleBulletsCache((prev) => {
      const next = updater(prev);
      try {
        // Avoid no-op updates that only change object identity but not content.
        // This prevents re-renders and potential effect re-entry loops when
        // an updater produces a value identical to the existing cache.
        const prevStr = JSON.stringify(prev || {});
        const nextStr = JSON.stringify(next || {});
        if (prevStr === nextStr) return prev;

        // Do not persist in-progress markers (null) to avoid leaving a stale loading
        // state in localStorage that would cause an endless spinner on next load.
        const persistable: Record<string, string[]> = {};
        Object.entries(next).forEach(([k, v]) => {
          if (v && Array.isArray(v)) persistable[k] = v;
        });
        localStorage.setItem('exampleBulletsCache', JSON.stringify(persistable));
      } catch (e) {}
      return next;
    });
  };

  // --- Experience Helpers ---
  const handleExperienceChange = (index: number, field: keyof Experience, value: any) => {
    const newExp = [...data.experience];
    newExp[index] = { ...newExp[index], [field]: value };
    handleChange('experience', newExp);
  };
  const addExperience = () => {
    handleChange('experience', [...data.experience, { title: '', company: '', duration: '', bullets: [] }]);
  };
  const removeExperience = (index: number) => {
    const newExp = [...data.experience];
    newExp.splice(index, 1);
    handleChange('experience', newExp);
  };

  // --- Education Helpers ---
  const handleEducationChange = (index: number, field: keyof Education, value: string) => {
    const newEdu = [...data.education];
    newEdu[index] = { ...newEdu[index], [field]: value };
    handleChange('education', newEdu);
  };
  const addEducation = () => {
    handleChange('education', [...data.education, { school: '', degree: '', year: '' }]);
  };
  const removeEducation = (index: number) => {
    const next = [...data.education];
    next.splice(index, 1);
    handleChange('education', next);
  };
  // --- Certifications Helpers ---
  const handleCertificationChange = (index: number, field: keyof Certification, value: string) => {
    const next = [...data.certifications];
    next[index] = { ...next[index], [field]: value };
    handleChange('certifications', next);
  };
  const addCertification = () => {
    handleChange('certifications', [...data.certifications, { name: '', issuer: '', year: '' }]);
  };
  const removeCertification = (index: number) => {
    const next = [...data.certifications];
    next.splice(index, 1);
    handleChange('certifications', next);
  };
  // --- Courses Helpers ---
  const handleCourseChange = (index: number, field: keyof Course, value: string) => {
    const next = [...data.courses];
    next[index] = { ...next[index], [field]: value };
    handleChange('courses', next);
  };
  const addCourse = () => {
    handleChange('courses', [...data.courses, { name: '', institution: '', year: '' }]);
  };
  const removeCourse = (index: number) => {
    const next = [...data.courses];
    next.splice(index, 1);
    handleChange('courses', next);
  };

  const handleBadgeFileUpload = async (index: number, file?: File) => {
    if (!file) return;
    try {
      setProcessingBadgeIndex(index);
      const dataUrl = await resizeImageToDataUrl(file, 128, 'image/png', 0.9);
      handleCertificationChange(index, 'badgeUrl', dataUrl);
    } catch (err) {
      console.error('Badge upload error', err);
    } finally {
      setProcessingBadgeIndex(null);
    }
  };
 
  // Per-experience suggestion loading: call generate-field for each experience
  // individually. This avoids a shared global pool and ensures each experience
  // controls its own suggestions independently.
  useEffect(() => {
    // Debounce generation so we don't call the generate-field API on every
    // keystroke while the user is typing their target job title / role.
    const SUGGESTION_DEBOUNCE_MS = suggestionDebounceMs ?? 500;
    const title = (data.targetJobTitle || data.role || '').toLowerCase().trim();
    if (!title) return;

    let controller: AbortController | null = null;
    let timeout: ReturnType<typeof setTimeout> | null = null;
    const allocate = async () => {
      console.log('ProfileEditor: allocate invoked for title', title);
      // Mark all pending as loading to show spinners where applicable
      setSuggestionsByIndex(prev => {
        const next: typeof prev = {};
        for (let i = 0; i < data.experience.length; i += 1) next[i] = null;
        return next;
      });

      try {
        // Compute a single source of suggestions for the role: curated or AI
        const curated = suggestExampleBulletsForTitle(data.targetJobTitle || data.role);
        let source: string[] | undefined;
        if (Array.isArray(curated) && curated.length > 0) {
          source = curated.slice();
        } else {
          controller = new AbortController();
          suggestionControllersRef.current['global'] = controller;
          const mod = await import('../lib/exampleBulletsClient');
          const fetchExampleBulletsClient = (mod as any).fetchExampleBulletsClient || (typeof (mod as any).default === 'function' ? (mod as any).default : (mod as any).default?.fetchExampleBulletsClient);
          if (typeof fetchExampleBulletsClient === 'function') {
            source = await fetchExampleBulletsClient(data, language, { creative: false }, controller.signal);
          } else {
            source = [];
          }
        }

        // Remove any items that already appear in experience bullets
        const presentBullets = new Set<string>();
        data.experience.forEach((e) => { (e.bullets || []).forEach(b => presentBullets.add(b)); });
        const available = (source || []).filter(s => !presentBullets.has(s));

        // Sequentially allocate up to 2 suggestions per experience in order
        const allocations: Record<number, string[]> = {};
        let pos = 0;
        for (let i = 0; i < data.experience.length; i += 1) {
          const expHasBullets = (data.experience[i]?.bullets || []).length > 0;
          if (expHasBullets) {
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
        // Clear any previous error flags for the indices we just populated
        setSuggestionsErrorByIndex(prev => {
          const next = { ...prev };
          for (let i = 0; i < data.experience.length; i += 1) next[i] = false;
          return next;
        });
      } catch (err) {
        console.error('Error allocating suggestions:', err);
        // On error, set empty arrays to avoid showing loading indefinitely
        const nextEmpty: typeof suggestionsByIndex = {};
        const errorFlags: Record<number, boolean> = {};
        for (let i = 0; i < data.experience.length; i += 1) {
          nextEmpty[i] = [];
          errorFlags[i] = true;
        }
        setSuggestionsByIndex(prev => ({ ...prev, ...nextEmpty }));
        setSuggestionsErrorByIndex(prev => ({ ...prev, ...errorFlags }));
      }
    };

    // Schedule allocate after debounce delay; clear previous timeout on re-run
    console.log('ProfileEditor: scheduling allocate in', SUGGESTION_DEBOUNCE_MS, 'ms for title', title);
    timeout = setTimeout(() => { console.log('ProfileEditor: debounce timeout fired for title', title); allocate(); }, SUGGESTION_DEBOUNCE_MS);
    return () => { if (timeout) clearTimeout(timeout); if (controller) controller.abort(); };
  }, [data.experience, data.targetJobTitle, data.role, language]);

  // On mount, hydrate cache from localStorage if present
  useEffect(() => {
    try {
      const raw = localStorage.getItem('exampleBulletsCache');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          // Ensure we don't hydrate any null entries (they indicate in-progress markers)
          const sanitized: Record<string, string[] | null | undefined> = {};
          Object.entries(parsed).forEach(([k, v]) => {
            if (Array.isArray(v)) sanitized[k] = v;
          });
          setExampleBulletsCache(sanitized);
        }
      }
    } catch (e) {}
  }, []);

  const steps = (t('profileEditor.revamp.stepper') as unknown) as string[];
  const [activeStep, setActiveStep] = useState(0);
  // If parent requested an initial step, consume it once and notify parent
  useEffect(() => {
    if (initialStep !== undefined && initialStep !== null) {
      setActiveStep(initialStep);
      if (onInitialStepConsumed) onInitialStepConsumed();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialStep]);
  const handleSetActiveStep = (i: number) => {
    setActiveStep(i);
    (async () => { try { const analytics = await import('../lib/analytics'); analytics.default.trackEvent('profile_editor.step_changed', { step: i, name: steps?.[i] || '' }); } catch (e) {} })();
  };
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setProcessingAvatar(true);
      const dataUrl = await resizeImageToDataUrl(file, 256, 'image/webp', 0.8);
      handleChange('avatarUrl', dataUrl);
    } catch (err) {
      console.error('[ProfileEditor] handlePhotoUpload resize error:', err);
      // fallback: set raw data URL
      const reader = new FileReader();
      reader.onloadend = () => {
        handleChange('avatarUrl', reader.result as string);
      };
      reader.readAsDataURL(file);
    } finally {
      setProcessingAvatar(false);
    }
  };


  // Keep suggestions in sync: when experience bullets change, remove any
  // suggestions that now appear in any experience to avoid duplicates.
  useEffect(() => {
    // Gather all bullets present across experiences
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

  // When the user's skills change (e.g., they manually add a skill), ensure
  // any removedSkillSuggestions that match are cleaned up to avoid stale
  // suggestion filtering.
  useEffect(() => {
    if (!removedSkillSuggestions || removedSkillSuggestions.length === 0) return;
    setRemovedSkillSuggestions(prev => prev.filter(s => !data.skills.includes(s)));
  }, [data.skills]);

  // Fetch or compute skill suggestions (curated first; Gemini fallback when none)
  useEffect(() => {
    const title = (data.targetJobTitle || data.role || '').trim();
    if (!title) {
      setSkillSuggestions([]);
      return;
    }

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

  // Analytics
  // Import lazily (avoid SSR import) — we will import inline where needed

  return (
    <div className="space-y-8">
      <h2 className="text-xl font-bold text-gray-800 border-b pb-2">{t('profileEditor.title')}</h2>
      {/* Target job is asked at kickoff and intentionally not shown here to avoid repetition */}
      
      {/* Basic Info */}
      <div className={`${activeStep !== 0 ? 'hidden' : ''} grid grid-cols-1 gap-6`}>
        {/* Why microcopy for Basics */}
        <p className="text-sm text-gray-500">{t('profileEditor.revamp.why.basics')}</p>
        
        {/* Photo Upload Section */}
        <div className="flex items-center gap-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
           <div className="shrink-0">
               {data.avatarUrl ? (
               // eslint-disable-next-line @next/next/no-img-element
               <img src={data.avatarUrl} alt={t('profileEditorAlt.profileImageAlt')} className="w-20 h-20 rounded-full object-cover border-2 border-white shadow-sm" />
             ) : (
               <div className="w-20 h-20 rounded-full bg-gray-200 flex items-center justify-center text-gray-400">
                 <User size={32} />
               </div>
             )}
           </div>
           <div>
             <label className="block text-sm font-medium text-gray-700 mb-1">{t('profileEditor.profilePhoto')}</label>
             <button 
               onClick={() => fileInputRef.current?.click()}
               disabled={processingAvatar}
               className={`text-sm flex items-center gap-2 bg-white px-3 py-2 border rounded hover:bg-gray-50 text-gray-700 font-medium shadow-sm transition-colors ${processingAvatar ? 'opacity-60 cursor-not-allowed pointer-events-none' : ''}`}
             >
               <Upload size={14} />
               <span>{processingAvatar ? t('profileEditor.processing') : t('profileEditor.uploadPhoto')}</span>
             </button>
             <input 
               ref={fileInputRef} 
               type="file" 
               accept="image/*" 
               className="hidden" 
               onChange={handlePhotoUpload} 
             />
             <p className="text-xs text-gray-500 mt-1">{t('profileEditor.recommendedAvatarText')}</p>
           </div>
        </div>

        <div>
           <label className="block text-sm font-medium text-gray-700">{t('profileEditor.fullName')}</label>
           <input type="text" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
             value={data.fullName} onChange={(e) => handleChange('fullName', e.target.value)} />
        </div>

          <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">{t('profileEditor.email')}</label>
            <input type="email" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
              value={data.email} onChange={(e) => handleChange('email', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">{t('profileEditor.phone')}</label>
            <input type="tel" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
              value={data.phone} onChange={(e) => handleChange('phone', e.target.value)} />
          </div>
        </div>
        <div>
           <label className="block text-sm font-medium text-gray-700">{t('profileEditor.location')}</label>
           <input type="text" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
             value={data.location} onChange={(e) => handleChange('location', e.target.value)} placeholder={t('profileEditor.locationPlaceholder')} />
        </div>
          <div>
            <label htmlFor="profile-age" className="block text-sm font-medium text-gray-700">{t('profileEditor.age')}</label>
            <input
            id="profile-age"
             type="number"
             min={0}
             max={120}
             className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin"
             value={data.age !== undefined && data.age !== null ? String(data.age) : ''}
             onChange={(e) => {
               const v = String(e.target.value || '').trim();
               if (v === '') return handleChange('age', undefined);
               const n = Number(v);
               if (Number.isNaN(n)) return handleChange('age', undefined);
               // Normalize to integer and clamp to sensible bounds
               const ageInt = Math.max(0, Math.min(120, Math.floor(n)));
               handleChange('age', ageInt);
             }}
             placeholder={t('profileEditor.age')}
           />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">{t('profileEditor.linkedinUrl')}</label>
            <input type="url" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
              value={data.linkedinUrl || ''} onChange={(e) => handleChange('linkedinUrl', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">{t('profileEditor.portfolioUrl')}</label>
            <input type="url" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
              value={data.portfolioUrl || ''} onChange={(e) => handleChange('portfolioUrl', e.target.value)} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">{t('profileEditor.currentRole')}</label>
            <input type="text" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin" 
              value={data.role} onChange={(e) => handleChange('role', e.target.value)} />
          </div>
          {/* Headline is generated by the AI during resume generation; users do not edit it directly. */}
        </div>
        <div>
             <label className="block text-sm font-medium text-gray-700">{t('profileEditor.aboutMe')}</label>
          <div className="relative">
             {/* Dump banner */}
             <div className="mb-2 text-sm text-gray-600 italic">{t('profileEditor.revamp.dumpBanner')}</div>
             <BulletInput
               value={data.aboutBullets || []}
               onChange={(items) => {
                 // Keep explicit list of facts only.
                 handleChange('aboutBullets', items);
               }}
               placeholder={t('profileEditor.revamp.experienceBulletsPlaceholder')}
               pasteAsSingle={true}
             />
             {/* The Facts about me section intentionally does not include the AI wand —
                 users should enter their own factual bullets; the AI cannot invent facts. */}
           </div>
        </div>
      </div>

      {/* Experience */}
      <div className={`${activeStep !== 1 ? 'hidden' : ''} space-y-4`}>
        {/* Why microcopy + dump banner for Experience */}
        <p className="text-sm text-gray-500">{t('profileEditor.revamp.why.experience')}</p>
        <div className="text-sm text-gray-600 italic mb-1">{t('profileEditor.revamp.dumpBanner')}</div>
        <div className="flex justify-between items-center border-b pb-1">
          <h3 className="text-lg font-semibold text-gray-700">{t('profileEditor.experience')}</h3>
          <button onClick={addExperience} className="text-sm text-linkedin flex items-center gap-1 hover:underline"><Plus size={16}/> {t('profileEditor.add')}</button>
        </div>
        {/* Precompute per-experience allocations from cached bullets so we
            deterministically assign up to 2 unique suggestions per experience
            without reusing bullets across experiences. This also avoids
            slicing repeatedly during render which could lead to subtle
            inconsistencies when the cache updates. */}
        {data.experience.map((exp, idx) => {
          const titleKey = (data.targetJobTitle || data.role || '').toLowerCase().trim();
          const suggestionsVal = suggestionsByIndex[idx];
          const isLoadingSuggestions = (titleKey && suggestionsVal === null);
          const isNoSuggestions = Array.isArray(suggestionsVal) && suggestionsVal.length === 0;
          // Use the per-experience allocation if available; otherwise don't pass a whole
          // curated list to every experience (that caused duplication).
          // Provide at most 2 visible suggestions per experience UI-wise.
          const examplesForExp = (suggestionsByIndex[idx] && Array.isArray(suggestionsByIndex[idx])) ? (suggestionsByIndex[idx] as string[]).slice(0, 2) : undefined;

          return (
            <div key={idx} className="p-4 border rounded-lg bg-white relative shadow-sm hover:shadow-md transition-shadow">
              <button onClick={() => removeExperience(idx)} className="absolute top-2 right-2 text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
              <div className="grid grid-cols-2 gap-2 mb-2">
                <input placeholder={t('profileEditor.titlePlaceholder')} value={exp.title} onChange={(e) => handleExperienceChange(idx, 'title', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
                <input placeholder={t('profileEditor.companyPlaceholder')} value={exp.company} onChange={(e) => handleExperienceChange(idx, 'company', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
              </div>
              <input placeholder={t('profileEditor.durationPlaceholder')} value={exp.duration} onChange={(e) => handleExperienceChange(idx, 'duration', e.target.value)} className="border p-2 rounded w-full mb-2 focus:ring-1 focus:ring-linkedin outline-none" />

              <div className="relative">
                {isLoadingSuggestions ? (
                  <div className="mb-3">
                    <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
                      <Loader2 className="animate-spin" />
                      <span>Loading suggestions…</span>
                    </div>
                    <div className="space-y-2">
                      <div className="h-3 bg-gray-200 rounded w-3/4 animate-pulse" />
                      <div className="h-3 bg-gray-200 rounded w-2/3 animate-pulse" />
                      <div className="h-3 bg-gray-200 rounded w-1/2 animate-pulse" />
                    </div>
                    {/* If suggestions fail, we don't show a retry button to avoid a confusing loop. */}
                  </div>
                ) : (
                  <>
                    <BulletInput
                      value={exp.bullets || []}
                      onChange={(items) => handleExperienceChange(idx, 'bullets', items)}
                      placeholder={t('profileEditor.revamp.experienceBulletsPlaceholder')}
                      examples={examplesForExp}
                      onSuggestionClick={(text: string) => {
                        // When a suggestion is used for this experience, remove it
                        // from other experiences' suggestions to avoid duplicates.
                        setSuggestionsByIndex(prev => {
                          const next: typeof prev = {};
                          Object.keys(prev).forEach(k => {
                            const i = Number(k);
                            const arr = prev[i];
                            if (!arr) { next[i] = arr; return; }
                            if (i === idx) {
                              // remove the used suggestion from this list as it is now applied
                              next[i] = arr.filter(s => s !== text);
                            } else {
                              next[i] = arr.filter(s => s !== text);
                            }
                          });
                          return next;
                        });
                      }}
                    />

                    <div className="mt-2 flex gap-2 items-center">
                      {/* Hide the Help me button when this experience already has at least one bullet */}
                      {((exp.bullets || []).length === 0) && (
                        <button
                          title={isAiWandBlocked ? blockedTooltip : t('profileEditor.revamp.helpMeButton')}
                          onClick={async () => {
                            if (isAiWandBlocked) return;
                            setAiWandUses((v) => v + 1);
                            try { const analytics = await import('../lib/analytics'); analytics.default.trackEvent('help_me_describe_role_start', { index: idx }); } catch (err) {}
                            try {
                              // Clear any previous error flag for this index
                              setSuggestionsErrorByIndex(prev => ({ ...prev, [idx]: false }));
                              setGeneratingExperience(idx);
                              const titleKey = (data.targetJobTitle || data.role || '').toLowerCase().trim();
                              // Prefer curated suggestions from our local map
                              const curated = suggestExampleBulletsForTitle(data.targetJobTitle || data.role);
                              if (Array.isArray(curated) && curated.length > 0) {
                                setSuggestionsByIndex(prev => ({ ...prev, [idx]: curated.slice(0, 6) }));
                                try { const analytics2 = await import('../lib/analytics'); analytics2.default.trackEvent('help_me_describe_role_complete', { index: idx, success: true, source: 'curated', bullets: curated.length }); } catch (err) {}
                              } else {
                                const { fetchExampleBulletsClient } = await import('../lib/exampleBulletsClient');
                                const bullets = await fetchExampleBulletsClient(data, language, { creative: true });
                                if (bullets && bullets.length > 0) {
                                  setSuggestionsByIndex(prev => ({ ...prev, [idx]: bullets.slice(0, 6) }));
                                  try { const analytics2 = await import('../lib/analytics'); analytics2.default.trackEvent('help_me_describe_role_complete', { index: idx, success: true, source: 'ai', bullets: bullets.length }); } catch (err) {}
                                } else {
                                  try { const analytics2 = await import('../lib/analytics'); analytics2.default.trackEvent('help_me_describe_role_complete', { index: idx, success: false }); } catch (err) {}
                                }
                              }
                            } catch (e) {
                              console.error('AI experience bullets error', e);
                              // Mark the index as having experienced an error so Try Again appears
                              setSuggestionsErrorByIndex(prev => ({ ...prev, [idx]: true }));
                            }
                            finally { setGeneratingExperience(null); }
                          }}
                          disabled={generatingExperience === idx || isAiWandBlocked}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded ${(generatingExperience === idx || isAiWandBlocked) ? 'opacity-60 cursor-not-allowed pointer-events-none' : 'hover:bg-gray-100'}`}>
                          <Wand size={14} />
                          <span className="text-sm">{t('profileEditor.revamp.helpMeButton')}</span>
                        </button>
                      )}

                      {/* Only show Try Again when we previously encountered an error trying to load suggestions */}
                      {(suggestionsErrorByIndex[idx]) && (
                        <button
                          onClick={async () => {
                            if (isAiWandBlocked) return;
                            setAiWandUses((v) => v + 1);
                            try { const analytics = await import('../lib/analytics'); analytics.default.trackEvent('help_me_describe_role_try_again', { index: idx }); } catch (e) {}
                            try {
                              // Clear previous error and try again
                              setSuggestionsErrorByIndex(prev => ({ ...prev, [idx]: false }));
                              setGeneratingExperience(idx);
                              const { fetchExampleBulletsClient } = await import('../lib/exampleBulletsClient');
                              const bullets = await fetchExampleBulletsClient(data, language, { creative: true });
                              if (bullets && bullets.length > 0) {
                                setSuggestionsByIndex(prev => ({ ...prev, [idx]: bullets.slice(0, 6) }));
                                try { const analytics2 = await import('../lib/analytics'); analytics2.default.trackEvent('help_me_describe_role_complete', { index: idx, success: true, source: 'ai', bullets: bullets.length }); } catch (err) {}
                              }
                            } catch (e) {
                              console.error('Try again (Help me) error', e);
                              setSuggestionsErrorByIndex(prev => ({ ...prev, [idx]: true }));
                            }
                            finally { setGeneratingExperience(null); }
                          }}
                          disabled={generatingExperience === idx || isAiWandBlocked}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-sm border ${ (generatingExperience === idx || isAiWandBlocked) ? 'opacity-60 cursor-not-allowed pointer-events-none' : 'hover:bg-gray-50' }`}>
                          {t('profileEditor.revamp.tryAgain')}
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
        );
      })}
      </div>

      {/* Education */}
      <div className={`${activeStep !== 2 ? 'hidden' : ''} space-y-4`}>
        <div className="flex justify-between items-center border-b pb-1">
          <h3 className="text-lg font-semibold text-gray-700">{t('profileEditor.education')}</h3>
          <button onClick={addEducation} className="text-sm text-linkedin flex items-center gap-1 hover:underline"><Plus size={16}/> {t('profileEditor.add')}</button>
        </div>
        {data.education.map((edu, idx) => (
          <div key={idx} className="p-4 border rounded-lg bg-white relative shadow-sm">
            <button onClick={() => removeEducation(idx)} className="absolute top-2 right-2 text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
            <div className="grid grid-cols-1 gap-2">
              <input placeholder={t('profileEditor.schoolPlaceholder')} value={edu.school} onChange={(e) => handleEducationChange(idx, 'school', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
              <div className="grid grid-cols-2 gap-2">
                 <input placeholder={t('profileEditor.degreePlaceholder')} value={edu.degree} onChange={(e) => handleEducationChange(idx, 'degree', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
                 <input placeholder={t('profileEditor.yearPlaceholder')} value={edu.year} onChange={(e) => handleEducationChange(idx, 'year', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Certifications */}
      <div className={`${activeStep !== 2 ? 'hidden' : ''} space-y-4`}>
        <div className="flex justify-between items-center border-b pb-1">
          <h3 className="text-lg font-semibold text-gray-700">{t('profileEditor.certifications')}</h3>
          <button onClick={addCertification} className="text-sm text-linkedin flex items-center gap-1 hover:underline"><Plus size={16}/> {t('profileEditor.add')}</button>
        </div>
        {data.certifications.map((cert, idx) => (
          <div key={idx} className="p-4 pr-10 border rounded-lg bg-white relative shadow-sm">
            <button onClick={() => removeCertification(idx)} className="absolute top-2 right-2 text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
            <div className="flex flex-wrap items-start gap-4">
               {/* Badge Icon Display */}
               <div className="shrink-0">
                    {cert.badgeUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cert.badgeUrl} alt={t('profileEditorAlt.badgeImageAlt')} className="w-12 h-12 object-contain border rounded p-1" />
                  ) : (
                    <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center border border-dashed border-gray-300">
                      <Award size={20} className="text-gray-400" />
                    </div>
                  )}
               </div>
               
               <div className="flex-1 space-y-2 min-w-0">
                  <div className="flex gap-2">
                    <input placeholder={t('profileEditor.certificationNamePlaceholder')} value={cert.name} onChange={(e) => handleCertificationChange(idx, 'name', e.target.value)} className="flex-1 min-w-0 border p-2 rounded focus:ring-1 focus:ring-linkedin outline-none" />
                    <div>
                        <label
                          htmlFor={`badge-upload-${idx}`}
                          className={`bg-slate-100 border text-slate-700 px-3 py-2 rounded hover:bg-slate-200 transition-colors flex items-center gap-1 text-sm whitespace-nowrap cursor-pointer ${processingBadgeIndex === idx ? 'opacity-60 cursor-not-allowed pointer-events-none' : ''}`}
                        >
                          <Upload size={14} />
                          <span className="hidden sm:inline">{processingBadgeIndex === idx ? t('profileEditor.processing') : t('profileEditor.upload')}</span>
                        </label>
                      <input id={`badge-upload-${idx}`} type="file" accept="image/*" className="hidden" onChange={(e) => handleBadgeFileUpload(idx, e.target.files?.[0])} disabled={processingBadgeIndex === idx} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input placeholder={t('profileEditor.issuerPlaceholder')} value={cert.issuer} onChange={(e) => handleCertificationChange(idx, 'issuer', e.target.value)} className="min-w-0 border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
                    <input placeholder={t('profileEditor.yearPlaceholder')} value={cert.year} onChange={(e) => handleCertificationChange(idx, 'year', e.target.value)} className="min-w-0 border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
                  </div>
                  {/* Upload badge (Optional): replaces the old Badge URL input */}
                  {/* Show filename or a small preview is already covered by the badge image above */}
               </div>
            </div>
          </div>
        ))}
        {data.certifications.length === 0 && (
          <p className="text-sm text-gray-500 italic">{t('profileEditor.noCertsAdded')}</p>
        )}
      </div>

      {/* Courses */}
      <div className={`${activeStep !== 2 ? 'hidden' : ''} space-y-4`}>
        <div className="flex justify-between items-center border-b pb-1">
          <h3 className="text-lg font-semibold text-gray-700">{t('profileEditor.courses')}</h3>
          <button onClick={addCourse} className="text-sm text-linkedin flex items-center gap-1 hover:underline"><Plus size={16}/> {t('profileEditor.add')}</button>
        </div>
        {data.courses.map((course, idx) => (
          <div key={idx} className="p-4 border rounded-lg bg-white relative shadow-sm">
            <button onClick={() => removeCourse(idx)} className="absolute top-2 right-2 text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
            <div className="grid grid-cols-1 gap-2">
              <input placeholder={t('profileEditor.courseNamePlaceholder')} value={course.name} onChange={(e) => handleCourseChange(idx, 'name', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
              <div className="grid grid-cols-2 gap-2">
                 <input placeholder={t('profileEditor.institutionPlaceholder')} value={course.institution} onChange={(e) => handleCourseChange(idx, 'institution', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
                 <input placeholder={t('profileEditor.yearPlaceholder')} value={course.year} onChange={(e) => handleCourseChange(idx, 'year', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
              </div>
            </div>
          </div>
        ))}
        {data.courses.length === 0 && (
          <p className="text-sm text-gray-500 italic">{t('profileEditor.noCoursesAdded')}</p>
        )}
      </div>

      {/* Skills */}
      <div className={`${activeStep !== 3 ? 'hidden' : ''}`}>
        {/* Why microcopy for Skills */}
        <p className="text-sm text-gray-500">{t('profileEditor.revamp.why.skills')}</p>
        <div className="flex justify-between items-center mb-2 border-b pb-1">
          <h3 className="text-lg font-semibold text-gray-700">{t('profileEditor.skills')}</h3>
          <button onClick={() => addItem('skills')} className="text-sm text-linkedin flex items-center gap-1 hover:underline"><Plus size={16}/> {t('profileEditor.add')}</button>
        </div>
        {/* Suggested skills based on target job title */}
        {data.targetJobTitle && (
          <div className="mb-3">
            <p className="text-sm text-gray-600 mb-2">{t('profileEditor.revamp.skillsSuggestedTitle')} <strong>{data.targetJobTitle}</strong></p>
            <div className="flex flex-wrap gap-2">
              {skillSuggestionsLoading ? (
                <div className="text-sm text-gray-500">Loading skills…</div>
              ) : (
                skillSuggestions
                  .filter(s => !data.skills.includes(s) && !removedSkillSuggestions.includes(s))
                  .map((s) => (
                    <button key={s} onClick={async () => {
                      if (!data.skills.includes(s)) handleChange('skills', [...data.skills, s]);
                      // Mark this suggestion as removed for the session so it
                      // doesn't appear again.
                      setRemovedSkillSuggestions(prev => Array.from(new Set([...prev, s])));
                      try { const analytics = await import('../lib/analytics'); analytics.default.trackEvent('skill_suggestion_click', { skill: s }); } catch (e) {}
                    }} className="px-3 py-1 bg-gray-100 rounded-md text-sm hover:bg-gray-200">{s}</button>
                ))
              )}
            </div>
          </div>
        )}
        {data.skills.length === 0 && (
          <div className="mt-2 p-3 bg-yellow-50 border border-yellow-100 rounded text-sm text-yellow-800">
            {t('profileEditor.revamp.skillsWarning')}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {data.skills.map((skill, idx) => (
            <div key={idx} className="flex items-center bg-gray-50 rounded-md px-3 py-1 border shadow-sm group">
              <input 
                value={skill} 
                onChange={(e) => handleArrayChange('skills', idx, e.target.value)}
                className="bg-transparent border-none focus:ring-0 text-sm w-32 outline-none"
              />
              <button onClick={() => removeItem('skills', idx)} className="ml-1 text-gray-400 group-hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
      </div>

      {/* Languages */}
      <div className={`${activeStep !== 4 ? 'hidden' : ''}`}>
        <div className="flex justify-between items-center mb-2 border-b pb-1">
          <h3 className="text-lg font-semibold text-gray-700">{t('profileEditor.languages')}</h3>
          <button onClick={() => addItem('languages')} className="text-sm text-linkedin flex items-center gap-1 hover:underline"><Plus size={16}/> {t('profileEditor.add')}</button>
        </div>
        <div className="flex flex-wrap gap-2">
          {data.languages.map((lang, idx) => (
            <div key={idx} className="flex items-center bg-gray-50 rounded-md px-3 py-1 border shadow-sm group">
              <input 
                value={lang} 
                onChange={(e) => handleArrayChange('languages', idx, e.target.value)}
                className="bg-transparent border-none focus:ring-0 text-sm w-32 outline-none"
              />
              <button onClick={() => removeItem('languages', idx)} className="ml-1 text-gray-400 group-hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
      </div>
      
      {/* Extra information - free text area on the final step */}
      <div className={`${activeStep !== steps.length - 1 ? 'hidden' : ''} mt-4`}> 
        <label htmlFor="revamp-extra-info" className="block text-sm font-medium text-gray-700 mb-1">{t('profileEditor.revamp.extraInformationLabel')}</label>
        <textarea
          id="revamp-extra-info"
          value={data.extraInformation || ''}
          onChange={(e) => handleChange('extraInformation', e.target.value)}
          placeholder={t('profileEditor.revamp.extraInformationPlaceholder') as string}
          className="w-full min-h-[120px] rounded-md border-gray-300 shadow-sm border p-3 focus:ring-linkedin focus:border-linkedin"
        />
      </div>

      {/* Stepper (mobile-first) */}
      <div className="my-4">
        <Stepper steps={steps} active={activeStep} onChange={handleSetActiveStep} />
      </div>

      {/* Stepper footer controls */}
      <div className="flex items-center justify-between mt-4">
        <button onClick={() => setActiveStep(Math.max(0, activeStep - 1))} className="px-3 py-2 rounded border text-sm">Back</button>
        <div className="flex gap-2 items-center">
          <span className="text-sm text-gray-500">Step {activeStep+1} of {steps.length}</span>
          <button
            onClick={() => setActiveStep(Math.min(steps.length - 1, activeStep + 1))}
            disabled={activeStep === steps.length - 1}
            className={`px-3 py-2 rounded bg-primary text-white ${(activeStep === steps.length - 1) ? 'opacity-60 cursor-not-allowed pointer-events-none' : ''}`}>
            Next
          </button>
        </div>
      </div>
      </div>
  );
};

export default ProfileEditor;
