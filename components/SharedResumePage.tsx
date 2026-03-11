'use client';

import React from 'react';
import { FileText } from 'lucide-react';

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
        <section className="lg:w-[65%] w-full p-4 lg:p-8 flex justify-center overflow-auto pb-20 lg:pb-8">
          <div className="w-full max-w-[850px] origin-top scale-[0.55] sm:scale-75 md:scale-90 lg:scale-100">
            <div
              className="bg-white shadow-lg rounded-lg overflow-hidden"
              dangerouslySetInnerHTML={{ __html: htmlContent }}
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
