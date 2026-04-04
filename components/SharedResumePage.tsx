'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { FileText } from 'lucide-react';
import DOMPurify from 'isomorphic-dompurify';

interface SharedResumePageProps {
  htmlContent: string;
  authorName: string;
  templateId: string | null;
  locale: {
    headline: string;
    subheadline: string;
    cta: string;
    madeWith: string;
    templateLabel: string;
  };
}

export default function SharedResumePage({
  htmlContent,
  authorName,
  templateId,
  locale,
}: SharedResumePageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const resumeRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [resumeHeight, setResumeHeight] = useState<number | undefined>(undefined);

  const RESUME_WIDTH = 850; // fixed desktop render width in px

  const updateScale = useCallback(() => {
    const container = containerRef.current;
    const resume = resumeRef.current;
    if (!container || !resume) return;

    const availableWidth = container.clientWidth;
    const newScale = availableWidth < RESUME_WIDTH ? availableWidth / RESUME_WIDTH : 1;
    setScale(newScale);

    // Measure the natural height at full width, then compute scaled height
    resume.style.transform = 'none';
    resume.style.width = `${RESUME_WIDTH}px`;
    const naturalHeight = resume.scrollHeight;
    resume.style.transform = `scale(${newScale})`;
    setResumeHeight(naturalHeight * newScale);
  }, []);

  useEffect(() => {
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [updateScale]);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top bar */}
      <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between no-print">
        <a href="/" className="flex items-center gap-2 text-primary font-bold text-lg">
          <FileText className="w-5 h-5" />
          EasyResume
        </a>
        <span className="text-xs text-gray-400">{locale.madeWith}</span>
      </header>

      {/* Main content */}
      <main className="flex-1 flex flex-col lg:flex-row">
        {/* Resume section */}
        <section className="lg:w-[65%] w-full p-4 lg:p-8 flex justify-center pb-20 lg:pb-8">
          <div
            ref={containerRef}
            className="w-full max-w-[850px] overflow-hidden"
            style={resumeHeight ? { height: resumeHeight } : undefined}
          >
            <div
              ref={resumeRef}
              className="origin-top-left"
              style={{ width: RESUME_WIDTH, transform: `scale(${scale})` }}
            >
              <div
                className="bg-white shadow-lg rounded-lg overflow-hidden"
                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(htmlContent) }}
              />
              {authorName && (
                <p className="text-center text-xs text-gray-400 mt-3">
                  {authorName}
                  {templateId && (
                    <span> · {locale.templateLabel} {templateId}</span>
                  )}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* CTA sidebar (desktop) / CTA section (mobile) */}
        <aside className="lg:w-[35%] w-full bg-white border-t lg:border-t-0 lg:border-l border-gray-200 p-6 lg:p-10 flex flex-col items-center justify-start lg:sticky lg:top-0 lg:h-screen lg:pt-24 text-center no-print">
          <div className="max-w-sm">
            <FileText className="w-12 h-12 text-primary mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              {locale.headline}
            </h2>
            <p className="text-gray-500 mb-6">
              {locale.subheadline}
            </p>
            <a
              href="/"
              className="inline-block w-full bg-primary hover:bg-primary-dark text-white font-semibold py-3 px-6 rounded-lg transition-colors text-center"
            >
              {locale.cta}
            </a>
          </div>
        </aside>
      </main>

      {/* Sticky mobile CTA bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-3 no-print">
        <a
          href="/"
          className="block w-full bg-primary hover:bg-primary-dark text-white font-semibold py-3 rounded-lg transition-colors text-center"
        >
          {locale.cta}
        </a>
      </div>
    </div>
  );
}
