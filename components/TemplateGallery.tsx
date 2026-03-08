import React, { useState, useCallback, useEffect, useRef } from 'react';
import { TEMPLATES, SAMPLE_RESUME_CONTENT } from '../templates';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import analytics from '../lib/analytics';
import TemplateCard from './TemplateCard';

interface TemplateGalleryProps {
  onSelectTemplate: (id: string) => void;
  selectedTemplateId?: string;
  onUpgrade?: () => void;
}

/**
 * Carousel gallery of available resume templates.
 *
 * Desktop: shows 4 cards at a time with < > navigation arrows.
 * Mobile: shows 1 card at a time with < > arrows + swipe support.
 * Clicking the zoom icon opens a modal with a larger preview.
 */
const TemplateGallery: React.FC<TemplateGalleryProps> = ({
  onSelectTemplate,
  selectedTemplateId,
  onUpgrade,
}) => {
  const { t } = useLanguage();
  const { tier } = useAuth();
  const [page, setPage] = useState(0);
  const [zoomedTemplate, setZoomedTemplate] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile (<768px)
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const perPage = isMobile ? 1 : 4;
  const totalPages = Math.ceil(TEMPLATES.length / perPage);

  // Clamp page when switching between mobile/desktop
  useEffect(() => {
    setPage((p) => Math.min(p, totalPages - 1));
  }, [totalPages]);

  // Jump to the page that contains the selected template
  useEffect(() => {
    if (!selectedTemplateId) return;
    const idx = TEMPLATES.findIndex((t) => t.id === selectedTemplateId);
    if (idx >= 0) {
      setPage(Math.floor(idx / perPage));
    }
  }, [selectedTemplateId, perPage]);

  const goNext = useCallback(() => {
    setPage((p) => Math.min(p + 1, totalPages - 1));
  }, [totalPages]);

  const goPrev = useCallback(() => {
    setPage((p) => Math.max(p - 1, 0));
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (zoomedTemplate) {
        if (e.key === 'Escape') setZoomedTemplate(null);
        return;
      }
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [goNext, goPrev, zoomedTemplate]);

  // Touch swipe for mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
  };

  const visibleTemplates = TEMPLATES.slice(page * perPage, page * perPage + perPage);

  const handleSelectTemplate = useCallback((id: string) => {
    const meta = TEMPLATES.find((tmpl) => tmpl.id === id);
    analytics.trackEvent('template_selected', { template_id: id, template_tier: meta?.tier ?? 'unknown' });
    onSelectTemplate(id);
  }, [onSelectTemplate]);

  // Find zoomed template metadata
  const zoomedMeta = zoomedTemplate ? TEMPLATES.find((tmpl) => tmpl.id === zoomedTemplate) : null;

  return (
    <section className="w-full max-w-5xl mx-auto px-4 py-12">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-slate-900">
          {t('templateGallery.title')}
        </h2>
        <p className="text-slate-500 mt-2 text-sm">
          {t('templateGallery.subtitle')}
        </p>
      </div>

      {/* ── Carousel ── */}
      <div className="relative flex items-center">
        {/* Left arrow */}
        <button
          type="button"
          onClick={goPrev}
          disabled={page === 0}
          aria-label="Previous templates"
          className={`absolute -left-2 md:-left-6 z-10 w-10 h-10 rounded-full bg-white border border-slate-200 shadow-md flex items-center justify-center transition-all
            ${page === 0 ? 'opacity-30 cursor-not-allowed' : 'hover:bg-slate-50 hover:shadow-lg cursor-pointer'}`}
        >
          <svg className="w-5 h-5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        {/* Cards container */}
        <div
          className={`flex-1 mx-10 md:mx-8 grid gap-5 ${isMobile ? 'grid-cols-1 max-w-[280px] mx-auto' : 'grid-cols-4'}`}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {visibleTemplates.map((template) => (
            <TemplateCard
              key={template.id}
              template={template}
              onSelect={handleSelectTemplate}
              onZoom={setZoomedTemplate}
              onUpgrade={onUpgrade}
              selected={selectedTemplateId === template.id}
              locked={tier === 'free' && template.tier === 'pro'}
            />
          ))}
        </div>

        {/* Right arrow */}
        <button
          type="button"
          onClick={goNext}
          disabled={page >= totalPages - 1}
          aria-label="Next templates"
          className={`absolute -right-2 md:-right-6 z-10 w-10 h-10 rounded-full bg-white border border-slate-200 shadow-md flex items-center justify-center transition-all
            ${page >= totalPages - 1 ? 'opacity-30 cursor-not-allowed' : 'hover:bg-slate-50 hover:shadow-lg cursor-pointer'}`}
        >
          <svg className="w-5 h-5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* Page dots */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-6">
          {Array.from({ length: totalPages }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setPage(i)}
              aria-label={`Page ${i + 1}`}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                i === page ? 'bg-blue-500 w-6' : 'bg-slate-300 hover:bg-slate-400 w-2'
              }`}
            />
          ))}
        </div>
      )}

      {/* ── Zoom Modal ── */}
      {zoomedMeta && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setZoomedTemplate(null)}
        >
          <div
            className="relative bg-white rounded-2xl shadow-2xl flex flex-col"
            style={{ maxHeight: '92vh', width: 'min(680px, 95vw)' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              type="button"
              onClick={() => setZoomedTemplate(null)}
              className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Close preview"
            >
              <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {/* Template name bar */}
            <div className="shrink-0 px-6 py-3 border-b border-slate-100 flex items-center gap-3">
              <h3 className="text-lg font-bold text-slate-900">{zoomedMeta.name}</h3>
              {zoomedMeta.tier === 'pro' && (
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-amber-400 text-amber-900 rounded-full">
                  Pro
                </span>
              )}
              <p className="text-xs text-slate-500 ml-auto hidden md:block">{zoomedMeta.description}</p>
            </div>

            {/* Rendered template – scaled to fit the modal without internal scroll */}
            <div className="flex-1 min-h-0 overflow-hidden p-4 flex items-start justify-center">
              <div
                style={{
                  width: '850px',
                  transformOrigin: 'top center',
                  /* Scale the 850px-wide template to fit the modal container */
                  transform: `scale(${Math.min((Math.min(680, typeof window !== 'undefined' ? window.innerWidth * 0.95 : 680) - 32) / 850, 0.75)})`,
                }}
              >
                <zoomedMeta.component content={SAMPLE_RESUME_CONTENT} />
              </div>
            </div>

            {/* Use button */}
            <div className="shrink-0 px-6 py-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  handleSelectTemplate(zoomedMeta.id);
                  setZoomedTemplate(null);
                }}
                className="px-5 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
              >
                Use this template
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default TemplateGallery;
