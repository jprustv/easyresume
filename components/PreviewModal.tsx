"use client";

import React, { useState } from 'react';
import { FileText, Send, Sparkles, X, ChevronDown, Shield } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import ResumePreview from './ResumePreview';
import AtsScoreBadge from './AtsScoreBadge';
import type { AtsScoreData } from '../hooks/useResumeGeneration';

export type MobileTab = 'preview' | 'refine' | 'ats';

interface PreviewModalProps {
  open: boolean;
  onClose: () => void;
  generatedHtml: string;
  isFetchingPreview: boolean;
  isGenerating: boolean;
  refinementPrompt: string;
  onRefinementPromptChange: (value: string) => void;
  onRefine: () => void;
  seed: number;
  isMobile: boolean;
  activeMobileTab: MobileTab;
  onMobileTabChange: (tab: MobileTab) => void;
  atsScore?: AtsScoreData | null;
  atsScoreLoading?: boolean;
  /** Existing resume ID in the database (used for checkout to avoid duplicate entries) */
  savedResumeId?: string | null;
  /** When true the embedded ResumePreview auto-triggers checkout (Google OAuth return) */
  autoCheckout?: boolean;
}

type SidebarSection = 'ats' | 'refine';

/**
 * Full-screen preview modal with embedded refinement sidebar.
 * Supports mobile tab layout and desktop split-pane layout.
 * Sidebar uses an accordion: ATS Score (collapsed) | Refinement (expanded).
 */
const PreviewModal: React.FC<PreviewModalProps> = ({
  open,
  onClose,
  generatedHtml,
  isFetchingPreview,
  isGenerating,
  refinementPrompt,
  onRefinementPromptChange,
  onRefine,
  seed,
  isMobile,
  activeMobileTab,
  onMobileTabChange,
  atsScore,
  atsScoreLoading,
  savedResumeId,
  autoCheckout,
}) => {
  const { t } = useLanguage();
  const [expandedSection, setExpandedSection] = useState<SidebarSection>('refine');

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

      {/* ── Refinement Section ────────────────────────────────── */}
      <div className={`transition-all ${expandedSection === 'refine' ? 'flex-1 flex flex-col overflow-hidden' : ''}`}>
        {/* Refine Header — always visible */}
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

        {/* Refine Expanded content */}
        {expandedSection === 'refine' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className={`flex-1 overflow-y-auto ${isMobile ? 'px-4' : 'px-4'}`}>
              <div className="bg-blue-50 p-3 rounded-lg border border-blue-100 text-sm text-blue-800 mb-3">
                <strong>{t('preview.tip')}</strong> {t('preview.tipText')}{' '}
                <em>{isMobile ? t('preview.tipExample') : t('preview.tipExampleDesktop')}</em>.
              </div>
            </div>
            <div className="p-4 border-t bg-white mt-auto">
              <label className="block text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">
                {t('preview.refinementPrompt')}
              </label>
              <div className="relative">
                <textarea
                  value={refinementPrompt}
                  onChange={(e) => onRefinementPromptChange(e.target.value)}
                  placeholder={isMobile ? t('preview.placeholder') : t('preview.placeholderDesktop')}
                  className="w-full border-gray-300 rounded-xl p-3 pr-12 text-sm focus:ring-2 focus:ring-linkedin focus:border-linkedin shadow-sm resize-none h-28 border outline-none transition-all"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      onRefine();
                    }
                  }}
                />
                <button
                  onClick={onRefine}
                  disabled={isGenerating || !refinementPrompt}
                  className="absolute bottom-3 right-3 bg-primary text-white p-2 rounded-lg hover:bg-primary-dark disabled:opacity-50 transition-colors shadow-sm"
                >
                  {isGenerating ? (
                    <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" />
                  ) : (
                    <Send size={18} />
                  )}
                </button>
              </div>
              {!isMobile && (
                <div className="text-center mt-2">
                  <span className="text-xs text-gray-400 font-mono">
                    {t('preview.seed')} {seed}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  /** Mobile-only: refinement section without ATS accordion (ATS has its own tab) */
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
        <div className="bg-blue-50 p-3 rounded-lg border border-blue-100 text-sm text-blue-800 mb-3">
          <strong>{t('preview.tip')}</strong> {t('preview.tipText')}{' '}
          <em>{t('preview.tipExample')}</em>.
        </div>
      </div>
      <div className="p-4 border-t bg-white mt-auto">
        <label className="block text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">
          {t('preview.refinementPrompt')}
        </label>
        <div className="relative">
          <textarea
            value={refinementPrompt}
            onChange={(e) => onRefinementPromptChange(e.target.value)}
            placeholder={t('preview.placeholder')}
            className="w-full border-gray-300 rounded-xl p-3 pr-12 text-sm focus:ring-2 focus:ring-linkedin focus:border-linkedin shadow-sm resize-none h-28 border outline-none transition-all"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                onRefine();
              }
            }}
          />
          <button
            onClick={onRefine}
            disabled={isGenerating || !refinementPrompt}
            className="absolute bottom-3 right-3 bg-primary text-white p-2 rounded-lg hover:bg-primary-dark disabled:opacity-50 transition-colors shadow-sm"
          >
            {isGenerating ? (
              <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" />
            ) : (
              <Send size={18} />
            )}
          </button>
        </div>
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
                  <div className="flex-1 bg-slate-100 overflow-auto p-2 flex justify-center items-start">
                    <div className="w-full max-w-[640px] flex flex-col">
                      <ResumePreview htmlContent={generatedHtml} hideHeader={true} isPreviewLoading={isFetchingPreview} savedResumeId={savedResumeId} autoCheckout={autoCheckout} />
                    </div>
                  </div>
                ) : activeMobileTab === 'ats' ? (
                  <div className="flex-1 bg-white overflow-y-auto p-4">
                    <AtsScoreBadge score={atsScore ?? null} loading={atsScoreLoading ?? false} expanded />
                  </div>
                ) : (
                  <div className="flex-1 bg-white flex flex-col overflow-hidden">
                    {mobileRefineContent}
                  </div>
                )}
              </div>
              {/* Mobile Tab Bar */}
              <div className="flex border-t bg-white shrink-0">
                <button
                  onClick={() => onMobileTabChange('preview')}
                  className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 ${activeMobileTab === 'preview' ? 'text-primary border-t-2 border-primary bg-primary/5' : 'text-gray-500 hover:bg-gray-50'}`}
                >
                  <FileText size={18} /> {t('preview.mobileTabPreview')}
                </button>
                <button
                  onClick={() => onMobileTabChange('refine')}
                  className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 ${activeMobileTab === 'refine' ? 'text-primary border-t-2 border-primary bg-primary/5' : 'text-gray-500 hover:bg-gray-50'}`}
                >
                  <Sparkles size={18} /> {t('preview.mobileTabRefine')}
                </button>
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
              <div className="flex-1 bg-slate-100 overflow-y-auto p-4 lg:p-10 flex justify-center items-start relative">
                <div className="w-full flex flex-col">
                  <ResumePreview htmlContent={generatedHtml} hideHeader={true} isPreviewLoading={isFetchingPreview} savedResumeId={savedResumeId} autoCheckout={autoCheckout} />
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
