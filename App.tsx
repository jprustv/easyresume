"use client";

import React, { useState, useRef } from 'react';
import * as Sentry from '@sentry/nextjs';
import { FileText, Send, Sparkles, AlertCircle, UploadCloud, FileType, X, Maximize2, CheckCircle, MessageSquare, Download, Loader2 } from 'lucide-react';
import { parseResume } from './services/resumeService';
import { ProfileData, INITIAL_PROFILE_DATA } from './types';
import ProfileEditor from './components/ProfileEditor';
import RoleModal from './components/profile-editor/RoleModal';
import ReadinessMeter from './components/profile-editor/ReadinessMeter';
import ResumePreview from './components/ResumePreview';

import { LanguageProvider, useLanguage } from './contexts/LanguageContext';
import { NotificationProvider, useNotification } from './contexts/NotificationContext';
import downloadFromApi from './lib/download';
import analytics from './lib/analytics';
import FeedbackModal from './components/FeedbackModal';

const MainApp: React.FC<{ initialLanguage?: 'en' | 'pt' }> = ({ initialLanguage }) => {
  const { t, language } = useLanguage();
  const [profileData, setProfileData] = useState<ProfileData>(INITIAL_PROFILE_DATA);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // UI States
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [hasData, setHasData] = useState<boolean>(false);
  const [showRoleModal, setShowRoleModal] = useState<boolean>(false);
  const [initialEditorStep, setInitialEditorStep] = useState<number | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  // Show tooltip/hint when generate is disabled due to readiness
  const [showGenerateHint, setShowGenerateHint] = useState<boolean>(false);
  const [successResumeId, setSuccessResumeId] = useState<string | null>(null);
  const [successUserId, setSuccessUserId] = useState<string | null>(null);
  const [isDownloadingFinal, setIsDownloadingFinal] = useState<boolean>(false);
  const [isFetchingPreview, setIsFetchingPreview] = useState<boolean>(false);
  
  // Mobile responsiveness
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const [activeMobileTab, setActiveMobileTab] = useState<'preview' | 'refine'>('preview');

  React.useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 767);
    };
    
    // Initial check
    checkMobile();
    
    // Listen for resize
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  
  // Generation States
  const [generatedHtml, setGeneratedHtml] = useState<string>('');
  const [refinementPrompt, setRefinementPrompt] = useState<string>('');
  const [seed, setSeed] = useState<number>(42);
  const [loadingMessageIndex, setLoadingMessageIndex] = useState<number>(0);

  const loadingMessages = React.useMemo(
    () => [
      t('editor.generating'),
      t('editor.polishing'),
      t('editor.teaching'),
      t('editor.liningUp')
    ],
    [t]
  );

  React.useEffect(() => {
    if (!isGenerating) {
      setLoadingMessageIndex(0);
      return;
    }

    const interval = setInterval(() => {
      setLoadingMessageIndex((prev) => (prev + 1) % loadingMessages.length);
    }, 3000);

    return () => clearInterval(interval);
  }, [isGenerating, loadingMessages.length]);

  // Capture gclid on page load so we can use it for server-side conversion attribution
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const gclid = params.get('gclid');
    try {
      if (gclid && typeof window !== 'undefined') {
        localStorage.setItem('gclid', gclid);
      }
    } catch (e) {
      // ignore localStorage errors
    }
    const paymentSuccess = params.get('payment_success');
    const userId = params.get('userId');
    const resumeId = params.get('resumeId');

  if (paymentSuccess === 'true' && resumeId) {
      // Clear the URL parameters
      window.history.replaceState({}, '', window.location.pathname);
      
      // Restore HTML from localStorage
      // Prefer server-stored preview where available; fallback to localStorage
      (async () => {
        setIsFetchingPreview(true);
        try {
          const previewResp = await fetch(`/api/preview?resumeId=${resumeId}`);
          if (previewResp.ok) {
            const body = await previewResp.json();
            if (body?.html) {
              setGeneratedHtml(body.html);
            } else {
              const savedHtml = localStorage.getItem('resumegen_html');
              if (savedHtml) setGeneratedHtml(savedHtml);
            }
          } else {
            const savedHtml = localStorage.getItem('resumegen_html');
            if (savedHtml) setGeneratedHtml(savedHtml);
          }
        } catch (err) {
          const savedHtml = localStorage.getItem('resumegen_html');
          if (savedHtml) setGeneratedHtml(savedHtml);
        } finally {
          setIsFetchingPreview(false);
        }
      })();

  setIsSuccess(true);
  // Track conversion using the client-side gtag snippet. Keep `send_to` as a placeholder that
  // can be populated by environment variables `NEXT_PUBLIC_GOOGLE_ADS_ID` and
  // `NEXT_PUBLIC_GOOGLE_ADS_LABEL` in production. This avoids server-side pixel usage.
  (async () => {
    try {
      const storedGclid = typeof window !== 'undefined' ? localStorage.getItem('gclid') : null;
      // Determine conversion value and currency based on selected language
      const conversionValue = language === 'pt' ? 24.99 : 4.99;
      const conversionCurrency = language === 'pt' ? 'BRL' : 'USD';
      const convId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || process.env.GOOGLE_ADS_CONVERSION_ID || '';
      const convLabel = process.env.NEXT_PUBLIC_GOOGLE_ADS_LABEL || 'CONVERSION_LABEL_PLACEHOLDER';
      const sendTo = convId ? `${convId}/${convLabel}` : `AW-${convLabel}`;

      // Send conversion event via our analytics helper for consistency
      const transactionId = resumeId || storedGclid || undefined;
      analytics.trackConversion({
        send_to: sendTo,
        value: conversionValue,
        currency: conversionCurrency,
        transaction_id: transactionId,
      });
        if (!transactionId) {
          try {
            Sentry.captureMessage('Conversion fired without transaction_id (resumeId)', 'warning');
          } catch (err) {
            // ignore
          }
        }
      // Fallback / debug behavior handled by analytics helper; no further action needed
    } catch (err) {
      console.warn('Failed to send client-side Google Ads conversion', err);
    }
  })();
  setSuccessResumeId(resumeId);
  setSuccessUserId(userId || null);

      // Scroll to the payment success section so it is visible after redirect
      setTimeout(() => {
        document.getElementById('payment-success')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 300);
    }
  }, []);

  const clearLocalPersistence = () => {
    try {
      localStorage.removeItem('exampleBulletsCache');
      localStorage.removeItem('resumegen_html');
      localStorage.removeItem('resumegen_uid');
      // Also remove any persisted suggestion-related keys (defensive):
      localStorage.removeItem('usedSuggestions');
      // Keep session-only usage flags in-memory by default.
    } catch (e) {
      // ignore localStorage errors
    }
  };

  const handleStartOver = () => {
    setIsSuccess(false);
    setSuccessResumeId(null);
    setGeneratedHtml('');
    setProfileData(INITIAL_PROFILE_DATA);
    setHasData(false);
    clearLocalPersistence();
    analytics.trackEvent('start_new_profile');
  };

  const computeProfileStrength = (p: ProfileData) => {
    let score = 0;
    // Target job title is important
    if (p.targetJobTitle && p.targetJobTitle.trim()) score += 20;
    // skills weight up to 20
    const skillsScore = Math.min(1, (p.skills?.length || 0) / 5) * 20;
    score += skillsScore;
    // experience bullets weight up to 30
    const totalBullets = (p.experience || []).reduce((acc, e) => acc + (e.bullets ? e.bullets.length : 0), 0);
    const expBulletsScore = Math.min(1, totalBullets / 6) * 30;
    score += expBulletsScore;
    
    const totalExperienceEntries = p.experience ? p.experience.filter(e => e.company && e.duration && e.title).length : 0;
    const expEntriesScore = Math.min(1, totalExperienceEntries / 3) * 15;
    score += expEntriesScore;
    
    // about/facts bullets weight up to 10
    const aboutBulletsCount = (p.aboutBullets || []).length;
    const aboutScore = Math.min(1, aboutBulletsCount / 2) * 10;
    score += aboutScore;
  
    // Avatar, languages, certifications, education contribute small boosts
    if (p.avatarUrl && p.avatarUrl.length > 0) score += 5;
    
    const languagesScore = Math.min(1, (p.languages?.length || 0) / 2) * 5;
    score += languagesScore;
    
    const certScore = Math.min(1, (p.certifications?.length || 0)) * 5;
    score += certScore;
    
    const eduScore = (p.education && p.education.length > 0) ? 5 : 0;
    score += eduScore;
    
    // Courses provide a small additional boost to readiness
    const courseScore = Math.min(1, (p.courses?.length || 0) / 2) * 3;
    score += courseScore;
    
    // ensure total is bounded
    return Math.round(Math.max(0, Math.min(100, score)));
  };

  const profileStrength = computeProfileStrength(profileData);
  React.useEffect(() => {
    // Track site visit once on first load
    try {
      analytics.trackEvent('site_visit', { path: typeof window !== 'undefined' ? window.location.pathname : '/' });
    } catch (err) {
      // ignore
    }
  }, []);

  const { showError } = useNotification();

  const handleDownloadFinal = async () => {
    if (!successResumeId) return;
    setIsDownloadingFinal(true);
  
    try {
      analytics.trackEvent('download_final_started', { resumeId: successResumeId });
      await downloadFromApi(`/api/download?resumeId=${successResumeId}`, 'Resume_Final.pdf');
      // Show feedback modal after download finishes
      setShowFeedbackModal(true);
      analytics.trackEvent('download_final_completed', { resumeId: successResumeId });
    } catch (err: any) {
      console.error(err);
      if (err instanceof Error && 'status' in err && (err as any).status === 403) {
        // Translate and show friendly message
        showError(t('errors.paymentVerification'));
      } else {
        showError(t('errors.downloadFailed'));
      }
    } finally {
      setIsDownloadingFinal(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) await processFile(file);
  };

  const processFile = async (file: File) => {
    setIsParsing(true);
    setParseError(null);
    try {
      // Clear persisted drafts/cache when the user uploads a resume so the
      // parsed data becomes the authoritative source and we don't carry over
      // stale preview/cached suggestions from prior sessions.
      clearLocalPersistence();

      const data = await parseResume(file);
      setProfileData(data);
      setHasData(true);
      analytics.trackEvent('resume_uploaded', { fileName: file.name, fileSize: file.size, fieldsParsed: Object.keys(data || {}).length });
    } catch (err: any) {
      console.error(err);
      setParseError(err.message || "Failed to parse resume.");
      setHasData(true); 
      analytics.trackEvent('resume_upload_failed', { error: err?.message || 'unknown', fileName: file.name });
    } finally {
      setIsParsing(false);
    }
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    analytics.trackEvent('generate_resume_start', { language });
    try {
      const response = await fetch('/api/generate-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: profileData, userInstructions: refinementPrompt, seed }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate resume');
      }

      const { html } = await response.json();
      setGeneratedHtml(html);
      setRefinementPrompt(''); 
      setShowPreviewModal(true);
      analytics.trackEvent('open_preview', { language });
      analytics.trackEvent('generate_resume_complete', { language, htmlLength: html?.length || 0 });
    } catch (err) {
      alert("Failed to generate resume. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRefine = async () => {
    if (!refinementPrompt.trim()) return;
    setIsGenerating(true);
    analytics.trackEvent('refine_resume_start', { language });
    try {
      const response = await fetch('/api/generate-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: profileData, userInstructions: refinementPrompt, seed }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate resume');
      }

      const { html } = await response.json();
      setGeneratedHtml(html);
      setRefinementPrompt('');
        analytics.trackEvent('refine_resume_complete', { language, htmlLength: html?.length || 0 });
      // Keep modal open
      if (isMobile) {
        setActiveMobileTab('preview');
      }
      analytics.trackEvent('open_preview', { language });
    } catch (err) {
      alert("Failed to refine resume.");
    } finally {
      setIsGenerating(false);
    }
  };

  const [showFeedbackModal, setShowFeedbackModal] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2">
            <div className="bg-primary text-white p-1.5 rounded">
              <FileText size={24} />
            </div>
            <h1 className="text-xl font-bold text-gray-900">EasyResume</h1>
          </a>
        </div>
      </header>

      {/* Marketing hero section */}
      <div className={`transition-all duration-700 ease-in-out overflow-hidden ${hasData || isSuccess ? 'max-h-0 opacity-0' : 'max-h-[1200px] opacity-100'}`}>
      <section className="bg-gradient-to-r from-sky-50 to-indigo-50 border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16 flex flex-col lg:flex-row items-center gap-10">
          {/* Left column: copy + CTAs */}
          <div className="w-full lg:w-1/2 space-y-6">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 leading-tight">
              {t('hero.title')}
              <span className="text-primary">{t('hero.titleHighlight')}</span>.
            </h1>
            <p className="text-lg text-gray-600 max-w-xl">
              {t('hero.subtitle')}
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-primary hover:bg-primary-dark text-white font-semibold shadow-md shadow-primary/30 transition"
                onClick={() => {
                  document.getElementById('resume-builder')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                {t('hero.createResume')}
              </button>
              <button
                type="button"
                className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-white border border-gray-200 text-gray-900 font-semibold hover:bg-gray-50 shadow-sm transition"
                onClick={() => {
                  document.getElementById('resume-upload')?.click();
                  document.getElementById('analyzing-section')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                {t('hero.uploadResume')}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
              <div className="flex items-center gap-2">
                <span className="h-5 w-5 rounded-full bg-emerald-500 flex items-center justify-center text-white text-[10px] font-bold">
                  ★
                </span>
                <span>{t('hero.trustedBy')}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 px-2 items-center justify-center rounded-full bg-sky-100 text-sky-700 text-[11px] font-semibold">
                  {t('hero.realTimeFeedback')}
                </span>
              </div>
            </div>
          </div>

          {/* Right column: visual mock of resume / AI features */}
          <div className="w-full lg:w-1/2 flex justify-center">
            <div className="relative w-full max-w-md">
              {/* Main resume card */}
              <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-6 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-gray-500">Maya Lopez</p>
                    <p className="text-xs text-gray-400">Product Manager</p>
                  </div>
                  <div className="h-12 w-12 rounded-full overflow-hidden bg-gradient-to-tr from-sky-400 to-indigo-500 flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/maya.png"
                      alt="Profile avatar for Maya Lopez"
                      className="h-12 w-12 object-cover"
                    />
                  </div>
                </div>

                <div className="space-y-2 text-xs text-gray-500">
                  <p className="font-semibold text-gray-700">Summary</p>
                  <p>
                    Strategic product leader with 7+ years of experience shipping B2B SaaS products.
                    Proven track record of driving adoption and revenue through data-driven roadmaps.
                  </p>
                </div>

                <div className="space-y-2 text-xs text-gray-500">
                  <p className="font-semibold text-gray-700">Experience</p>
                  <ul className="space-y-1 list-disc list-inside">
                    <li>Led 3 cross-functional squads to ship features used by 50k+ users.</li>
                    <li>Improved activation by 24% through onboarding experiments.</li>
                  </ul>
                </div>
              </div>

              {/* Resume strength badge */}
              <div className="absolute -top-4 -left-4 bg-white rounded-2xl shadow-lg border border-emerald-100 px-4 py-2 flex items-center gap-3">
                <div className="flex items-center justify-center h-9 w-9 rounded-full bg-emerald-100 text-emerald-600 text-sm font-bold">
                  Pro
                </div>
                <div className="text-xs">
                  <p className="font-semibold text-gray-800">{t('hero.resumeStrength')}</p>
                  <p className="text-gray-500">{t('hero.resumeStrengthText')}</p>
                </div>
              </div>

              {/* Highlighted feature badge */}
              <div className="absolute top-1/2 -right-4 translate-y-[-50%] bg-indigo-600 text-white text-xs font-semibold rounded-full px-4 py-2 shadow-lg">
                {t('hero.tailoredToRole')}
              </div>

              {/* AI coach pill */}
              <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-white rounded-full shadow-lg border border-gray-100 px-4 py-2 flex items-center gap-2 text-xs text-gray-600">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                  AI
                </span>
                <span>{t('hero.askAi')}</span>
              </div>
            </div>
          </div>
        </div>
      </section>
      </div>

  <main id="resume-builder" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Floating readiness meter so it stays visible while scrolling */}
        {hasData && !isSuccess && (
          <>
            {/* Persistent bottom readiness bar visible across all viewport sizes */}
            <div className="fixed inset-x-0 bottom-0 z-50">
              <div className="max-w-7xl mx-auto px-4">
                <div className="bg-white p-3 rounded-t-lg border-t shadow-lg">
                  <ReadinessMeter score={profileStrength} />
                </div>
              </div>
            </div>
          </>
        )}
        
        {/* Success View */}
        {isSuccess ? (
          <div id="payment-success" className="max-w-4xl mx-auto mt-8 animate-fade-in px-1 sm:px-0">
            <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-green-100 flex flex-col lg:flex-row">
              {/* Left: preview (stacks on mobile) */}
              <div className="w-full lg:w-1/2 bg-green-50 p-6 sm:p-8 text-center border-b lg:border-b-0 lg:border-r border-green-100 flex flex-col justify-center items-center gap-4">
                <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
                  <CheckCircle size={40} />
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1">{t('success.title')}</h2>
                <p className="text-gray-600 text-base sm:text-lg max-w-md mx-auto">
                  {t('success.subtitle')}
                </p>
              </div>

              {/* Right: preview + actions (stacks under on mobile) */}
              <div className="w-full lg:w-1/2 p-4 sm:p-6 lg:p-8 flex flex-col gap-4">
                {/* Preview Area */}
                <div className="flex-1 bg-gray-100 rounded-xl p-3 sm:p-4 border shadow-inner min-h-[260px] sm:min-h-[320px] flex items-center justify-center overflow-hidden relative">
                   {generatedHtml ? (
                     <div className="w-full h-full overflow-y-auto max-h-[360px] sm:max-h-[480px] scrollbar-thin">
                        <div className="transform origin-top-left scale-[0.55] sm:scale-[0.6] w-[190%] sm:w-[200%]">
                           <div dangerouslySetInnerHTML={{ __html: generatedHtml }} className="bg-white shadow-lg min-h-[297mm] w-[210mm]" />
                        </div>
                     </div>
                   ) : (
                     isFetchingPreview ? (
                       <div className="text-gray-400 flex flex-col items-center">
                         <Loader2 className="animate-spin mb-2" />
                         <p>{t('preview.downloading')}</p>
                       </div>
                     ) : (
                       <div className="text-gray-400 flex flex-col items-center">
                         <FileText size={48} className="mb-2" />
                         <p>{t('success.previewNotAvailable')}</p>
                       </div>
                     )
                   )}
                </div>

                {/* Actions */}
                <div className="w-full flex flex-col gap-3 justify-center mt-4">
                  <button 
                    id="download-final-app"
                    data-source="app-success"
                    onClick={handleDownloadFinal}
                    disabled={isDownloadingFinal || isFetchingPreview}
                    aria-busy={isDownloadingFinal || isFetchingPreview}
                    className="w-full bg-primary text-white py-3 sm:py-4 px-4 sm:px-6 rounded-xl font-bold text-base sm:text-lg hover:bg-primary-dark shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all flex items-center justify-center gap-2 sm:gap-3 disabled:opacity-70"
                  >
                    {isDownloadingFinal ? (
                      <>
                        <Loader2 className="animate-spin" />
                        <span>{t('success.downloadingPdf')}</span>
                      </>
                    ) : (
                      <>
                        <Download size={22} className="sm:h-6 sm:w-6" /> {t('success.downloadPdf')}
                      </>
                    )}
                  </button>
                  
                  <button 
                    onClick={handleStartOver}
                    className="w-full bg-white text-gray-700 border border-gray-300 py-3 px-4 sm:px-6 rounded-xl font-medium hover:bg-gray-50 hover:text-gray-900 transition-colors flex items-center justify-center gap-2"
                  >
                    <Sparkles size={18} /> {t('success.createNew')}
                  </button>
                  <p className="text-[11px] sm:text-xs text-center text-gray-400 mt-1">
                    {t('success.resetWarning')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
        {/* Step 1: Upload */}
        {!hasData && (
          <div id="analyzing-section" className="max-w-2xl mx-auto mt-16 text-center">
            <h2 className="text-3xl font-extrabold text-gray-900 mb-4">{t('upload.title')}</h2>
            <p className="text-gray-600 mb-10 text-lg">{t('upload.subtitle')}</p>
            
            <div 
              className={`border-2 border-dashed rounded-xl p-12 flex flex-col items-center justify-center text-center transition-all cursor-pointer ${isParsing ? 'bg-gray-50 border-primary opacity-50 cursor-wait' : 'border-gray-300 hover:border-primary hover:bg-white bg-gray-50/50'}`}
              onDragOver={(e) => e.preventDefault()}
              onDrop={!isParsing ? handleDrop : undefined}
              onClick={() => !isParsing && fileInputRef.current?.click()}
            >
               {isParsing ? (
            <div className="animate-pulse flex flex-col items-center">
              <Sparkles size={48} className="text-primary mb-4" />
              <h3 className="text-xl font-semibold text-gray-800">{t('upload.analyzingTitle')}</h3>
              <p className="text-gray-500">{t('upload.analyzingSubtitle')}</p>
            </div>
               ) : (
                 <>
                    <UploadCloud size={64} className="text-gray-400 mb-6" />
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">{t('upload.uploadTitle')}</h3>
                    <p className="text-gray-500 mb-8 max-w-sm mx-auto">{t('upload.uploadSubtitle')}</p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                      <button className="bg-primary text-white px-8 py-3 rounded-full font-medium hover:bg-primary-dark transition-colors shadow-sm text-lg">
                        {t('upload.selectPdf')}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowRoleModal(true);
                        }}
                        className="px-8 py-3 rounded-full font-medium border border-gray-300 text-gray-700 bg-white hover:bg-gray-50 transition-colors shadow-sm text-lg"
                      >
                        {t('upload.startScratch')}
                      </button>
                    </div>
                 </>
          )}
          <input id="resume-upload" data-testid="resume-upload-input" ref={fileInputRef} type="file" className="hidden" accept=".pdf" onChange={handleFileSelect} disabled={isParsing} />
            </div>
            
            {parseError && (
               <div className="mt-6 p-4 bg-red-50 text-red-700 rounded-lg text-sm text-left flex gap-3 items-start border border-red-100">
                  <AlertCircle size={20} className="shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">{t('upload.parsingIssue')}</p>
                    <p>{parseError}</p>
                    <p className="mt-1 opacity-80">{t('upload.parsingIssueSubtitle')}</p>
                  </div>
               </div>
            )}
            
            <div className="mt-8 text-sm text-gray-400 flex justify-center gap-8">
               <span className="flex items-center gap-2"><FileType size={16}/> {t('upload.supportsPdf')}</span>
               <span className="flex items-center gap-2"><Sparkles size={16}/> {t('upload.poweredBy')}</span>
            </div>
          </div>
        )}

        {/* Step 2: Edit profile details */}
        {hasData && !isSuccess && (
          <div className="max-w-5xl mx-auto">
            <div className="flex flex-col h-full bg-white rounded-xl shadow-sm border overflow-hidden">
              <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
                {/* ReadinessMeter moved to a single persistent bottom bar across all viewports */}
                <ProfileEditor
                  data={profileData}
                  onChange={(d) => {
                    // Avoid no-op updates that only change object identity which
                    // can trigger nested update loops when children re-sync props
                    // back to the parent. Use a content equality guard here.
                    try {
                      const prevStr = JSON.stringify(profileData || {});
                      const nextStr = JSON.stringify(d || {});
                      if (prevStr === nextStr) return;
                    } catch (e) {
                      // If serialization fails for some reason, fall back to
                      // setting state normally (safer than swallowing real updates).
                    }
                    setProfileData(d);
                  }}
                  initialStep={initialEditorStep ?? null}
                  onInitialStepConsumed={() => setInitialEditorStep(null)}
                />
              </div>
              <div className="p-4 border-t bg-gray-50 z-10 flex flex-col sm:flex-row items-center justify-between gap-4">
                <p className="text-sm text-gray-500 text-center sm:text-left">
                  {t('editor.generatePreview')}
                </p>
                <div className="relative">
                  {/* Tooltip / hint when disabled due to low readiness */}
                  <button 
                    onClick={handleGenerate}
                    disabled={isGenerating || profileStrength < 70}
                    onMouseEnter={() => { if (!isGenerating && profileStrength < 70) setShowGenerateHint(true); }}
                    onMouseLeave={() => setShowGenerateHint(false)}
                    onFocus={() => { if (!isGenerating && profileStrength < 70) setShowGenerateHint(true); }}
                    onBlur={() => setShowGenerateHint(false)}
                    onTouchStart={() => {
                      if (!isGenerating && profileStrength < 70) {
                        setShowGenerateHint(true);
                        window.setTimeout(() => setShowGenerateHint(false), 3000);
                      }
                    }}
                    className={`w-full sm:w-auto ${profileStrength >= 70 ? 'bg-primary text-white hover:bg-primary-dark shadow-lg motion-safe:animate-pulse' : 'bg-gray-200 text-gray-500'} px-6 py-3 rounded-lg font-bold text-lg transform hover:-translate-y-0.5 transition-all flex justify-center items-center gap-2 disabled:opacity-70 disabled:cursor-wait`}
                  >
                    {isGenerating ? loadingMessages[loadingMessageIndex] : <><Sparkles size={20}/> {t('profileEditor.revamp.generateCTA')}</>}
                  </button>

                  {showGenerateHint && profileStrength < 70 && !isGenerating && (
                    <div role="tooltip" className="absolute left-1/2 transform -translate-x-1/2 -translate-y-full mb-2 w-64 bg-black text-white text-sm rounded px-3 py-2 shadow-lg z-50">
                      <div>{(() => {
                        // Compute suggestion text
                        try {
                          const { getTopReadinessSuggestion } = require('./lib/readiness');
                          const s = getTopReadinessSuggestion(profileData);
                          if (s && s.key && s.key !== 'none') {
                            const suggestion = t(`profileEditor.revamp.hint.${s.key === 'experienceBullets' ? 'addExperienceBullets' : s.key === 'experienceEntries' ? 'addExperienceEntries' : s.key === 'targetJobTitle' ? 'addTargetJobTitle' : s.key === 'skills' ? 'addSkills' : s.key === 'about' ? 'addAbout' : s.key === 'avatar' ? 'addAvatar' : s.key === 'languages' ? 'addLanguages' : s.key === 'certifications' ? 'addCertifications' : s.key === 'education' ? 'addEducation' : s.key === 'courses' ? 'addCourses' : ''}`);
                            const template = t('profileEditor.revamp.hint.generateNotReady');
                            return template.replace('{suggestion}', suggestion || '');
                          }
                          return t('profileEditor.revamp.readiness.basic');
                        } catch (e) {
                          return t('profileEditor.revamp.readiness.basic');
                        }
                      })()}</div>
                    </div>
                  )}
                </div>
                {/* {profileStrength < 70 && <p className="text-xs text-gray-500">{t('profileEditor.revamp.readiness.basic')}</p>} */}
              </div>
            </div>
          </div>
        )}
        </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-gray-500">
          <span>© {new Date().getFullYear()} {t('footer.rights')}</span>
          <span>
            {t('footer.needHelp')} {' '}
            <a href="mailto:support@easyresume.app" className="text-primary hover:text-primary-dark font-medium">
              support@easyresume.app
            </a>
          </span>
        </div>
      </footer>

      {/* Full Screen Preview Modal */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6 transition-opacity duration-300 animate-fade-in">
           <div className="bg-white rounded-2xl shadow-2xl w-[90vw] h-[90vh] flex flex-col overflow-hidden relative ring-1 ring-white/10">
              
              {/* Modal Header */}
              <div className="flex justify-between items-center px-6 py-4 border-b bg-white z-20">
                 <div className="flex items-center gap-3">
                   <div className="bg-linkedin text-white p-1.5 rounded-md shadow-sm">
                      <FileText size={20} />
                   </div>
                   <h2 className="text-xl font-bold text-gray-800">{t('preview.title')}</h2>
                 </div>
                 <button 
                   onClick={() => setShowPreviewModal(false)}
                   className="text-gray-400 hover:text-gray-800 hover:bg-gray-100 p-2 rounded-full transition-colors"
                 >
                   <X size={28} />
                 </button>
              </div>

          {/* Modal Body */}
          <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
            {isMobile ? (
              <>
                {/* Mobile Tabs Content */}
                <div className="flex-1 overflow-hidden relative flex flex-col">
                  {activeMobileTab === 'preview' ? (
                    <>
                      <div className="flex-1 bg-slate-100 overflow-auto p-2 flex justify-center items-start">
                         <div className="w-full max-w-[640px] flex flex-col">
                            <ResumePreview htmlContent={generatedHtml} hideHeader={true} isPreviewLoading={isFetchingPreview} />
                         </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 bg-white flex flex-col overflow-hidden">
                      {/* Refinement Content for Mobile */}
                      <div className="p-4 border-b bg-gray-50/50">
                         <h3 className="font-bold text-gray-800 flex items-center gap-2 text-lg">
                            <Sparkles size={20} className="text-amber-500 fill-amber-500" /> 
                            {t('preview.aiRefinement')}
                         </h3>
                         <p className="text-sm text-gray-500 mt-1">
                           {t('preview.aiRefinementSubtitle')}
                         </p>
                      </div>
                      <div className="flex-1 p-4 overflow-y-auto bg-gray-50/30">
                          <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 text-sm text-blue-800">
                            <strong>{t('preview.tip')}</strong> {t('preview.tipText')} <em>{t('preview.tipExample')}</em>.
                          </div>
                      </div>
                      <div className="p-4 border-t bg-white">
                         <label className="block text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">{t('preview.refinementPrompt')}</label>
                         <div className="relative">
                           <textarea 
                              value={refinementPrompt}
                              onChange={(e) => {
                                const v = e.target.value;
                                setRefinementPrompt((prev) => (prev === v ? prev : v));
                              }}
                              placeholder={t('preview.placeholder')}
                              className="w-full border-gray-300 rounded-xl p-3 pr-12 text-sm focus:ring-2 focus:ring-linkedin focus:border-linkedin shadow-sm resize-none h-32 border outline-none"
                              onKeyDown={(e) => {
                                 if(e.key === 'Enter' && !e.shiftKey) {
                                   e.preventDefault();
                                   handleRefine();
                                 }
                              }}
                           />
                           <button 
                             onClick={handleRefine}
                             disabled={isGenerating || !refinementPrompt}
                             className="absolute bottom-3 right-3 bg-primary text-white p-2 rounded-lg hover:bg-primary-dark disabled:opacity-50 transition-colors shadow-sm"
                           >
                              {isGenerating ? <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"/> : <Send size={18} />}
                           </button>
                         </div>
                      </div>
                    </div>
                  )}
                </div>
                
                {/* Mobile Tab Bar */}
                <div className="flex border-t bg-white shrink-0">
                  <button 
                    onClick={() => setActiveMobileTab('preview')}
                    className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 ${activeMobileTab === 'preview' ? 'text-primary border-t-2 border-primary bg-primary/5' : 'text-gray-500 hover:bg-gray-50'}`}
                  >
                    <FileText size={18} /> {t('preview.mobileTabPreview')}
                  </button>
                  <button 
                    onClick={() => setActiveMobileTab('refine')}
                    className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 ${activeMobileTab === 'refine' ? 'text-primary border-t-2 border-primary bg-primary/5' : 'text-gray-500 hover:bg-gray-50'}`}
                  >
                    <Sparkles size={18} /> {t('preview.mobileTabRefine')}
                  </button>
                </div>
              </>
            ) : (
              <>
                 {/* Desktop Layout (Existing) */}
                 {/* Preview Pane */}
                 <div className="flex-1 bg-slate-100 overflow-y-auto p-4 lg:p-10 flex justify-center items-start relative">
                     {/* Using the ResumePreview component without its internal header */}
                     <div className="w-full flex flex-col">
                        <ResumePreview htmlContent={generatedHtml} hideHeader={true} isPreviewLoading={isFetchingPreview} />
                     </div>
                 </div>
                 
                 {/* Sidebar Refinement */}
                 <div className="w-full lg:w-96 bg-white border-l flex flex-col shadow-[0_0_20px_rgba(0,0,0,0.05)] z-10 shrink-0">
                    <div className="p-6 border-b bg-gray-50/50">
                       <h3 className="font-bold text-gray-800 flex items-center gap-2 text-lg">
                          <Sparkles size={20} className="text-amber-500 fill-amber-500" /> 
                          {t('preview.aiRefinement')}
                       </h3>
                       <p className="text-sm text-gray-500 mt-1 leading-relaxed">
                         {t('preview.aiRefinementSubtitle')}
                       </p>
                    </div>
                    
                    <div className="flex-1 p-6 flex flex-col gap-4 overflow-y-auto bg-gray-50/30">
                        {/* Chat History / Suggestions could go here */}
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 text-sm text-blue-800">
                  <strong>{t('preview.tip')}</strong> {t('preview.tipText')} <em>{t('preview.tipExampleDesktop')}</em>.
                </div>
                    </div>

                    <div className="p-4 border-t bg-white">
                       <label className="block text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">{t('preview.refinementPrompt')}</label>
                       <div className="relative">
                         <textarea 
                           value={refinementPrompt}
                           onChange={(e) => {
                            const v = e.target.value;
                            setRefinementPrompt((prev) => (prev === v ? prev : v));
                           }}
                            placeholder={t('preview.placeholderDesktop')}
                            className="w-full border-gray-300 rounded-xl p-4 pr-12 text-sm focus:ring-2 focus:ring-linkedin focus:border-linkedin shadow-sm resize-none h-32 border outline-none transition-all"
                            onKeyDown={(e) => {
                               if(e.key === 'Enter' && !e.shiftKey) {
                                 e.preventDefault();
                                 handleRefine();
                               }
                            }}
                         />
                 <button 
                   onClick={handleRefine}
                   disabled={isGenerating || !refinementPrompt}
                   className="absolute bottom-3 right-3 bg-primary text-white p-2 rounded-lg hover:bg-primary-dark disabled:opacity-50 transition-colors shadow-sm"
                 >
                            {isGenerating ? <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"/> : <Send size={18} />}
                         </button>
                       </div>
                       <div className="text-center mt-3">
                          <span className="text-xs text-gray-400 font-mono">{t('preview.seed')} {seed}</span>
                       </div>
                    </div>
                 </div>
              </>
            )}
          </div>           </div>
        </div>
      )}

      {/* Role Modal for 'Start from scratch' */}
      <RoleModal open={showRoleModal} onClose={() => setShowRoleModal(false)} onSubmit={(title) => {
        // Reset any persisted draft/cache when starting a brand new resume
      // from scratch so stale data doesn't leak into the new flow.
      clearLocalPersistence();
      setProfileData((p) => ({ ...p, targetJobTitle: title, role: p.role || title }));
      setHasData(true);
      // Jump to Basics (step 0) when user submits target job (press Enter should act like Next)
      setInitialEditorStep(0);
      }} />

  {/* Feedback Modal shown after final download */}
  <FeedbackModal visible={showFeedbackModal} onClose={() => setShowFeedbackModal(false)} resumeId={successResumeId} userId={successUserId} />

      <style>{`
        .animate-fade-in {
          animation: fadeIn 0.3s ease-out forwards;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.98); }
          to { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
};

function App({ initialLanguage }: { initialLanguage?: 'en' | 'pt' }) {
  return (
    <LanguageProvider initialLanguage={initialLanguage}>
      <NotificationProvider>
        <MainApp initialLanguage={initialLanguage} />
      </NotificationProvider>
    </LanguageProvider>
  );
}

export default App;