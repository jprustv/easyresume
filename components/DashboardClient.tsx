"use client";

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { FileText, Plus, Pencil, Trash2, Loader2, LogIn, ArrowLeft, Download, Link2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import AuthModal from '../components/AuthModal';
import PreviewModal from '../components/PreviewModal';
import type { MobileTab } from '../components/PreviewModal';
import FeedbackModal from '../components/FeedbackModal';
import ShareModal from '../components/ShareModal';
import { useMobileLayout } from '../hooks/useMobileLayout';
import type { AtsScoreData } from '../hooks/useResumeGeneration';
import { useCoverLetterGeneration } from '../hooks/useCoverLetterGeneration';
import type { ResumeEntry } from '../lib/resumeManager';
import type { ProfileData } from '../types';
import { INITIAL_PROFILE_DATA } from '../types';
import analytics from '../lib/analytics';

export default function DashboardClient() {
  const { user, loading: authLoading, tier, refreshSubscription, applySubscriptionData } = useAuth();
  const { t, language } = useLanguage();
  const { showError, showSuccess } = useNotification();
  const isMobile = useMobileLayout();

  const [resumes, setResumes] = useState<ResumeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // ── Inline preview state ──────────────────────────────────────
  const [showPreview, setShowPreview] = useState(false);
  const [openResumeId, setOpenResumeId] = useState<string | null>(null);
  const [previewHtml, setPreviewHtml] = useState('');
  const [previewProfile, setPreviewProfile] = useState<ProfileData>(INITIAL_PROFILE_DATA);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [atsScore, setAtsScore] = useState<AtsScoreData | null>(null);
  const [atsScoreLoading, setAtsScoreLoading] = useState(false);
  const [activeMobileTab, setActiveMobileTab] = useState<MobileTab>('preview');
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackResumeId, setFeedbackResumeId] = useState<string | null>(null);
  const [previewTemplateId, setPreviewTemplateId] = useState('modern');

  // ── Share state ────────────────────────────────────────────────
  const [shareResumeId, setShareResumeId] = useState<string | null>(null);
  const [shareResumeName, setShareResumeName] = useState('');
  const [shareResumeToken, setShareResumeToken] = useState<string | null>(null);
  const [shareResumeEnabled, setShareResumeEnabled] = useState<boolean | null>(null);

  // ── Dedup guards ──────────────────────────────────────────────
  const resumesFetchedRef = useRef(false);
  const verifyRunRef = useRef(false);

  // ── Cover letter hook ─────────────────────────────────────────
  const {
    coverLetterHtml,
    coverLetterContent,
    isCoverLetterGenerating,
    handleGenerateCoverLetter,
    resetLoaded,
  } = useCoverLetterGeneration({
    savedResumeId: openResumeId,
    profileData: previewProfile,
    templateId: previewTemplateId,
  });

  const fetchResumes = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch('/api/resumes');
      if (!res.ok) throw new Error('Failed to load resumes');
      const data = await res.json();
      setResumes(data.resumes ?? []);
    } catch (err: any) {
      showError(err.message ?? 'Failed to load resumes');
    } finally {
      setLoading(false);
    }
  }, [user, showError]);

  useEffect(() => {
    if (!authLoading && user && !resumesFetchedRef.current) {
      resumesFetchedRef.current = true;
      fetchResumes();
    }
    if (!authLoading && !user) setLoading(false);
  }, [authLoading, user, fetchResumes]);

  // ── Verify subscription after returning from Stripe Checkout ──
  useEffect(() => {
    if (authLoading || !user) return;
    if (verifyRunRef.current) return;

    const params = new URLSearchParams(window.location.search);
    const success = params.get('subscription_success');
    const sessionId = params.get('session_id');
    if (success !== 'true') return;

    verifyRunRef.current = true;

    // Clean up URL immediately
    window.history.replaceState({}, '', window.location.pathname);

    // PIX flow: no session_id — webhook already upserted subscription
    if (!sessionId) {
      refreshSubscription();
      showSuccess(t('dashboard.subscriptionActivated'));
      analytics.trackEvent('subscription_success', { source: 'pix' });
      return;
    }

    (async () => {
      try {
        const res = await fetch('/api/subscription/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId }),
        });
        if (res.ok) {
          const data = await res.json();
          // Apply the verify response directly — no extra /api/subscription call
          applySubscriptionData(data);
          showSuccess(t('dashboard.subscriptionActivated'));

          // Track Google Ads conversion
          try {
            const storedGclid = typeof window !== 'undefined' ? localStorage.getItem('gclid') : null;
            const conversionValue = language === 'pt' ? 24.99 : 4.99;
            const conversionCurrency = language === 'pt' ? 'BRL' : 'USD';
            const convId = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || '';
            const convLabel = process.env.NEXT_PUBLIC_GOOGLE_ADS_LABEL || 'CONVERSION_LABEL_PLACEHOLDER';
            const sendTo = convId ? `${convId}/${convLabel}` : `AW-${convLabel}`;
            const transactionId = sessionId || storedGclid || undefined;
            analytics.trackConversion({ send_to: sendTo, value: conversionValue, currency: conversionCurrency, transaction_id: transactionId });
            analytics.trackEvent('subscription_success', { source: 'dashboard', session_id: sessionId });
          } catch (err) { console.warn('Dashboard conversion tracking failed', err); }
        } else {
          // Webhook may still process it — refresh after a short delay
          setTimeout(() => refreshSubscription(), 3000);
        }
      } catch {
        setTimeout(() => refreshSubscription(), 3000);
      }
    })();
  }, [authLoading, user, applySubscriptionData, refreshSubscription, showSuccess, t, language]);

  const handleRename = async (resumeId: string) => {
    if (!editName.trim()) return;
    try {
      const res = await fetch(`/api/resumes/${resumeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName.trim() }),
      });
      if (!res.ok) throw new Error('Rename failed');
      setEditingId(null);
      await fetchResumes();
    } catch (err: any) {
      showError(err.message);
    }
  };

  const handleDelete = async (resumeId: string) => {
    setDeletingId(resumeId);
    analytics.trackEvent('resume_deleted', { resume_id: resumeId });
    try {
      const res = await fetch(`/api/resumes/${resumeId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      await fetchResumes();
    } catch (err: any) {
      showError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString(undefined, {
        year: 'numeric', month: 'short', day: 'numeric',
      });
    } catch { return dateStr; }
  };

  // ── Inline preview functions ───────────────────────────────────

  /** Fire AI ATS scoring in background and cache result */
  const triggerAiScoring = useCallback(async (profile: ProfileData, resumeId: string, html?: string) => {
    setAtsScoreLoading(true);
    try {
      const payload: Record<string, unknown> = { profile, language };
      if (html) payload.html = html;
      const res = await fetch('/api/ats-score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        setAtsScore(data as AtsScoreData);
        // Cache in DB
        fetch(`/api/resumes/${resumeId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ats_score: data }),
        }).catch(() => { /* silent */ });
      }
    } catch (_err) { /* silent */ }
    finally { setAtsScoreLoading(false); }
  }, [language]);

  const handleOpen = useCallback(async (resume: ResumeEntry) => {
    setShowPreview(true);
    setPreviewLoading(true);
    setActiveMobileTab('preview');
    setOpenResumeId(resume.id);
    setAtsScore(null);
    setAtsScoreLoading(false);
    analytics.trackEvent('resume_opened', { resume_id: resume.id });

    try {
      const res = await fetch(`/api/resumes/${resume.id}`);
      if (!res.ok) throw new Error('Failed to load resume');
      const { resume: full } = await res.json();

      setPreviewHtml(full.html_content || '');
      const profile = (full.profile_data || INITIAL_PROFILE_DATA) as ProfileData;
      setPreviewProfile(profile);
      setPreviewTemplateId(full.template_id || 'modern');

      // Load cached ATS score, or fire AI scoring in background
      if (full.ats_score && full.ats_score.score != null) {
        setAtsScore(full.ats_score as AtsScoreData);
      } else {
        triggerAiScoring(profile, resume.id, full.html_content || undefined);
      }
    } catch (err: any) {
      showError(err.message || 'Failed to load resume');
      setShowPreview(false);
    } finally {
      setPreviewLoading(false);
    }
  }, [showError, triggerAiScoring]);

  const handleRefineInDashboard = useCallback(async (instruction: string) => {
    if (!instruction.trim() || !openResumeId) return;
    setIsRefining(true);
    try {
      const res = await fetch('/api/generate-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: previewProfile,
          userInstructions: instruction,
          seed: 42,
          templateId: previewTemplateId,
        }),
      });
      if (!res.ok) throw new Error('Refinement failed');
      const { html } = await res.json();
      setPreviewHtml(html);
      if (isMobile) setActiveMobileTab('preview');

      // Save updated HTML
      await fetch('/api/resumes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeId: openResumeId,
          htmlContent: html,
          profileData: previewProfile,
          templateId: previewTemplateId,
        }),
      });

      // Re-score with AI in background (old score stays visible)
      triggerAiScoring(previewProfile, openResumeId, html);
    } catch (err: any) {
      showError(err.message || 'Refinement failed');
    } finally {
      setIsRefining(false);
    }
  }, [openResumeId, previewProfile, previewTemplateId, isMobile, showError, triggerAiScoring]);

  const handleTailorInDashboard = useCallback(async (jobDescription: string) => {
    if (!jobDescription.trim() || !openResumeId) return;
    setIsRefining(true);
    try {
      const res = await fetch('/api/generate-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          data: previewProfile,
          jobDescription,
          seed: 42,
          templateId: previewTemplateId,
        }),
      });
      if (!res.ok) throw new Error('Tailoring failed');
      const { html } = await res.json();
      setPreviewHtml(html);
      if (isMobile) setActiveMobileTab('preview');

      // Save updated HTML
      await fetch('/api/resumes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeId: openResumeId,
          htmlContent: html,
          profileData: previewProfile,
          templateId: previewTemplateId,
        }),
      });

      // Re-score with AI in background with job description context
      triggerAiScoring(previewProfile, openResumeId, html);
    } catch (err: any) {
      showError(err.message || 'Tailoring failed');
    } finally {
      setIsRefining(false);
    }
  }, [openResumeId, previewProfile, previewTemplateId, isMobile, showError, triggerAiScoring]);

  const handleClosePreview = useCallback(() => {
    setShowPreview(false);
    setOpenResumeId(null);
    setPreviewHtml('');
    setAtsScore(null);
    setAtsScoreLoading(false);
    resetLoaded();
    // Refresh list in case resume was updated
    fetchResumes();
  }, [fetchResumes, resetLoaded]);

  // ── Not authenticated ──────────────────────────────────────────

  if (!authLoading && !user) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white border-b sticky top-0 z-40">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <a href="/" className="flex items-center gap-2">
              <div className="bg-primary text-white p-1.5 rounded"><FileText size={24} /></div>
              <h1 className="text-xl font-bold text-gray-900">EasyResume</h1>
            </a>
          </div>
        </header>
        <div className="flex flex-col items-center justify-center py-32 px-4 text-center">
          <LogIn size={48} className="text-gray-300 mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 mb-2">{t('dashboard.signInRequired')}</h2>
          <p className="text-gray-500 mb-6 max-w-md">{t('dashboard.signInDescription')}</p>
          <button
            onClick={() => setShowAuthModal(true)}
            className="bg-primary text-white px-6 py-2.5 rounded-lg font-semibold hover:bg-primary-dark transition-colors"
          >
            {t('auth.signIn')}
          </button>
        </div>
        <AuthModal open={showAuthModal} onClose={() => setShowAuthModal(false)} />
      </div>
    );
  }

  // ── Loading ────────────────────────────────────────────────────

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-primary" />
      </div>
    );
  }

  // ── Authenticated dashboard ────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2">
            <div className="bg-primary text-white p-1.5 rounded"><FileText size={24} /></div>
            <h1 className="text-xl font-bold text-gray-900">EasyResume</h1>
          </a>
          <div className="flex items-center gap-3">
            <a
              href="/"
              className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1"
            >
              <ArrowLeft size={14} />
              {t('dashboard.backToEditor')}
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
            <span className="text-sm text-gray-400 hidden sm:inline">{user?.email}</span>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{t('dashboard.title')}</h2>
            <p className="text-gray-500 text-sm mt-1">{t('dashboard.subtitle')}</p>
          </div>
          <a
            href="/"
            className="bg-primary text-white px-4 py-2 rounded-lg font-medium hover:bg-primary-dark transition-colors flex items-center gap-2 text-sm"
          >
            <Plus size={16} />
            {t('dashboard.newResume')}
          </a>
        </div>

        {resumes.length === 0 ? (
          <div className="text-center py-20">
            <FileText size={48} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-700 mb-2">{t('dashboard.empty')}</h3>
            <p className="text-gray-500 text-sm mb-6">{t('dashboard.emptyHint')}</p>
            <a
              href="/"
              className="bg-primary text-white px-5 py-2 rounded-lg font-medium hover:bg-primary-dark transition-colors inline-flex items-center gap-2"
            >
              <Plus size={16} />
              {t('dashboard.createFirst')}
            </a>
          </div>
        ) : (
          <div className="flex flex-col gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {resumes.map((r) => (
              <div
                key={r.id}
                className="bg-white rounded-xl border shadow-sm p-5 hover:shadow-md transition-shadow group"
              >
                {/* Name / edit */}
                {editingId === r.id ? (
                  <form
                    onSubmit={(e) => { e.preventDefault(); handleRename(r.id); }}
                    className="flex items-center gap-2 mb-3"
                  >
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="flex-1 border rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-primary outline-none"
                      autoFocus
                      maxLength={100}
                    />
                    <button type="submit" className="text-primary text-sm font-medium">{t('dashboard.save')}</button>
                    <button type="button" onClick={() => setEditingId(null)} className="text-gray-400 text-sm">{t('dashboard.cancel')}</button>
                  </form>
                ) : (
                  <h3 className="font-semibold text-gray-800 mb-1 truncate">{r.name}</h3>
                )}

                <p className="text-xs text-gray-400 mb-4">
                  {t('dashboard.lastUpdated')} {formatDate(r.updated_at || r.created_at)}
                  {r.status === 'paid' && (
                    <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-green-100 text-green-700">{t('dashboard.paidBadge')}</span>
                  )}
                </p>

                {/* Actions — always visible on mobile, hover-reveal on desktop */}
                <div className="flex items-center gap-2 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                  {r.status === 'paid' ? (
                    <a
                      href={`/?resumeId=${r.id}`}
                      className="text-green-600 text-sm font-medium hover:underline flex items-center gap-1"
                    >
                      <Download size={14} />
                      {t('dashboard.open')}
                    </a>
                  ) : (
                    <button
                      onClick={() => handleOpen(r)}
                      className="text-primary text-sm font-medium hover:underline"
                    >
                      {t('dashboard.open')}
                    </button>
                  )}
                  <button
                    onClick={() => { setEditingId(r.id); setEditName(r.name); }}
                    className="ml-auto p-1.5 text-gray-400 hover:text-gray-600 rounded hover:bg-gray-100"
                    title={t('dashboard.rename')}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => {
                      setShareResumeId(r.id);
                      setShareResumeName(r.name);
                      setShareResumeToken(r.share_token ?? null);
                      setShareResumeEnabled(r.share_enabled ?? null);
                    }}
                    className="p-1.5 text-gray-400 hover:text-primary rounded hover:bg-blue-50"
                    title={t('share.button')}
                  >
                    <Link2 size={14} />
                  </button>
                  <button
                    onClick={() => handleDelete(r.id)}
                    disabled={deletingId === r.id}
                    className="p-1.5 text-gray-400 hover:text-red-500 rounded hover:bg-red-50 disabled:opacity-50"
                    title={t('dashboard.delete')}
                  >
                    {deletingId === r.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Inline Preview Modal */}
      <PreviewModal
        open={showPreview}
        onClose={handleClosePreview}
        generatedHtml={previewHtml}
        isFetchingPreview={previewLoading}
        isGenerating={isRefining}
        onRefine={handleRefineInDashboard}
        seed={42}
        isMobile={isMobile}
        activeMobileTab={activeMobileTab}
        onMobileTabChange={setActiveMobileTab}
        atsScore={atsScore}
        atsScoreLoading={atsScoreLoading}
        onTailor={handleTailorInDashboard}
        userTier={tier}
        onUpgrade={() => { window.location.href = '/pricing'; }}
        templateId={previewTemplateId}
        coverLetterHtml={coverLetterHtml}
        isCoverLetterGenerating={isCoverLetterGenerating}
        onGenerateCoverLetter={handleGenerateCoverLetter}
        coverLetterContent={coverLetterContent}
        onShare={openResumeId ? () => {
          const resume = resumes.find((r) => r.id === openResumeId);
          if (resume) {
            setShareResumeId(resume.id);
            setShareResumeName(resume.name);
            setShareResumeToken(resume.share_token ?? null);
            setShareResumeEnabled(resume.share_enabled ?? null);
          }
        } : undefined}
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

      {shareResumeId && (
        <ShareModal
          open={!!shareResumeId}
          onClose={() => setShareResumeId(null)}
          resumeId={shareResumeId}
          resumeName={shareResumeName}
          initialShareToken={shareResumeToken}
          initialShareEnabled={shareResumeEnabled}
          onShareDisabled={() => {
            setResumes((prev) => prev.map((r) =>
              r.id === shareResumeId ? { ...r, share_enabled: false, share_token: null } : r,
            ));
          }}
        />
      )}

      <FeedbackModal
        visible={showFeedbackModal}
        onClose={() => setShowFeedbackModal(false)}
        resumeId={feedbackResumeId ?? openResumeId}
        userId={user?.id ?? null}
      />
    </div>
  );
}
