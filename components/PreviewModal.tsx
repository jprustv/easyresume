"use client";

import React, { useState, useEffect, useRef } from 'react';
import { FileText, Sparkles, X, ChevronDown, Shield, Loader2, Briefcase, Lock, CheckCircle, Mail } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { FEATURE_QUICK_ACTIONS, FEATURE_JOB_TAILORING } from '../lib/featureFlags';
import ResumePreview from './ResumePreview';
import AtsScoreBadge from './AtsScoreBadge';
import type { AtsScoreData } from '../hooks/useResumeGeneration';
import type { UserTier, CoverLetterContent } from '../types';

export type MobileTab = 'preview' | 'refine' | 'ats' | 'tailor' | 'coverLetter';

interface PreviewModalProps {
  open: boolean;
  onClose: () => void;
  generatedHtml: string;
  isFetchingPreview: boolean;
  isGenerating: boolean;
  onRefine: (instruction: string) => void;
  seed: number;
  isMobile: boolean;
  activeMobileTab: MobileTab;
  onMobileTabChange: (tab: MobileTab) => void;
  atsScore?: AtsScoreData | null;
  atsScoreLoading?: boolean;
  /** Existing resume ID in the database (used for checkout to avoid duplicate entries) */
  savedResumeId?: string | null;
  /** Job tailoring callback (Pro-only) */
  onTailor?: (jobDescription: string) => void;
  /** Current user subscription tier */
  userTier?: UserTier;
  /** Callback to trigger upgrade flow */
  onUpgrade?: () => void;
  /** Template ID for the current resume */
  templateId?: string;
  /** Called after a successful PDF download inside the preview, with the resumeId */
  onDownloadComplete?: (resumeId: string) => void;
  /** Cover letter HTML to display when toggling */
  coverLetterHtml?: string;
  /** Whether cover letter is currently being generated */
  isCoverLetterGenerating?: boolean;
  /** Callback to generate a cover letter */
  onGenerateCoverLetter?: (opts: { jobDescription?: string; companyName?: string; hiringManagerName?: string }) => Promise<boolean>;
  /** Cover letter content (structured data) */
  coverLetterContent?: CoverLetterContent | null;
}

type SidebarSection = 'ats' | 'refine';

/**
 * Full-screen preview modal with embedded refinement sidebar.
 * Supports mobile tab layout and desktop split-pane layout.
 * Sidebar uses an accordion: ATS Score (collapsed) | AI Suggestions (expanded).
 * Suggestions are quick-action chips derived from ATS analysis.
 */
const PreviewModal: React.FC<PreviewModalProps> = ({
  open,
  onClose,
  generatedHtml,
  isFetchingPreview,
  isGenerating,
  onRefine,
  seed,
  isMobile,
  activeMobileTab,
  onMobileTabChange,
  atsScore,
  atsScoreLoading,
  savedResumeId,
  onTailor,
  userTier,
  onUpgrade,
  templateId,
  onDownloadComplete,
  coverLetterHtml,
  isCoverLetterGenerating,
  onGenerateCoverLetter,
  coverLetterContent,
}) => {
  const { t } = useLanguage();
  const [expandedSection, setExpandedSection] = useState<SidebarSection>(FEATURE_QUICK_ACTIONS ? 'refine' : 'ats');
  const [previewView, setPreviewView] = useState<'resume' | 'coverLetter'>('resume');
  const [clCompanyName, setClCompanyName] = useState('');
  const [clHiringManager, setClHiringManager] = useState('');
  const [clJobDescription, setClJobDescription] = useState('');
  const [showCoverLetterForm, setShowCoverLetterForm] = useState(false);
  const [coverLetterGenerated, setCoverLetterGenerated] = useState(false);
  const [tailorJobDescription, setTailorJobDescription] = useState('');
  const [showTailorInput, setShowTailorInput] = useState(false);
  const [tailorSuccess, setTailorSuccess] = useState(false);
  const tailorPendingRef = useRef(false);

  // Detect when tailoring finishes (isGenerating goes false while tailor was pending)
  useEffect(() => {
    if (!isGenerating && tailorPendingRef.current) {
      tailorPendingRef.current = false;
      setTailorSuccess(true);
    }
  }, [isGenerating]);

  if (!open) return null;

  const toggleSection = (section: SidebarSection) => {
    setExpandedSection(prev => prev === section ? (section === 'ats' ? 'refine' : 'ats') : section);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full overflow-hidden">
      {/* ── ATS Score Section ─────────────────────────────────── */}
      <div className={`border-b transition-all ${expandedSection === 'ats' ? 'flex-1 flex flex-col overflow-hidden' : ''}`}>
        {/* ATS Header — always visible (collapsed view) */}
        <button
          onClick={() => toggleSection('ats')}
          className="w-full flex items-center gap-3 p-4 hover:bg-gray-50 transition-colors text-left"
        >
          {/* Inline mini-badge when collapsed & score available */}
          <AtsScoreBadge score={atsScore ?? null} loading={atsScoreLoading ?? false} inline />
          <ChevronDown
            size={16}
            className={`ml-auto text-gray-400 transition-transform flex-shrink-0 ${expandedSection === 'ats' ? 'rotate-180' : ''}`}
          />
        </button>

        {/* ATS Expanded content */}
        {expandedSection === 'ats' && (
          <div className="flex-1 overflow-y-auto px-4 pb-4">
            <AtsScoreBadge score={atsScore ?? null} loading={atsScoreLoading ?? false} expanded />
          </div>
        )}
      </div>

      {/* ── Job Tailoring Section (feature-gated, Pro-only) ── */}
      {FEATURE_JOB_TAILORING && (
      <div className="border-b">
        {tailorSuccess ? (
          <div className="p-4 space-y-3">
            <h3 className="font-bold text-gray-800 flex items-center gap-2 text-base">
              <CheckCircle size={18} className="text-green-500" />
              {t('preview.tailorButton')}
            </h3>
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <p className="text-sm text-green-800">{t('preview.tailorSuccess')}</p>
            </div>
            <button
              onClick={() => {
                setTailorSuccess(false);
                setTailorJobDescription('');
                setShowTailorInput(false);
              }}
              className="text-sm text-indigo-600 hover:text-indigo-800 font-medium transition-colors"
            >
              {t('preview.tailorAnother')}
            </button>
          </div>
        ) : !showTailorInput ? (
          <div
            role="button"
            tabIndex={0}
            onClick={() => {
              if (userTier !== 'pro') return;
              setShowTailorInput(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (userTier !== 'pro') return;
                setShowTailorInput(true);
              }
            }}
            className="w-full text-left p-4 hover:bg-gray-50 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-gray-800 flex items-center gap-2 text-base">
                  <Briefcase size={18} className="text-indigo-500" />
                  {t('preview.tailorButton')}
                </h3>
              </div>
              {userTier !== 'pro' && (
                <Lock size={16} className="text-amber-500 flex-shrink-0" />
              )}
            </div>
            {userTier !== 'pro' && (
              <div className="mt-2">
                <p className="text-xs text-gray-500">{t('preview.tailorUpgrade')}</p>
                <button
                  onClick={(e) => { e.stopPropagation(); onUpgrade?.(); }}
                  className="mt-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-md transition-colors"
                >
                  {t('preview.tailorUpgradeButton')}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="p-4 space-y-3">
            <h3 className="font-bold text-gray-800 flex items-center gap-2 text-base">
              <Briefcase size={18} className="text-indigo-500" />
              {t('preview.tailorButton')}
            </h3>
            <textarea
              value={tailorJobDescription}
              onChange={(e) => setTailorJobDescription(e.target.value)}
              placeholder={t('preview.tailorPlaceholder')}
              className="w-full h-32 p-3 text-sm border rounded-lg resize-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              disabled={isGenerating}
            />
            <div className="flex gap-2">
              <button
                onClick={() => {
                  if (tailorJobDescription.trim() && onTailor) {
                    tailorPendingRef.current = true;
                    onTailor(tailorJobDescription);
                  }
                }}
                disabled={isGenerating || !tailorJobDescription.trim()}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isGenerating ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    {t('preview.tailorLoading')}
                  </>
                ) : (
                  t('preview.tailorSubmit')
                )}
              </button>
              <button
                onClick={() => setShowTailorInput(false)}
                disabled={isGenerating}
                className="px-3 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-100 transition-colors disabled:opacity-50"
              >
                ✕
              </button>
            </div>
          </div>
        )}
      </div>
      )}

      {/* ── Cover Letter Section (Pro-only) ──────────────────── */}
      <div className="border-b">
        {coverLetterGenerated && coverLetterHtml ? (
          <div className="p-4 space-y-3">
            <h3 className="font-bold text-gray-800 flex items-center gap-2 text-base">
              <CheckCircle size={18} className="text-green-500" />
              {t('coverLetter.title')}
            </h3>
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <p className="text-sm text-green-800">{t('coverLetter.success')}</p>
            </div>
            <button
              onClick={() => {
                setCoverLetterGenerated(false);
                setShowCoverLetterForm(true);
              }}
              className="text-sm text-indigo-600 hover:text-indigo-800 font-medium transition-colors"
            >
              {t('coverLetter.regenerate')}
            </button>
          </div>
        ) : !showCoverLetterForm ? (
          <div
            role="button"
            tabIndex={0}
            onClick={() => {
              if (userTier !== 'pro') return;
              setShowCoverLetterForm(true);
              // Pre-fill job description from tailor if available
              if (tailorJobDescription && !clJobDescription) {
                setClJobDescription(tailorJobDescription);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (userTier !== 'pro') return;
                setShowCoverLetterForm(true);
                if (tailorJobDescription && !clJobDescription) {
                  setClJobDescription(tailorJobDescription);
                }
              }
            }}
            className="w-full text-left p-4 hover:bg-gray-50 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-gray-800 flex items-center gap-2 text-base">
                  <Mail size={18} className="text-indigo-500" />
                  {t('coverLetter.title')}
                </h3>
              </div>
              {userTier !== 'pro' && (
                <Lock size={16} className="text-amber-500 flex-shrink-0" />
              )}
            </div>
            {userTier !== 'pro' && (
              <div className="mt-2">
                <p className="text-xs text-gray-500">{t('coverLetter.proUpgrade')}</p>
                <button
                  onClick={(e) => { e.stopPropagation(); onUpgrade?.(); }}
                  className="mt-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-md transition-colors"
                >
                  {t('coverLetter.proUpgradeButton')}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="p-4 space-y-3">
            <h3 className="font-bold text-gray-800 flex items-center gap-2 text-base">
              <Mail size={18} className="text-indigo-500" />
              {t('coverLetter.title')}
            </h3>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">{t('coverLetter.companyName')}</label>
              <input
                type="text"
                value={clCompanyName}
                onChange={(e) => setClCompanyName(e.target.value)}
                placeholder={t('coverLetter.companyNamePlaceholder')}
                className="w-full p-2 text-sm border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                disabled={isCoverLetterGenerating}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">{t('coverLetter.hiringManager')}</label>
              <input
                type="text"
                value={clHiringManager}
                onChange={(e) => setClHiringManager(e.target.value)}
                placeholder={t('coverLetter.hiringManagerPlaceholder')}
                className="w-full p-2 text-sm border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                disabled={isCoverLetterGenerating}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">{t('coverLetter.jobDescription')}</label>
              <textarea
                value={clJobDescription}
                onChange={(e) => setClJobDescription(e.target.value)}
                placeholder={t('coverLetter.jobDescriptionPlaceholder')}
                className="w-full h-24 p-2 text-sm border rounded-lg resize-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                disabled={isCoverLetterGenerating}
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  if (onGenerateCoverLetter) {
                    const success = await onGenerateCoverLetter({
                      jobDescription: clJobDescription || undefined,
                      companyName: clCompanyName || undefined,
                      hiringManagerName: clHiringManager || undefined,
                    });
                    if (success) {
                      setCoverLetterGenerated(true);
                      setPreviewView('coverLetter');
                    }
                  }
                }}
                disabled={isCoverLetterGenerating}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isCoverLetterGenerating ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    {t('coverLetter.generating')}
                  </>
                ) : (
                  t('coverLetter.generate')
                )}
              </button>
              <button
                onClick={() => setShowCoverLetterForm(false)}
                disabled={isCoverLetterGenerating}
                className="px-3 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-100 transition-colors disabled:opacity-50"
              >
                ✕
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── AI Suggestions Section (feature-gated) ──────────── */}
      {FEATURE_QUICK_ACTIONS && (
      <div className={`transition-all ${expandedSection === 'refine' ? 'flex-1 flex flex-col overflow-hidden' : ''}`}>
        {/* Suggestions Header — always visible */}
        <button
          onClick={() => toggleSection('refine')}
          className="w-full text-left p-4 hover:bg-gray-50 transition-colors"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-gray-800 flex items-center gap-2 text-base">
                <Sparkles size={18} className="text-amber-500 fill-amber-500" />
                {t('preview.aiRefinement')}
              </h3>
              <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                {t('preview.aiRefinementSubtitle')}
              </p>
            </div>
            <ChevronDown
              size={16}
              className={`text-gray-400 transition-transform flex-shrink-0 ${expandedSection === 'refine' ? 'rotate-180' : ''}`}
            />
          </div>
        </button>

        {/* Suggestions Expanded content */}
        {expandedSection === 'refine' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-4 pb-4">
              {atsScoreLoading ? (
                <div className="flex items-center justify-center py-8 text-gray-400">
                  <Loader2 size={20} className="animate-spin mr-2" />
                  <span className="text-sm">{t('preview.applying')}</span>
                </div>
              ) : atsScore?.quickActions?.length ? (
                <div className="flex flex-wrap gap-2">
                  {atsScore.quickActions.map((action) => (
                    <button
                      key={action}
                      onClick={() => onRefine(action)}
                      disabled={isGenerating}
                      className="bg-blue-50 hover:bg-blue-100 text-blue-800 rounded-full px-4 py-2 text-sm font-medium border border-blue-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {action}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500 text-center py-6">
                  {t('preview.noSuggestions')}
                </p>
              )}
            </div>
            {!isMobile && (
              <div className="px-4 pb-3">
                <span className="text-xs text-gray-400 font-mono">
                  {t('preview.seed')} {seed}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
      )}
    </div>
  );

  /** Mobile-only: suggestions section without ATS accordion (ATS has its own tab) */
  const mobileRefineContent = (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto px-4">
        <div className="pt-3">
          <h3 className="font-bold text-gray-800 flex items-center gap-2 text-base mb-1">
            <Sparkles size={18} className="text-amber-500 fill-amber-500" />
            {t('preview.aiRefinement')}
          </h3>
          <p className="text-xs text-gray-500 mb-3 leading-relaxed">
            {t('preview.aiRefinementSubtitle')}
          </p>
        </div>
        {atsScoreLoading ? (
          <div className="flex items-center justify-center py-8 text-gray-400">
            <Loader2 size={20} className="animate-spin mr-2" />
            <span className="text-sm">{t('preview.applying')}</span>
          </div>
        ) : atsScore?.quickActions?.length ? (
          <div className="flex flex-wrap gap-2">
            {atsScore.quickActions.map((action) => (
              <button
                key={action}
                onClick={() => onRefine(action)}
                disabled={isGenerating}
                className="bg-blue-50 hover:bg-blue-100 text-blue-800 rounded-full px-4 py-2 text-sm font-medium border border-blue-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {action}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500 text-center py-6">
            {t('preview.noSuggestions')}
          </p>
        )}
      </div>
    </div>
  );

  /** Mobile-only: dedicated tailor tab content */
  const mobileTailorContent = (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto px-4 pt-4">
        <h3 className="font-bold text-gray-800 flex items-center gap-2 text-base mb-2">
          <Briefcase size={18} className="text-indigo-500" />
          {t('preview.tailorButton')}
          {userTier !== 'pro' && <Lock size={14} className="text-amber-500" />}
        </h3>
        {tailorSuccess ? (
          <div className="space-y-3">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <div className="flex items-start gap-2">
                <CheckCircle size={18} className="text-green-500 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-green-800">{t('preview.tailorSuccess')}</p>
              </div>
            </div>
            <button
              onClick={() => {
                setTailorSuccess(false);
                setTailorJobDescription('');
              }}
              className="text-sm text-indigo-600 hover:text-indigo-800 font-medium transition-colors"
            >
              {t('preview.tailorAnother')}
            </button>
          </div>
        ) : userTier !== 'pro' ? (
          <div>
            <p className="text-xs text-gray-500 mb-2">{t('preview.tailorUpgrade')}</p>
            <button
              onClick={() => onUpgrade?.()}
              className="text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-md transition-colors"
            >
              {t('preview.tailorUpgradeButton')}
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-gray-500 mb-1">{t('preview.tailorDescription')}</p>
            <textarea
              value={tailorJobDescription}
              onChange={(e) => setTailorJobDescription(e.target.value)}
              placeholder={t('preview.tailorPlaceholder')}
              className="w-full h-32 p-2 text-sm border rounded-lg resize-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              disabled={isGenerating}
            />
            <button
              onClick={() => {
                if (tailorJobDescription.trim() && onTailor) {
                  tailorPendingRef.current = true;
                  onTailor(tailorJobDescription);
                }
              }}
              disabled={isGenerating || !tailorJobDescription.trim()}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isGenerating ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  {t('preview.tailorLoading')}
                </>
              ) : (
                t('preview.tailorSubmit')
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6 transition-opacity duration-300 animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-[90vw] h-[90vh] flex flex-col overflow-hidden relative ring-1 ring-white/10">
        {/* Header */}
        <div className="flex justify-between items-center px-4 sm:px-6 py-3 sm:py-4 border-b bg-white z-20">
          <div className="flex items-center gap-3">
            <div className="bg-linkedin text-white p-1.5 rounded-md shadow-sm">
              <FileText size={20} />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-gray-800">{t('preview.title')}</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-800 hover:bg-gray-100 p-2 rounded-full transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
          {isMobile ? (
            <>
              <div className="flex-1 overflow-hidden relative flex flex-col">
                {activeMobileTab === 'preview' ? (
                  <>
                  {coverLetterHtml && (
                    <div className="flex justify-center bg-slate-100 pt-2 pb-1 shrink-0">
                      <div className="flex bg-white rounded-lg shadow-sm border overflow-hidden">
                        <button
                          onClick={() => setPreviewView('resume')}
                          className={`px-3 py-1.5 text-xs font-medium transition-colors ${previewView === 'resume' ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                        >
                          {t('preview.toggleResume')}
                        </button>
                        <button
                          onClick={() => setPreviewView('coverLetter')}
                          className={`px-3 py-1.5 text-xs font-medium transition-colors ${previewView === 'coverLetter' ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                        >
                          {t('preview.toggleCoverLetter')}
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="flex-1 bg-slate-100 overflow-auto p-2 flex flex-col items-center">
                    <div className="w-full max-w-[640px] flex flex-col">
                      {previewView === 'coverLetter' && coverLetterHtml ? (
                        <ResumePreview htmlContent={coverLetterHtml} hideHeader={true} isPreviewLoading={isCoverLetterGenerating} savedResumeId={savedResumeId} templateId={templateId} onDownloadComplete={onDownloadComplete} />
                      ) : (
                        <ResumePreview htmlContent={generatedHtml} hideHeader={true} isPreviewLoading={isFetchingPreview} savedResumeId={savedResumeId} templateId={templateId} onDownloadComplete={onDownloadComplete} />
                      )}
                    </div>
                  </div>
                  </>
                ) : activeMobileTab === 'ats' ? (
                  <div className="flex-1 bg-white overflow-y-auto p-4">
                    <AtsScoreBadge score={atsScore ?? null} loading={atsScoreLoading ?? false} expanded />
                  </div>
                ) : activeMobileTab === 'tailor' && FEATURE_JOB_TAILORING ? (
                  <div className="flex-1 bg-white flex flex-col overflow-hidden">
                    {mobileTailorContent}
                  </div>
                ) : activeMobileTab === 'coverLetter' ? (
                  <div className="flex-1 bg-white flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto px-4 pt-4">
                      <h3 className="font-bold text-gray-800 flex items-center gap-2 text-base mb-2">
                        <Mail size={18} className="text-indigo-500" />
                        {t('coverLetter.title')}
                        {userTier !== 'pro' && <Lock size={14} className="text-amber-500" />}
                      </h3>
                      {coverLetterGenerated && coverLetterHtml ? (
                        <div className="space-y-3">
                          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                            <div className="flex items-start gap-2">
                              <CheckCircle size={18} className="text-green-500 mt-0.5 flex-shrink-0" />
                              <p className="text-sm text-green-800">{t('coverLetter.success')}</p>
                            </div>
                          </div>
                          <button
                            onClick={() => { setCoverLetterGenerated(false); }}
                            className="text-sm text-indigo-600 hover:text-indigo-800 font-medium transition-colors"
                          >
                            {t('coverLetter.regenerate')}
                          </button>
                        </div>
                      ) : userTier !== 'pro' ? (
                        <div>
                          <p className="text-xs text-gray-500 mb-2">{t('coverLetter.proUpgrade')}</p>
                          <button
                            onClick={() => onUpgrade?.()}
                            className="text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-md transition-colors"
                          >
                            {t('coverLetter.proUpgradeButton')}
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">{t('coverLetter.companyName')}</label>
                            <input type="text" value={clCompanyName} onChange={(e) => setClCompanyName(e.target.value)} placeholder={t('coverLetter.companyNamePlaceholder')} className="w-full p-2 text-sm border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500" disabled={isCoverLetterGenerating} />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">{t('coverLetter.hiringManager')}</label>
                            <input type="text" value={clHiringManager} onChange={(e) => setClHiringManager(e.target.value)} placeholder={t('coverLetter.hiringManagerPlaceholder')} className="w-full p-2 text-sm border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500" disabled={isCoverLetterGenerating} />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">{t('coverLetter.jobDescription')}</label>
                            <textarea value={clJobDescription} onChange={(e) => setClJobDescription(e.target.value)} placeholder={t('coverLetter.jobDescriptionPlaceholder')} className="w-full h-24 p-2 text-sm border rounded-lg resize-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500" disabled={isCoverLetterGenerating} />
                          </div>
                          <button
                            onClick={async () => {
                              if (onGenerateCoverLetter) {
                                const success = await onGenerateCoverLetter({
                                  jobDescription: clJobDescription || undefined,
                                  companyName: clCompanyName || undefined,
                                  hiringManagerName: clHiringManager || undefined,
                                });
                                if (success) {
                                  setCoverLetterGenerated(true);
                                  setPreviewView('coverLetter');
                                  onMobileTabChange('preview');
                                }
                              }
                            }}
                            disabled={isCoverLetterGenerating}
                            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                          >
                            {isCoverLetterGenerating ? (
                              <>
                                <Loader2 size={16} className="animate-spin" />
                                {t('coverLetter.generating')}
                              </>
                            ) : (
                              t('coverLetter.generate')
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ) : FEATURE_QUICK_ACTIONS ? (
                  <div className="flex-1 bg-white flex flex-col overflow-hidden">
                    {mobileRefineContent}
                  </div>
                ) : null}
              </div>
              {/* Mobile Tab Bar */}
              <div className="flex border-t bg-white shrink-0">
                <button
                  onClick={() => onMobileTabChange('preview')}
                  className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 ${activeMobileTab === 'preview' ? 'text-primary border-t-2 border-primary bg-primary/5' : 'text-gray-500 hover:bg-gray-50'}`}
                >
                  <FileText size={18} /> {t('preview.mobileTabPreview')}
                </button>
                {FEATURE_QUICK_ACTIONS && (
                <button
                  onClick={() => onMobileTabChange('refine')}
                  className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 ${activeMobileTab === 'refine' ? 'text-primary border-t-2 border-primary bg-primary/5' : 'text-gray-500 hover:bg-gray-50'}`}
                >
                  <Sparkles size={18} /> {t('preview.mobileTabRefine')}
                </button>
                )}
                {FEATURE_JOB_TAILORING && (
                <button
                  onClick={() => onMobileTabChange('tailor')}
                  className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 ${activeMobileTab === 'tailor' ? 'text-primary border-t-2 border-primary bg-primary/5' : 'text-gray-500 hover:bg-gray-50'}`}
                >
                  <Briefcase size={18} /> {t('preview.mobileTabTailor')}
                </button>
                )}
                {onGenerateCoverLetter && (
                <button
                  onClick={() => onMobileTabChange('coverLetter')}
                  className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 ${activeMobileTab === 'coverLetter' ? 'text-primary border-t-2 border-primary bg-primary/5' : 'text-gray-500 hover:bg-gray-50'}`}
                >
                  <Mail size={18} /> {t('preview.mobileTabCoverLetter')}
                </button>
                )}
                <button
                  onClick={() => onMobileTabChange('ats')}
                  className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 ${activeMobileTab === 'ats' ? 'text-primary border-t-2 border-primary bg-primary/5' : 'text-gray-500 hover:bg-gray-50'}`}
                >
                  <Shield size={18} /> {t('preview.mobileTabAts')}
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Desktop: Preview Pane */}
              <div className="flex-1 flex flex-col min-w-0">
                {/* Resume / Cover Letter toggle — outside scroll area */}
                {coverLetterHtml && (
                  <div className="flex justify-center bg-slate-100 pt-4 pb-2 shrink-0">
                    <div className="flex bg-white rounded-lg shadow-sm border overflow-hidden">
                      <button
                        onClick={() => setPreviewView('resume')}
                        className={`px-4 py-2 text-sm font-medium transition-colors ${previewView === 'resume' ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                      >
                        {t('preview.toggleResume')}
                      </button>
                      <button
                        onClick={() => setPreviewView('coverLetter')}
                        className={`px-4 py-2 text-sm font-medium transition-colors ${previewView === 'coverLetter' ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                      >
                        {t('preview.toggleCoverLetter')}
                      </button>
                    </div>
                  </div>
                )}
                {/* Scrollable preview */}
                <div className="flex-1 bg-slate-100 overflow-y-auto p-4 lg:p-10 flex flex-col items-center relative">
                  <div className="w-full flex flex-col">
                    {previewView === 'coverLetter' && coverLetterHtml ? (
                      <ResumePreview htmlContent={coverLetterHtml} hideHeader={true} isPreviewLoading={isCoverLetterGenerating} savedResumeId={savedResumeId} templateId={templateId} onDownloadComplete={onDownloadComplete} />
                    ) : (
                      <ResumePreview htmlContent={generatedHtml} hideHeader={true} isPreviewLoading={isFetchingPreview} savedResumeId={savedResumeId} templateId={templateId} onDownloadComplete={onDownloadComplete} />
                    )}
                  </div>
                </div>
              </div>
              {/* Desktop: Sidebar */}
              <div className="w-full lg:w-96 bg-white border-l flex flex-col shadow-[0_0_20px_rgba(0,0,0,0.05)] z-10 shrink-0">
                {sidebarContent}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PreviewModal;
