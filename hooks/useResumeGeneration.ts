"use client";

import { useState, useCallback } from 'react';
import { ProfileData } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import { useAuth } from '../contexts/AuthContext';
import { computeAtsScore } from '../lib/atsScore';
import analytics from '../lib/analytics';

export interface AtsScoreData {
  score: number;
  summary?: string;
  suggestions?: string[];
  keywordMatches?: string[];
  source: 'ai' | 'rule-based';
  breakdown?: Record<string, number>;
}

interface UseResumeGenerationOptions {
  profileData: ProfileData;
  onHtmlGenerated?: (html: string) => void;
}

/**
 * Encapsulates generate / refine resume state and API calls.
 * ATS scoring: instant rule-based → AI background → cache in DB.
 */
export function useResumeGeneration({ profileData, onHtmlGenerated }: UseResumeGenerationOptions) {
  const { t, language } = useLanguage();
  const { showError } = useNotification();
  const { user } = useAuth();

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedHtml, setGeneratedHtml] = useState('');
  const [refinementPrompt, setRefinementPrompt] = useState('');
  const [seed] = useState(42);
  const [atsScore, setAtsScore] = useState<AtsScoreData | null>(null);
  const [atsScoreLoading, setAtsScoreLoading] = useState(false);
  const [savedResumeId, setSavedResumeId] = useState<string | null>(null);

  /** Compute instant rule-based score, then fire AI scoring in background */
  const triggerAtsScoring = useCallback(async (html: string, profile: ProfileData, resumeId?: string | null) => {
    // 1) Instant rule-based score (synchronous, ~1ms)
    try {
      const ruleResult = computeAtsScore(profile);
      setAtsScore({
        source: 'rule-based',
        score: ruleResult.score,
        suggestions: ruleResult.suggestions,
        breakdown: { ...ruleResult.breakdown },
        keywordMatches: ruleResult.keywordMatches,
      });
    } catch (_e) { /* ignore */ }

    // 2) AI scoring in background (10-20s) — updates when ready
    setAtsScoreLoading(true);
    try {
      const res = await fetch('/api/ats-score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html, profile, language }),
      });
      if (res.ok) {
        const data = await res.json();
        setAtsScore(data as AtsScoreData);
        analytics.trackEvent('ats_score_received', { score: data.score, source: data.source });

        // 3) Cache AI score in DB
        const rid = resumeId || savedResumeId;
        if (rid && user) {
          fetch(`/api/resumes/${rid}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ats_score: data }),
          }).catch(() => { /* silent */ });
        }
      }
    } catch (_err) {
      console.warn('AI ATS scoring failed, keeping rule-based:', _err);
    } finally {
      setAtsScoreLoading(false);
    }
  }, [language, savedResumeId, user]);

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
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const id = data.resume?.id;
        if (id) {
          setSavedResumeId(id);
          return id;
        }
      }
    } catch (_err) {
      console.warn('Auto-save resume failed silently:', _err);
    }
    return null;
  }, [user]);

  const handleGenerate = useCallback(async () => {
    setIsGenerating(true);
    analytics.trackEvent('generate_resume_start', { language });
    try {
      const response = await fetch('/api/generate-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: profileData, userInstructions: refinementPrompt, seed }),
      });

      if (!response.ok) throw new Error('Failed to generate resume');

      const { html } = await response.json();
      setGeneratedHtml(html);
      setRefinementPrompt('');
      analytics.trackEvent('generate_resume_complete', { language, htmlLength: html?.length || 0 });
      onHtmlGenerated?.(html);

      // Save first (to get the resume ID), then trigger ATS scoring
      const rid = await saveResumeToDashboard(html, profileData, savedResumeId);
      triggerAtsScoring(html, profileData, rid);
    } catch (_err) {
      showError(t('errors.generateFailed'));
    } finally {
      setIsGenerating(false);
    }
  }, [profileData, refinementPrompt, seed, language, t, showError, onHtmlGenerated, triggerAtsScoring, saveResumeToDashboard, savedResumeId]);

  const handleRefine = useCallback(async () => {
    if (!refinementPrompt.trim()) return;
    setIsGenerating(true);
    analytics.trackEvent('refine_resume_start', { language });
    try {
      const response = await fetch('/api/generate-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: profileData, userInstructions: refinementPrompt, seed }),
      });

      if (!response.ok) throw new Error('Failed to generate resume');

      const { html } = await response.json();
      setGeneratedHtml(html);
      setRefinementPrompt('');
      analytics.trackEvent('refine_resume_complete', { language, htmlLength: html?.length || 0 });

      // Save and re-score after refinement
      const rid = await saveResumeToDashboard(html, profileData, savedResumeId);
      triggerAtsScoring(html, profileData, rid);
    } catch (_err) {
      showError(t('errors.refineFailed'));
    } finally {
      setIsGenerating(false);
    }
  }, [profileData, refinementPrompt, seed, language, t, showError, triggerAtsScoring, saveResumeToDashboard, savedResumeId]);

  return {
    isGenerating,
    generatedHtml,
    setGeneratedHtml,
    refinementPrompt,
    setRefinementPrompt,
    seed,
    handleGenerate,
    handleRefine,
    atsScore,
    setAtsScore,
    atsScoreLoading,
    savedResumeId,
    setSavedResumeId,
  };
}

export default useResumeGeneration;
