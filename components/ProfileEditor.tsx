import React, { useRef, useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { ProfileData, Experience, Education, Certification, Course } from '../types';
import { Trash2, Plus, Upload, User, Award, Wand, Loader2 } from 'lucide-react';
import BulletInput from './profile-editor/BulletInput';
import Stepper from './profile-editor/Stepper';
import { suggestSkillsForTitle, suggestExampleBulletsForTitle } from '../lib/roleSkillMap';

interface ProfileEditorProps {
  data: ProfileData;
  onChange: (data: ProfileData) => void;
  // Optional initial step to jump to when the editor mounts (e.g., after RoleModal submit)
  initialStep?: number | null;
  onInitialStepConsumed?: () => void;
}

const ProfileEditor: React.FC<ProfileEditorProps> = ({ data, onChange, initialStep, onInitialStepConsumed }) => {
  const { language, t } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement>(null);
  // We will have a per-cert file input; we'll use a dynamic handler rather than a global loading state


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
    handleChange('experience', [...data.experience, { title: '', company: '', duration: '', description: '' }]);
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
    const newEdu = [...data.education];
    newEdu.splice(index, 1);
    handleChange('education', newEdu);
  };

  // --- Certification Helpers ---
  const handleCertificationChange = (index: number, field: keyof Certification, value: string) => {
    const newCerts = [...data.certifications];
    newCerts[index] = { ...newCerts[index], [field]: value };
    handleChange('certifications', newCerts);
  };
  const addCertification = () => {
    handleChange('certifications', [...data.certifications, { name: '', issuer: '', year: '', badgeUrl: '' }]);
  };
  const removeCertification = (index: number) => {
    const newCerts = [...data.certifications];
    newCerts.splice(index, 1);
    handleChange('certifications', newCerts);
  };
  // --- Courses Helpers ---
  const handleCourseChange = (index: number, field: keyof Course, value: string) => {
    const newCourses = [...data.courses];
    newCourses[index] = { ...newCourses[index], [field]: value };
    handleChange('courses', newCourses);
  };
  const addCourse = () => {
    handleChange('courses', [...data.courses, { name: '', institution: '', year: '' }]);
  };
  const removeCourse = (index: number) => {
    const newCourses = [...data.courses];
    newCourses.splice(index, 1);
    handleChange('courses', newCourses);
  };
  // Read the uploaded file client-side and set `badgeUrl` to a Data URL. This
  // mirrors how avatar uploads work and avoids server-side storage for badges.
  const [processingBadgeIndex, setProcessingBadgeIndex] = useState<number | null>(null);
  const resizeImageToDataUrl = (file: File, maxDim = 32, mime: string = 'image/webp', quality = 0.8): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const reader = new FileReader();
      reader.onload = () => {
        img.onload = () => {
          try {
            // Calculate scaled dimensions while preserving aspect ratio
            const ratio = Math.min(maxDim / img.width, maxDim / img.height, 1);
            const width = Math.max(1, Math.round(img.width * ratio));
            const height = Math.max(1, Math.round(img.height * ratio));
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Failed to get canvas context');
            ctx.clearRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);
            // Attempt to use WebP for smaller sizes; fallback automatically if unsupported
            const dataUrl = canvas.toDataURL(mime, quality);
            resolve(dataUrl);
          } catch (err) {
            reject(err);
          }
        };
        img.onerror = (e) => reject(new Error('Failed to load image for resizing'));
        img.src = reader.result as string;
      };
      reader.onerror = (e) => reject(new Error('Failed to read file for resizing'));
      reader.readAsDataURL(file);
    });
  };

  const handleBadgeFileUpload = async (index: number, file?: File) => {
    if (!file) return;
    try {
      setProcessingBadgeIndex(index);
      // Resize/compress the image to a small Data URL (no server upload)
      const dataUrl = await resizeImageToDataUrl(file, 256, 'image/webp', 0.8);
      handleCertificationChange(index, 'badgeUrl', dataUrl);
    } catch (err) {
      console.error('[ProfileEditor] handleBadgeFileUpload resize error:', err);
      // fallback to raw data URL if resize fails
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        handleCertificationChange(index, 'badgeUrl', dataUrl);
      };
      reader.readAsDataURL(file);
    } finally {
      setProcessingBadgeIndex(null);
    }
  };

  // --- Photo Upload ---
  const [processingAvatar, setProcessingAvatar] = useState(false);
  const [generatingExperience, setGeneratingExperience] = useState<number | null>(null);
  const [exampleBulletsCache, setExampleBulletsCache] = useState<Record<string, string[] | null | undefined>>({});

  // If we don't have curated example bullets for the target title, fetch AI-generated
  // example bullets once and cache them per-title to avoid repeated network calls.
  useEffect(() => {
    const title = (data.targetJobTitle || data.role || '').trim();
    if (!title) return;
    const titleKey = title.toLowerCase();
    // If we already have curated bullets locally, skip AI fallback
    if (suggestExampleBulletsForTitle(title).length > 0) return;
    // If we've already fetched (including empty result), skip
    if (exampleBulletsCache[titleKey] !== undefined) return;

    // Debounce to avoid firing for every keystroke; only fetch after user pauses typing
    let cancelled = false;
    let controller: AbortController | null = null;
    const delayMs = 600;
    const timer = setTimeout(() => {
      (async () => {
        try {
          // Mark as loading (null indicates in-progress)
          setExampleCacheAndPersist(prev => ({ ...prev, [titleKey]: null }));
          import('../lib/analytics').then((a) => a.default.trackEvent('ai_generate_examples_start', { title: titleKey })).catch(() => {});
          controller = new AbortController();
          const mod = await import('../lib/exampleBulletsClient');
          // Resolve function whether the module exports it as a named export or a default
          // (some bundlers or test environments may wrap ESM imports differently).
          // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
          const fetchExampleBulletsClient = (mod as any).fetchExampleBulletsClient || (typeof (mod as any).default === 'function' ? (mod as any).default : (mod as any).default?.fetchExampleBulletsClient);
          // Log import result and type to surface issues where default vs named export may differ
          // eslint-disable-next-line no-console
          console.log('Fetching AI-generated example bullets for title:', title, 'imported fetch type:', typeof fetchExampleBulletsClient);
          if (typeof fetchExampleBulletsClient !== 'function') {
            // eslint-disable-next-line no-console
            console.error('fetchExampleBulletsClient import did not provide a function. Module shape may be unexpected.', mod);
            throw new Error('fetchExampleBulletsClient not available');
          }
          const bullets = await fetchExampleBulletsClient(data, language, undefined, controller.signal);
          // eslint-disable-next-line no-console
          console.log('fetchExampleBulletsClient returned bullets count:', (bullets || []).length);
          if (cancelled) return;
          setExampleCacheAndPersist(prev => ({ ...prev, [titleKey]: bullets }));
        } catch (err) {
          // Log caught error so it's visible in browser console when import or the call fails
          // eslint-disable-next-line no-console
          console.error('Error during fetch of example bullets:', err);
          if (!cancelled) setExampleCacheAndPersist(prev => ({ ...prev, [titleKey]: [] }));
        }
      })();
    }, delayMs);
    return () => { cancelled = true; clearTimeout(timer); if (controller) controller.abort(); };
  // Note: we intentionally exclude `exampleBulletsCache` from this effect's
  // dependency list. Updating the cache (e.g., to mark loading=null) should
  // not trigger the effect to re-run and immediately abort an in-progress
  // controller. We only want to re-run when the title/role or language change.
  }, [data.targetJobTitle, data.role, language]);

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
  // AI wand usage tracking (in-memory per session/page load). This is intentionally
  // not persisted, so refreshing the page resets the counter as desired.
  const [aiWandUses, setAiWandUses] = useState(0);
  const AI_WAND_LIMIT = 15;
  const isAiWandBlocked = aiWandUses >= AI_WAND_LIMIT;
  const blockedTooltip = t('profileEditor.blockedTooltip');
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
               value={data.aboutBullets && data.aboutBullets.length > 0 ? data.aboutBullets : (data.about ? data.about.split(/\n+/).map(s => s.trim()).filter(Boolean) : [])}
               onChange={(items) => {
                 // Keep explicit list of facts only. Do NOT write back into `about` as a joined string
                 // because that can cause single-string fallbacks to appear as one merged bullet.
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
        {data.experience.map((exp, idx) => {
          const titleKey = (data.targetJobTitle || data.role || '').toLowerCase().trim();
          const cacheVal = titleKey ? exampleBulletsCache[titleKey] : undefined;
          const cached = (titleKey && Array.isArray(exampleBulletsCache[titleKey])) ? (exampleBulletsCache[titleKey] as string[]) : undefined;
          return (
          <div key={idx} className="p-4 border rounded-lg bg-white relative shadow-sm hover:shadow-md transition-shadow">
            <button onClick={() => removeExperience(idx)} className="absolute top-2 right-2 text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <input placeholder={t('profileEditor.titlePlaceholder')} value={exp.title} onChange={(e) => handleExperienceChange(idx, 'title', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
              <input placeholder={t('profileEditor.companyPlaceholder')} value={exp.company} onChange={(e) => handleExperienceChange(idx, 'company', e.target.value)} className="border p-2 rounded w-full focus:ring-1 focus:ring-linkedin outline-none" />
            </div>
            <input placeholder={t('profileEditor.durationPlaceholder')} value={exp.duration} onChange={(e) => handleExperienceChange(idx, 'duration', e.target.value)} className="border p-2 rounded w-full mb-2 focus:ring-1 focus:ring-linkedin outline-none" />
            <div className="relative">
              {/* Show a small loading state when AI suggestions for the title are fetching */}
              {(() => {
                // Use `titleKey`, `cacheVal`, and `cached` computed in the map scope above
                if (titleKey && cacheVal === null) {
                  return (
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
                  );
                }
                if (cached && cached.length === 0) {
                  return (
                    <div className="text-sm text-gray-500 italic mb-2">{t('profileEditor.revamp.noSuggestions')}</div>
                  );
                }
                return (
                  <BulletInput
                    value={exp.bullets || (exp.description ? [exp.description] : [])}
                    onChange={(items) => {
                      // Store bullets explicitly. Avoid synchronously joining into description to
                      // prevent edge cases where a joined description could be treated as a single
                      // bullet (causing appended bullets). We only set description elsewhere when
                      // needed for backward compatibility.
                      handleExperienceChange(idx, 'bullets', items);
                    }}
                    placeholder={t('profileEditor.revamp.experienceBulletsPlaceholder')}
                    examples={(cached && cached.length > 0) ? cached : suggestExampleBulletsForTitle(data.targetJobTitle || data.role)}
                  />
                );
              })()}
              <div className="mt-2 flex gap-2">
                <button
                  title={isAiWandBlocked ? blockedTooltip : t('profileEditor.revamp.helpMeButton')}
                  onClick={async () => {
                    if (isAiWandBlocked) return;
                    // Clear any persisted empty cache for this title so a fresh creative
                    // generation is not short-circuited by a previous empty result.
                    const titleKey = (data.targetJobTitle || data.role || '').toLowerCase().trim();
                    if (titleKey) setExampleCacheAndPersist(prev => {
                      const next = { ...prev } as Record<string, string[] | null | undefined>;
                      delete next[titleKey];
                      return next;
                    });
                    setAiWandUses((v) => v + 1);
                    try {
                      const analytics = await import('../lib/analytics');
                      analytics.default.trackEvent('help_me_describe_role_start', { index: idx });
                    } catch (err) {}
                    try {
                      setGeneratingExperience(idx);
                      console.log('Generating experience bullets via AI for index', idx);
                      const { fetchExampleBulletsClient } = await import('../lib/exampleBulletsClient');
                      const bullets = await fetchExampleBulletsClient(data, language, { creative: true });
                      if (bullets && bullets.length > 0) {
                        handleExperienceChange(idx, 'bullets', bullets);
                        handleExperienceChange(idx, 'description', bullets.join(' '));
                        if (titleKey) setExampleCacheAndPersist(prev => ({ ...prev, [titleKey]: bullets }));
                        try { const analytics2 = await import('../lib/analytics'); analytics2.default.trackEvent('help_me_describe_role_complete', { index: idx, success: true, bullets: bullets.length }); } catch (err) {}
                      } else {
                        try { const analytics2 = await import('../lib/analytics'); analytics2.default.trackEvent('help_me_describe_role_complete', { index: idx, success: false, bullets: 0 }); } catch (err) {}
                      }
                    } catch (e) { console.error('AI experience bullets error', e); }
                    finally { setGeneratingExperience(null); }
                  }}
                  disabled={generatingExperience === idx || isAiWandBlocked}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded ${(generatingExperience === idx || isAiWandBlocked) ? 'opacity-60 cursor-not-allowed pointer-events-none' : 'hover:bg-gray-100'}`}>
                  <Wand size={14} />
                  <span className="text-sm">{t('profileEditor.revamp.helpMeButton')}</span>
                </button>
                { /* If cached empty, offer a visible 'Try again' quick action */ }
                {cached && cached.length === 0 && (
                  <button
                    onClick={async () => {
                      if (isAiWandBlocked) return;
                      setAiWandUses((v) => v + 1);
                      try { const analytics = await import('../lib/analytics'); analytics.default.trackEvent('help_me_describe_role_try_again', { index: idx }); } catch (e) {}
                      try {
                        setGeneratingExperience(idx);
                        const { fetchExampleBulletsClient } = await import('../lib/exampleBulletsClient');
                        const bullets = await fetchExampleBulletsClient(data, language, { creative: true });
                        const titleKey = (data.targetJobTitle || data.role || '').toLowerCase().trim();
                        if (bullets && bullets.length > 0) {
                          handleExperienceChange(idx, 'bullets', bullets);
                          handleExperienceChange(idx, 'description', bullets.join(' '));
                          if (titleKey) setExampleCacheAndPersist(prev => ({ ...prev, [titleKey]: bullets }));
                        }
                      } catch (e) { console.error('Try again (Help me) error', e); }
                      finally { setGeneratingExperience(null); }
                    }}
                    disabled={generatingExperience === idx || isAiWandBlocked}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded text-sm border ${ (generatingExperience === idx || isAiWandBlocked) ? 'opacity-60 cursor-not-allowed pointer-events-none' : 'hover:bg-gray-50' }`}>
                      {t('profileEditor.revamp.tryAgain')}
                  </button>
                )}
              </div>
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
              {suggestSkillsForTitle(data.targetJobTitle).map((s) => (
                <button key={s} onClick={async () => {
                  if (!data.skills.includes(s)) handleChange('skills', [...data.skills, s]);
                  try { const analytics = await import('../lib/analytics'); analytics.default.trackEvent('skill_suggestion_click', { skill: s }); } catch (e) {}
                }} className="px-3 py-1 bg-gray-100 rounded-md text-sm hover:bg-gray-200">{s}</button>
              ))}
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
      
      {/* Stepper (mobile-first) */}
      <div className="my-4">
        <Stepper steps={steps} active={activeStep} onChange={handleSetActiveStep} />
      </div>

      {/* Stepper footer controls */}
      <div className="flex items-center justify-between mt-4">
        <button onClick={() => setActiveStep(Math.max(0, activeStep - 1))} className="px-3 py-2 rounded border text-sm">Back</button>
        <div className="flex gap-2 items-center">
          <span className="text-sm text-gray-500">Step {activeStep+1} of {steps.length}</span>
          <button onClick={() => setActiveStep(Math.min(steps.length - 1, activeStep + 1))} className="px-3 py-2 rounded bg-primary text-white">Next</button>
        </div>
      </div>
      </div>
  );
};

export default ProfileEditor;
