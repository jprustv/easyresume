"use client";

import React, { useState, useCallback } from 'react';
import * as Sentry from '@sentry/nextjs';
import { FileText, Sparkles } from 'lucide-react';
import { parseResume } from './services/resumeService';
import { ProfileData, INITIAL_PROFILE_DATA } from './types';
import ProfileEditor from './components/ProfileEditor';
import RoleModal from './components/profile-editor/RoleModal';
import ReadinessMeter from './components/profile-editor/ReadinessMeter';

import LandingHero from './components/LandingHero';
import SocialProof from './components/SocialProof';
import BeforeAfter from './components/BeforeAfter';
import ProcessSteps from './components/ProcessSteps';
import TemplateGallery from './components/TemplateGallery';
import UploadStep from './components/UploadStep';
import SuccessView from './components/SuccessView';
import PreviewModal from './components/PreviewModal';
import type { MobileTab } from './components/PreviewModal';
import FeedbackModal from './components/FeedbackModal';
import AuthModal from './components/AuthModal';

import { LanguageProvider, useLanguage } from './contexts/LanguageContext';
import { NotificationProvider, useNotification } from './contexts/NotificationContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';

import { useMobileLayout } from './hooks/useMobileLayout';
import { useResumeGeneration } from './hooks/useResumeGeneration';
import { useCoverLetterGeneration } from './hooks/useCoverLetterGeneration';

import downloadFromApi from './lib/download';
import analytics from './lib/analytics';

// ---------------------------------------------------------------------------
// MainApp - orchestrates all views & subcomponents
// ---------------------------------------------------------------------------

const MainApp: React.FC<{ initialLanguage?: 'en' | 'pt' }> = ({ initialLanguage }) => {
  const { t, language } = useLanguage();
  const { showError } = useNotification();
  const isMobile = useMobileLayout();
  const { user, loading: authLoading, signOut, tier } = useAuth();

  // --------------- Profile state ---------------
  const [profileData, setProfileData] = useState<ProfileData>(INITIAL_PROFILE_DATA);

  // --------------- View state ---------------
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [hasData, setHasData] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [initialEditorStep, setInitialEditorStep] = useState<number | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showGenerateHint, setShowGenerateHint] = useState(false);
  const [successResumeId, setSuccessResumeId] = useState<string | null>(null);
  const [successUserId, setSuccessUserId] = useState<string | null>(null);
  const [isDownloadingFinal, setIsDownloadingFinal] = useState(false);
  const [isFetchingPreview, setIsFetchingPreview] = useState(false);
  const [activeMobileTab, setActiveMobileTab] = useState<MobileTab>('preview');
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackResumeId, setFeedbackResumeId] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('modern');

  // --------------- Resume generation (hook) ---------------
  const {
    isGenerating,
    generatedHtml,
    setGeneratedHtml,
    seed,
    handleGenerate: rawGenerate,
    handleRefine: rawRefine,
    handleTailor: rawTailor,
    atsScore,
    setAtsScore,
    atsScoreLoading,
    savedResumeId,
  } = useResumeGeneration({
    profileData,
    templateId: selectedTemplateId,
    onHtmlGenerated: () => {
      setShowPreviewModal(true);
      analytics.trackEvent('open_preview', { language });
    },
  });

  const {
    coverLetterHtml,
    coverLetterContent,
    isCoverLetterGenerating,
    handleGenerateCoverLetter,
  } = useCoverLetterGeneration({
    savedResumeId,
    profileData,
    templateId: selectedTemplateId,
  });

  const handleRefine = useCallback(async (instruction: string) => {
    await rawRefine(instruction);
    if (isMobile) setActiveMobileTab('preview');
    analytics.trackEvent('open_preview', { language });
  }, [rawRefine, isMobile, language]);

  const handleTailor = useCallback(async (jobDescription: string) => {
    await rawTailor(jobDescription);
    if (isMobile) setActiveMobileTab('preview');
  }, [rawTailor, isMobile]);

  // --------------- Loading messages for generate button ---------------
  const loadingMessages = React.useMemo(
    () => [t('editor.generating'), t('editor.polishing'), t('editor.teaching'), t('editor.liningUp')],
    [t],
  );
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);
  React.useEffect(() => {
    if (!isGenerating) { setLoadingMessageIndex(0); return; }
    const interval = setInterval(() => setLoadingMessageIndex((prev) => (prev + 1) % loadingMessages.length), 3000);
    return () => clearInterval(interval);
  }, [isGenerating, loadingMessages.length]);

  // --------------- Analytics: gclid capture + payment success redirect ---------------
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const gclid = params.get('gclid');
    try { if (gclid && typeof window !== 'undefined') localStorage.setItem('gclid', gclid); } catch (_e) { /* ignore */ }

    const paymentSuccess = params.get('subscription_success');
    const resumeId = params.get('resumeId');
    const userId = params.get('userId');

    if (paymentSuccess === 'true' && resumeId) {
      window.history.replaceState({}, '', window.location.pathname);

      // Fetch resume preview
      (async () => {
        setIsFetchingPreview(true);
        try {
          const previewResp = await fetch(`/api/preview?resumeId=${resumeId}`);
          if (previewResp.ok) {
            const body = await previewResp.json();
            if (body?.html) { setGeneratedHtml(body.html); } else {
              const saved = localStorage.getItem('resumegen_html');
              if (saved) setGeneratedHtml(saved);
            }
          } else {
            const saved = localStorage.getItem('resumegen_html');
            if (saved) setGeneratedHtml(saved);
          }
        } catch (_err) {
          const saved = localStorage.getItem('resumegen_html');
          if (saved) setGeneratedHtml(saved);
        } finally { setIsFetchingPreview(false); }
      })();

      setIsSuccess(true);

      // Track Google Ads conversion
      (async () => {
        try {
          const storedGclid = typeof window !== 'undefined' ? localStorage.getItem('gclid') : null;
          const conversionValue = language === 'pt' ? 24.99 : 4.99;
          const conversionCurrency = language === 'pt' ? 'BRL' : 'USD';
          const convId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || process.env.GOOGLE_ADS_CONVERSION_ID || '';
          const convLabel = process.env.NEXT_PUBLIC_GOOGLE_ADS_LABEL || 'CONVERSION_LABEL_PLACEHOLDER';
          const sendTo = convId ? `${convId}/${convLabel}` : `AW-${convLabel}`;
          const transactionId = resumeId || storedGclid || undefined;

          analytics.trackConversion({ send_to: sendTo, value: conversionValue, currency: conversionCurrency, transaction_id: transactionId });

          if (!transactionId) {
            try { Sentry.captureMessage('Conversion fired without transaction_id (resumeId)', 'warning'); } catch (_e) { /* ignore */ }
          }
        } catch (err) { console.warn('Failed to send client-side Google Ads conversion', err); }
      })();

      setSuccessResumeId(resumeId);
      setSuccessUserId(userId || null);

      setTimeout(() => {
        document.getElementById('payment-success')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 300);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // --------------- Load saved resume from dashboard (via ?resumeId=...) ---------------
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const resumeId = params.get('resumeId');
    const subscriptionSuccess = params.get('subscription_success');

    // Only handle dashboard reopen (not subscription success which is handled above)
    if (resumeId && subscriptionSuccess !== 'true') {
      window.history.replaceState({}, '', window.location.pathname);
      (async () => {
        setIsFetchingPreview(true);
        try {
          const res = await fetch(`/api/resumes/${resumeId}`);
          if (res.ok) {
            const { resume } = await res.json();
            if (resume?.profile_data) {
              setProfileData(resume.profile_data as ProfileData);
              setHasData(true);
            }
            if (resume?.html_content) {
              setGeneratedHtml(resume.html_content);
              setShowPreviewModal(true);
            }
            // Load cached ATS score
            if (resume?.ats_score && resume.ats_score.score != null) {
              setAtsScore(resume.ats_score);
            }
          }
        } catch (_err) {
          console.warn('Failed to load saved resume:', _err);
        } finally {
          setIsFetchingPreview(false);
        }
      })();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Track site visit once
  React.useEffect(() => {
    try { analytics.trackEvent('site_visit', { path: typeof window !== 'undefined' ? window.location.pathname : '/' }); } catch (_e) { /* ignore */ }
  }, []);

  // --------------- Helpers ---------------

  const clearLocalPersistence = () => {
    try {
      localStorage.removeItem('exampleBulletsCache');
      localStorage.removeItem('resumegen_html');
      localStorage.removeItem('resumegen_uid');
      localStorage.removeItem('usedSuggestions');
    } catch (_e) { /* ignore */ }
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
    if (p.targetJobTitle?.trim()) score += 20;
    score += Math.min(1, (p.skills?.length || 0) / 5) * 20;
    const totalBullets = (p.experience || []).reduce((acc, e) => acc + (e.bullets?.length || 0), 0);
    score += Math.min(1, totalBullets / 6) * 30;
    const totalEntries = p.experience?.filter(e => e.company && e.duration && e.title).length || 0;
    score += Math.min(1, totalEntries / 3) * 15;
    score += Math.min(1, (p.aboutBullets?.length || 0) / 2) * 10;
    if (p.avatarUrl?.length) score += 5;
    score += Math.min(1, (p.languages?.length || 0) / 2) * 5;
    score += Math.min(1, (p.certifications?.length || 0)) * 5;
    if (p.education?.length) score += 5;
    score += Math.min(1, (p.courses?.length || 0) / 2) * 3;
    return Math.round(Math.max(0, Math.min(100, score)));
  };

  const profileStrength = computeProfileStrength(profileData);

  // --------------- File handling ---------------

  const processFile = async (file: File) => {
    setIsParsing(true);
    setParseError(null);
    try {
      clearLocalPersistence();
      const data = await parseResume(file);
      setProfileData(data);
      setHasData(true);
      analytics.trackEvent('resume_uploaded', { fileName: file.name, fileSize: file.size, fieldsParsed: Object.keys(data || {}).length });
    } catch (err: any) {
      console.error(err);
      setParseError(err.message || 'Failed to parse resume.');
      setHasData(true);
      analytics.trackEvent('resume_upload_failed', { error: err?.message || 'unknown', fileName: file.name });
    } finally { setIsParsing(false); }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await processFile(file);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) await processFile(file);
  };

  // --------------- Download final PDF ---------------

  const handleDownloadFinal = async () => {
    if (!successResumeId) return;
    setIsDownloadingFinal(true);
    try {
      analytics.trackEvent('download_final_started', { resumeId: successResumeId });
      await downloadFromApi(`/api/download?resumeId=${successResumeId}`, 'Resume_Final.pdf');
      // Show feedback modal only on first-ever download
      try {
        if (!localStorage.getItem('feedbackShown')) {
          localStorage.setItem('feedbackShown', 'true');
          setShowFeedbackModal(true);
        }
      } catch { /* localStorage unavailable */ }
      analytics.trackEvent('download_final_completed', { resumeId: successResumeId });
    } catch (err: any) {
      console.error(err);
      if (err instanceof Error && 'status' in err && (err as any).status === 403) {
        showError(t('errors.paymentVerification'));
      } else {
        showError(t('errors.downloadFailed'));
      }
    } finally { setIsDownloadingFinal(false); }
  };

  // --------------- Readiness hint ---------------

  const renderReadinessHint = () => {
    try {
      const { getTopReadinessSuggestion } = require('./lib/readiness');
      const s = getTopReadinessSuggestion(profileData);
      if (s?.key && s.key !== 'none') {
        const keyMap: Record<string, string> = {
          experienceBullets: 'addExperienceBullets',
          experienceEntries: 'addExperienceEntries',
          targetJobTitle: 'addTargetJobTitle',
          skills: 'addSkills',
          about: 'addAbout',
          avatar: 'addAvatar',
          languages: 'addLanguages',
          certifications: 'addCertifications',
          education: 'addEducation',
          courses: 'addCourses',
        };
        const suggestion = t(`profileEditor.revamp.hint.${keyMap[s.key] || ''}`);
        const template = t('profileEditor.revamp.hint.generateNotReady');
        return template.replace('{suggestion}', suggestion || '');
      }
      return t('profileEditor.revamp.readiness.basic');
    } catch (_e) {
      return t('profileEditor.revamp.readiness.basic');
    }
  };

  // ===================================================================
  // RENDER
  // ===================================================================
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
          {/* Auth button */}
          <div className="flex items-center gap-3">
            {authLoading ? null : user ? (
              <div className="flex items-center gap-3">
                <a
                  href="/dashboard"
                  className="text-sm font-medium text-primary hover:text-primary-dark transition-colors"
                >
                  {t('dashboard.myResumes')}
                </a>
                <a
                  href="/subscription"
                  className="text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors hidden sm:inline"
                >
                  {t('subscription.title')}
                </a>
                {tier === 'pro' && (
                  <a href="/subscription" className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-400 text-amber-900 shadow-sm hover:bg-amber-500 transition-colors">
                    Pro
                  </a>
                )}
                <span className="text-sm text-gray-600 hidden sm:inline">{user.email}</span>
                <button
                  onClick={() => signOut()}
                  className="text-sm text-gray-500 hover:text-gray-700 px-3 py-1.5 rounded-lg border hover:bg-gray-50 transition-colors"
                >
                  {t('auth.signOut')}
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="text-sm font-medium text-gray-700 px-4 py-1.5 rounded-lg border hover:bg-gray-50 transition-colors"
              >
                {t('auth.signIn')}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Marketing hero */}
      <LandingHero
        visible={!hasData && !isSuccess}
        onCreateClick={() => document.getElementById('resume-builder')?.scrollIntoView({ behavior: 'smooth' })}
        onUploadClick={() => {
          document.getElementById('resume-upload')?.click();
          document.getElementById('analyzing-section')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      {/* Social proof */}
      <SocialProof visible={!hasData && !isSuccess} />

      {/* Before → After transformation */}
      <BeforeAfter visible={!hasData && !isSuccess} />

      {/* 3-step process */}
      <ProcessSteps visible={!hasData && !isSuccess} />

      {/* CTA banner */}
      {!hasData && !isSuccess && (
        <section className="py-16 bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">{t('landing.cta.title')}</h2>
            <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">{t('landing.cta.subtitle')}</p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a
                href="/pricing"
                className="px-8 py-3 bg-primary text-white font-semibold rounded-lg hover:bg-primary-dark transition-colors shadow-md"
              >
                {t('landing.cta.seePlans')}
              </a>
              <button
                onClick={() => document.getElementById('resume-builder')?.scrollIntoView({ behavior: 'smooth' })}
                className="px-8 py-3 border-2 border-primary text-primary font-semibold rounded-lg hover:bg-primary/5 transition-colors"
              >
                {t('landing.cta.tryFree')}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Template gallery – rendered outside LandingHero so it's not clipped by overflow-hidden */}
      {!hasData && !isSuccess && (
        <TemplateGallery
          onSelectTemplate={(id) => {
            setSelectedTemplateId(id);
            document.getElementById('resume-builder')?.scrollIntoView({ behavior: 'smooth' });
          }}
          selectedTemplateId={selectedTemplateId}
          onUpgrade={() => { window.location.href = '/pricing'; }}
        />
      )}

      <main id="resume-builder" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Readiness bar */}
        {hasData && !isSuccess && (
          <div className="fixed inset-x-0 bottom-0 z-50">
            <div className="max-w-7xl mx-auto px-4">
              <div className="bg-white p-3 rounded-t-lg border-t shadow-lg">
                <ReadinessMeter score={profileStrength} />
              </div>
            </div>
          </div>
        )}

        {isSuccess ? (
          <SuccessView
            generatedHtml={generatedHtml}
            isFetchingPreview={isFetchingPreview}
            isDownloadingFinal={isDownloadingFinal}
            onDownload={handleDownloadFinal}
            onStartOver={handleStartOver}
          />
        ) : (
          <>
            {/* Step 1: Upload */}
            {!hasData && (
              <UploadStep
                isParsing={isParsing}
                parseError={parseError}
                onFileSelect={handleFileSelect}
                onDrop={handleDrop}
                onStartScratch={() => setShowRoleModal(true)}
              />
            )}

            {/* Step 2: Edit profile */}
            {hasData && !isSuccess && (
              <div className="max-w-5xl mx-auto">
                <div className="flex flex-col h-full bg-white rounded-xl shadow-sm border overflow-hidden">
                  <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
                    <ProfileEditor
                      data={profileData}
                      onChange={(d) => {
                        try {
                          if (JSON.stringify(profileData) === JSON.stringify(d)) return;
                        } catch (_e) { /* ignore */ }
                        setProfileData(d);
                      }}
                      initialStep={initialEditorStep ?? null}
                      onInitialStepConsumed={() => setInitialEditorStep(null)}
                      selectedTemplateId={selectedTemplateId}
                      onSelectTemplate={setSelectedTemplateId}
                      onUpgrade={() => { window.location.href = '/pricing'; }}
                    />
                  </div>
                  <div className="p-4 border-t bg-gray-50 z-10 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <p className="text-sm text-gray-500 text-center sm:text-left">
                      {t('editor.generatePreview')}
                    </p>
                    <div className="relative">
                      <button
                        onClick={rawGenerate}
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
                        {isGenerating ? loadingMessages[loadingMessageIndex] : <><Sparkles size={20} /> {t('profileEditor.revamp.generateCTA')}</>}
                      </button>

                      {showGenerateHint && profileStrength < 70 && !isGenerating && (
                        <div role="tooltip" className="absolute left-1/2 transform -translate-x-1/2 -translate-y-full mb-2 w-64 bg-black text-white text-sm rounded px-3 py-2 shadow-lg z-50">
                          <div>{renderReadinessHint()}</div>
                        </div>
                      )}
                    </div>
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
          <span>&copy; {new Date().getFullYear()} {t('footer.rights')}</span>
          <span>
            {t('footer.needHelp')}{' '}
            <a href="mailto:support@easyresume.app" className="text-primary hover:text-primary-dark font-medium">
              support@easyresume.app
            </a>
          </span>
        </div>
      </footer>

      {/* Preview Modal */}
      <PreviewModal
        open={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
        generatedHtml={generatedHtml}
        isFetchingPreview={isFetchingPreview}
        isGenerating={isGenerating}
        onRefine={handleRefine}
        seed={seed}
        isMobile={isMobile}
        activeMobileTab={activeMobileTab}
        onMobileTabChange={setActiveMobileTab}
        atsScore={atsScore}
        atsScoreLoading={atsScoreLoading}
        savedResumeId={savedResumeId}
        templateId={selectedTemplateId}
        onTailor={handleTailor}
        userTier={tier}
        onUpgrade={() => { /* navigate to pricing or open auth modal */ }}
        coverLetterHtml={coverLetterHtml}
        isCoverLetterGenerating={isCoverLetterGenerating}
        onGenerateCoverLetter={handleGenerateCoverLetter}
        coverLetterContent={coverLetterContent}
        onDownloadComplete={(resumeId) => {
          try {
            if (!localStorage.getItem('feedbackShown')) {
              localStorage.setItem('feedbackShown', 'true');
              setFeedbackResumeId(resumeId);
              setShowFeedbackModal(true);
            }
          } catch { /* localStorage unavailable */ }
        }}
      />

      {/* Role Modal for 'Start from scratch' */}
      <RoleModal
        open={showRoleModal}
        onClose={() => setShowRoleModal(false)}
        onSubmit={(title) => {
          clearLocalPersistence();
          setProfileData((p) => ({ ...p, targetJobTitle: title, role: p.role || title }));
          setHasData(true);
          setInitialEditorStep(0);
        }}
      />

      {/* Feedback Modal shown after final download */}
      <FeedbackModal
        visible={showFeedbackModal}
        onClose={() => setShowFeedbackModal(false)}
        resumeId={feedbackResumeId ?? successResumeId}
        userId={user?.id ?? successUserId}
      />

      {/* Auth Modal */}
      <AuthModal open={showAuthModal} onClose={() => setShowAuthModal(false)} />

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

// ---------------------------------------------------------------------------
// App - wraps MainApp with providers
// ---------------------------------------------------------------------------

function App({ initialLanguage }: { initialLanguage?: 'en' | 'pt' }) {
  return (
    <LanguageProvider initialLanguage={initialLanguage}>
      <NotificationProvider>
        <AuthProvider>
          <MainApp initialLanguage={initialLanguage} />
        </AuthProvider>
      </NotificationProvider>
    </LanguageProvider>
  );
}

export default App;
