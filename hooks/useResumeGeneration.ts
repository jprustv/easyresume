"use client";

import { useState, useCallback } from 'react';
import { ProfileData } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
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
 */
export function useResumeGeneration({ profileData, onHtmlGenerated }: UseResumeGenerationOptions) {
  const { t, language } = useLanguage();
  const { showError } = useNotification();

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedHtml, setGeneratedHtml] = useState('');
  const [refinementPrompt, setRefinementPrompt] = useState('');
  const [seed] = useState(42);
  const [atsScore, setAtsScore] = useState<AtsScoreData | null>(null);
  const [atsScoreLoading, setAtsScoreLoading] = useState(false);

  /** Fire-and-forget ATS scoring after successful generation */
  const triggerAtsScoring = useCallback(async (html: string, profile: ProfileData) => {
    setAtsScoreLoading(true);
    setAtsScore(null);
    try {
      const res = await fetch('/api/ats-score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html, profile }),
      });
      if (res.ok) {
        const data = await res.json();
        setAtsScore(data as AtsScoreData);
        analytics.trackEvent('ats_score_received', { score: data.score, source: data.source });
      }
    } catch (_err) {
      // Non-critical — silently fail
      console.warn('ATS scoring failed silently:', _err);
    } finally {
      setAtsScoreLoading(false);
    }
  }, []);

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
      // Fire ATS scoring in background
      triggerAtsScoring(html, profileData);
    } catch (_err) {
      showError(t('errors.generateFailed'));
    } finally {
      setIsGenerating(false);
    }
  }, [profileData, refinementPrompt, seed, language, t, showError, onHtmlGenerated, triggerAtsScoring]);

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
      // Re-score after refinement
      triggerAtsScoring(html, profileData);
    } catch (_err) {
      showError(t('errors.refineFailed'));
    } finally {
      setIsGenerating(false);
    }
  }, [profileData, refinementPrompt, seed, language, t, showError, triggerAtsScoring]);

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
    atsScoreLoading,
  };
}

export default useResumeGeneration;
