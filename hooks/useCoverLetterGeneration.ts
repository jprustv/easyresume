"use client";

import { useState, useCallback, useEffect, useRef } from 'react';
import type { ProfileData, CoverLetterContent } from '../types';
import { useNotification } from '../contexts/NotificationContext';

interface UseCoverLetterGenerationParams {
  savedResumeId: string | null;
  profileData: ProfileData;
  templateId: string;
}

interface UseCoverLetterGenerationReturn {
  coverLetterHtml: string;
  setCoverLetterHtml: (html: string) => void;
  coverLetterContent: CoverLetterContent | null;
  isCoverLetterGenerating: boolean;
  handleGenerateCoverLetter: (opts: {
    jobDescription?: string;
    companyName?: string;
    hiringManagerName?: string;
  }) => Promise<boolean>;
  /** Reset the loaded ref so the next savedResumeId triggers a fresh fetch */
  resetLoaded: () => void;
}

export function useCoverLetterGeneration({
  savedResumeId,
  profileData,
  templateId,
}: UseCoverLetterGenerationParams): UseCoverLetterGenerationReturn {
  const { showError } = useNotification();
  const [coverLetterHtml, setCoverLetterHtml] = useState('');
  const [coverLetterContent, setCoverLetterContent] = useState<CoverLetterContent | null>(null);
  const [isCoverLetterGenerating, setIsCoverLetterGenerating] = useState(false);
  const loadedResumeIdRef = useRef<string | null>(null);

  // Load existing cover letter when savedResumeId changes
  useEffect(() => {
    if (!savedResumeId || loadedResumeIdRef.current === savedResumeId) return;
    loadedResumeIdRef.current = savedResumeId;

    // Clear previous cover letter before fetching
    setCoverLetterHtml('');
    setCoverLetterContent(null);

    (async () => {
      try {
        const res = await fetch(`/api/resumes/${savedResumeId}/cover-letter`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.coverLetter?.html_content) {
          setCoverLetterHtml(data.coverLetter.html_content);
          setCoverLetterContent(data.coverLetter.content ?? null);
        }
      } catch {
        // Silent — cover letter load is optional
      }
    })();
  }, [savedResumeId]);

  const handleGenerateCoverLetter = useCallback(
    async (opts: {
      jobDescription?: string;
      companyName?: string;
      hiringManagerName?: string;
    }) => {
      setIsCoverLetterGenerating(true);
      try {
        const res = await fetch('/api/generate-cover-letter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            profileData,
            templateId,
            resumeId: savedResumeId,
            jobDescription: opts.jobDescription,
            companyName: opts.companyName,
            hiringManagerName: opts.hiringManagerName,
          }),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'Failed to generate cover letter');
        }

        const { html, coverLetterContent: content } = await res.json();
        setCoverLetterHtml(html);
        setCoverLetterContent(content);

        // Persist to DB (fire-and-forget)
        if (savedResumeId) {
          fetch(`/api/resumes/${savedResumeId}/cover-letter`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ html, content }),
          }).catch(() => {
            /* silent */
          });
        }
        return true;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to generate cover letter';
        showError(message);
        return false;
      } finally {
        setIsCoverLetterGenerating(false);
      }
    },
    [profileData, templateId, savedResumeId, showError],
  );

  const resetLoaded = useCallback(() => {
    loadedResumeIdRef.current = null;
  }, []);

  return {
    coverLetterHtml,
    setCoverLetterHtml,
    coverLetterContent,
    isCoverLetterGenerating,
    handleGenerateCoverLetter,
    resetLoaded,
  };
}
