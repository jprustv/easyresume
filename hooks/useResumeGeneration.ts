"use client";

import { useState, useCallback, useRef } from 'react';
import { ProfileData, ResumeContent } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import { useAuth } from '../contexts/AuthContext';
import analytics from '../lib/analytics';

export interface AtsScoreData {
  score: number;
  summary?: string;
  suggestions?: string[];
  keywordMatches?: string[];
  quickActions?: string[];
  source: 'ai' | 'rule-based';
  breakdown?: Record<string, number>;
}

interface UseResumeGenerationOptions {
  profileData: ProfileData;
  templateId?: string;
  onHtmlGenerated?: (html: string) => void;
}

/**
 * Encapsulates generate / refine resume state and API calls.
 *
 * Generation: fires resume generation + AI ATS scoring in parallel,
 * waits for both before opening the preview modal.
 *
 * Refinement: generates the new HTML, then re-scores in background
 * with the updated HTML so the user sees the old ATS score until
 * the new one arrives.
 */
export function useResumeGeneration({ profileData, templateId, onHtmlGenerated }: UseResumeGenerationOptions) {
  const { t, language } = useLanguage();
  const { showError } = useNotification();
  const { user } = useAuth();

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedHtml, setGeneratedHtml] = useState('');
  const [seed] = useState(42);
  const [atsScore, setAtsScore] = useState<AtsScoreData | null>(null);
  const [atsScoreLoading, setAtsScoreLoading] = useState(false);
  const [savedResumeId, setSavedResumeId] = useState<string | null>(null);
  const [resumeContent, setResumeContent] = useState<ResumeContent | null>(null);
  // Ref mirrors state so closures always have the latest value
  const savedResumeIdRef = useRef<string | null>(null);

  /** Auto-save resume to dashboard for authenticated users */
  const saveResumeToDashboard = useCallback(async (html: string, profile: ProfileData, existingId?: string | null) => {
    if (!user) return null;
    try {
      const res = await fetch('/api/resumes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeId: existingId || undefined,
          name: profile.targetJobTitle
            ? `${profile.targetJobTitle} - ${profile.fullName || 'Resume'}`
            : profile.fullName || 'Untitled Resume',
          htmlContent: html,
          profileData: profile,
          templateId: templateId || undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const id = data.resume?.id;
        if (id) {
          setSavedResumeId(id);
          savedResumeIdRef.current = id;
          return id;
        }
      }
    } catch (_err) {
      console.warn('Auto-save resume failed silently:', _err);
    }
    return null;
  }, [user, templateId]);

  /** Cache ATS score in DB (fire-and-forget) */
  const cacheAtsScore = useCallback((resumeId: string | null | undefined, scoreData: AtsScoreData) => {
    if (!resumeId || !user) return;
    fetch(`/api/resumes/${resumeId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ats_score: scoreData }),
    }).catch(() => { /* silent */ });
  }, [user]);

  /**
   * Generate resume + ATS score in parallel.
   * Modal opens only after BOTH resolve.
   */
  const handleGenerate = useCallback(async () => {
    setIsGenerating(true);
    setAtsScore(null);
    analytics.trackEvent('generate_resume_start', { language });

    try {
      // Fire both requests in parallel
      const [resumeResult, atsResult] = await Promise.allSettled([
        // 1) Resume generation
        fetch('/api/generate-resume', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: profileData, seed, templateId }),
        }).then(async (res) => {
          if (!res.ok) throw new Error('Failed to generate resume');
          return res.json();
        }),
        // 2) AI ATS scoring from profile data (no HTML needed)
        fetch('/api/ats-score', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ profile: profileData, language }),
        }).then(async (res) => {
          if (!res.ok) throw new Error('ATS scoring failed');
          return res.json();
        }),
      ]);

      // Resume generation is critical — fail if it didn't succeed
      if (resumeResult.status === 'rejected') {
        throw resumeResult.reason;
      }

      const { html, resumeContent: rc } = resumeResult.value;
      setGeneratedHtml(html);
      if (rc) setResumeContent(rc);
      analytics.trackEvent('generate_resume_complete', { language, htmlLength: html?.length || 0 });

      // ATS score is nice-to-have — use it if available
      if (atsResult.status === 'fulfilled') {
        const scoreData = atsResult.value as AtsScoreData;
        setAtsScore(scoreData);
        analytics.trackEvent('ats_score_received', { score: scoreData.score, source: scoreData.source });
      }

      // Save to dashboard BEFORE opening the modal so savedResumeId is set
      const rid = await saveResumeToDashboard(html, profileData, savedResumeIdRef.current);

      // Open the modal now that both are done and resume is saved
      onHtmlGenerated?.(html);

      // Cache ATS score in DB (fire-and-forget)
      if (atsResult.status === 'fulfilled') {
        cacheAtsScore(rid || savedResumeIdRef.current, atsResult.value as AtsScoreData);
      }
    } catch (_err) {
      showError(t('errors.generateFailed'));
    } finally {
      setIsGenerating(false);
    }
  }, [profileData, templateId, seed, language, t, showError, onHtmlGenerated, saveResumeToDashboard, cacheAtsScore]);

  /**
   * Refine the resume with a specific instruction, then re-score ATS in background.
   * The old ATS score stays visible until the new one arrives.
   */
  const handleRefine = useCallback(async (instruction: string) => {
    if (!instruction.trim()) return;
    setIsGenerating(true);
    analytics.trackEvent('refine_resume_start', { language });

    try {
      const response = await fetch('/api/generate-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: profileData, userInstructions: instruction, seed, templateId }),
      });

      if (!response.ok) throw new Error('Failed to generate resume');

      const { html, resumeContent: rc } = await response.json();
      setGeneratedHtml(html);
      if (rc) setResumeContent(rc);
      analytics.trackEvent('refine_resume_complete', { language, htmlLength: html?.length || 0 });

      // Save to dashboard
      const rid = await saveResumeToDashboard(html, profileData, savedResumeIdRef.current);

      // Re-score in background with the new HTML (user sees old score meanwhile)
      setAtsScoreLoading(true);
      fetch('/api/ats-score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html, profile: profileData, language }),
      })
        .then(async (res) => {
          if (res.ok) {
            const data = await res.json();
            setAtsScore(data as AtsScoreData);
            analytics.trackEvent('ats_score_received', { score: data.score, source: data.source });
            cacheAtsScore(rid || savedResumeIdRef.current, data as AtsScoreData);
          }
        })
        .catch(() => { /* keep existing score */ })
        .finally(() => setAtsScoreLoading(false));
    } catch (_err) {
      showError(t('errors.refineFailed'));
    } finally {
      setIsGenerating(false);
    }
  }, [profileData, templateId, seed, language, t, showError, saveResumeToDashboard, cacheAtsScore]);

  /**
   * Tailor the resume for a specific job description, then re-score ATS with job context.
   * Pro-only — the API route enforces the gate server-side.
   */
  const handleTailor = useCallback(async (jobDescription: string) => {
    if (!jobDescription.trim()) return;
    setIsGenerating(true);
    analytics.trackEvent('tailor_resume_start', { language });

    try {
      const response = await fetch('/api/generate-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: profileData, jobDescription, seed, templateId }),
      });

      if (!response.ok) throw new Error('Failed to tailor resume');

      const { html, resumeContent: rc } = await response.json();
      setGeneratedHtml(html);
      if (rc) setResumeContent(rc);
      analytics.trackEvent('tailor_resume_complete', { language, htmlLength: html?.length || 0 });

      // Save to dashboard
      const rid = await saveResumeToDashboard(html, profileData, savedResumeIdRef.current);

      // Re-score ATS in background with job description context
      setAtsScoreLoading(true);
      fetch('/api/ats-score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html, profile: profileData, language, jobDescription }),
      })
        .then(async (res) => {
          if (res.ok) {
            const data = await res.json();
            setAtsScore(data as AtsScoreData);
            analytics.trackEvent('ats_score_received', { score: data.score, source: data.source });
            cacheAtsScore(rid || savedResumeIdRef.current, data as AtsScoreData);
          }
        })
        .catch(() => { /* keep existing score */ })
        .finally(() => setAtsScoreLoading(false));
    } catch (_err) {
      showError(t('errors.tailorFailed'));
    } finally {
      setIsGenerating(false);
    }
  }, [profileData, templateId, seed, language, t, showError, saveResumeToDashboard, cacheAtsScore]);

  return {
    isGenerating,
    generatedHtml,
    setGeneratedHtml,
    seed,
    handleGenerate,
    handleRefine,
    handleTailor,
    atsScore,
    setAtsScore,
    atsScoreLoading,
    savedResumeId,
    setSavedResumeId,
    resumeContent,
  };
}

export default useResumeGeneration;
