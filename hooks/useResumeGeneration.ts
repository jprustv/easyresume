"use client";

import { useState, useCallback } from 'react';
import { ProfileData } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import analytics from '../lib/analytics';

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
    } catch (_err) {
      showError(t('errors.generateFailed'));
    } finally {
      setIsGenerating(false);
    }
  }, [profileData, refinementPrompt, seed, language, t, showError, onHtmlGenerated]);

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
    } catch (_err) {
      showError(t('errors.refineFailed'));
    } finally {
      setIsGenerating(false);
    }
  }, [profileData, refinementPrompt, seed, language, t, showError]);

  return {
    isGenerating,
    generatedHtml,
    setGeneratedHtml,
    refinementPrompt,
    setRefinementPrompt,
    seed,
    handleGenerate,
    handleRefine,
  };
}

export default useResumeGeneration;
