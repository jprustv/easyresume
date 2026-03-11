'use client';

import React, { useState, useCallback } from 'react';
import { TEMPLATES } from '../templates';
import { SAMPLE_COVER_LETTER_CONTENT } from '../templates/sampleCoverLetterData';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import AuthModal from './AuthModal';

/** Show a curated subset of templates for the cover letter marketing page. */
const FEATURED_IDS = [
  'modern', 'classic', 'creative', 'executive', 'elegant', 'bold',
  'corporate', 'minimal', 'tech', 'luxe', 'horizon', 'nordic',
];

export default function CoverLetterClient() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [showAuth, setShowAuth] = useState(false);

  const handleCta = useCallback(() => {
    if (user) {
      window.location.href = '/dashboard';
    } else {
      setShowAuth(true);
    }
  }, [user]);

  const featured = FEATURED_IDS
    .map((id) => TEMPLATES.find((t) => t.id === id))
    .filter((t): t is (typeof TEMPLATES)[number] => !!t && !!t.coverLetterComponent);

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Header */}
      <header className="py-6 px-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <a href="/" className="text-2xl font-bold text-primary">EasyResume</a>
          <div className="flex items-center gap-4">
            <a href="/templates" className="text-sm text-gray-600 hover:text-primary transition-colors">
              Templates
            </a>
            <a href="/pricing" className="text-sm text-gray-600 hover:text-primary transition-colors">
              Pricing
            </a>
            {user && (
              <a href="/dashboard" className="text-sm text-gray-600 hover:text-primary transition-colors">
                ← Dashboard
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="text-center px-4 pt-8 pb-12">
        <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 leading-tight">
          AI-Powered Cover Letters
        </h1>
        <p className="mt-4 text-lg text-gray-600 max-w-2xl mx-auto">
          Generate a professional, job-tailored cover letter in seconds. Our AI matches your
          experience to the job description and outputs a polished letter — styled to match your resume template.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-4">
          <button
            type="button"
            onClick={handleCta}
            className="inline-flex items-center px-6 py-3 rounded-full bg-primary hover:bg-primary-dark text-white font-semibold shadow-md shadow-primary/30 transition"
          >
            {user ? 'Go to Dashboard' : 'Create Your Cover Letter'}
          </button>
          <a
            href="/templates"
            className="inline-flex items-center px-6 py-3 rounded-full bg-white border border-gray-200 text-gray-900 font-semibold hover:bg-gray-50 shadow-sm transition"
          >
            Browse Templates
          </a>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-4xl mx-auto px-4 pb-16">
        <h2 className="text-2xl font-bold text-center text-gray-900 mb-8">How It Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { step: '1', title: 'Upload Your Resume', desc: 'Upload a PDF or build from scratch — our AI extracts your experience and skills.' },
            { step: '2', title: 'Paste the Job Description', desc: 'Add the job listing and our AI tailors the cover letter to match the requirements.' },
            { step: '3', title: 'Download & Apply', desc: 'Get a polished cover letter styled to match your resume template, ready to send.' },
          ].map((item) => (
            <div key={item.step} className="text-center">
              <div className="w-12 h-12 rounded-full bg-primary text-white text-lg font-bold flex items-center justify-center mx-auto">
                {item.step}
              </div>
              <h3 className="mt-4 text-lg font-semibold text-gray-900">{item.title}</h3>
              <p className="mt-2 text-sm text-gray-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Cover Letter Previews */}
      <section className="max-w-7xl mx-auto px-4 pb-20">
        <h2 className="text-2xl font-bold text-center text-gray-900 mb-2">
          Cover Letter Styles
        </h2>
        <p className="text-center text-gray-500 mb-10 max-w-lg mx-auto">
          Each cover letter automatically matches your chosen resume template for a cohesive application package.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {featured.map((template) => {
            const CL = template.coverLetterComponent!;
            return (
              <div
                key={template.id}
                className="group relative flex flex-col rounded-xl overflow-hidden border border-gray-200 bg-white shadow-sm hover:shadow-lg transition-shadow duration-200"
              >
                {/* Live preview */}
                <div className="aspect-[3/4] bg-white relative overflow-hidden">
                  <div
                    className="absolute top-0 left-0 origin-top-left pointer-events-none select-none"
                    style={{ width: '850px', transform: 'scale(0.28)' }}
                  >
                    <CL content={SAMPLE_COVER_LETTER_CONTENT} />
                  </div>

                  {/* Hover overlay */}
                  <div className="absolute inset-0 bg-blue-600/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10">
                    <button
                      type="button"
                      onClick={handleCta}
                      className="text-white text-sm font-semibold px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 transition"
                    >
                      Use this style
                    </button>
                  </div>
                </div>

                {/* Info */}
                <div className="px-4 py-3">
                  <p className="text-sm font-semibold text-gray-900">{template.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">Cover letter + resume template</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="bg-gradient-to-r from-primary to-blue-700 text-white text-center py-16 px-4">
        <h2 className="text-3xl font-bold">Stand out with a matching cover letter</h2>
        <p className="mt-3 text-blue-100 max-w-xl mx-auto">
          Pair your resume with an AI-generated, professionally styled cover letter — tailored to every job you apply for.
        </p>
        <button
          type="button"
          onClick={handleCta}
          className="mt-6 inline-flex items-center px-8 py-3 rounded-full bg-white text-primary font-semibold hover:bg-blue-50 shadow-lg transition"
        >
          {user ? 'Go to Dashboard' : 'Create Your Cover Letter — Free'}
        </button>
      </section>

      {/* Footer */}
      <footer className="py-8 text-center text-sm text-gray-400">
        © {new Date().getFullYear()} EasyResume. All rights reserved.
      </footer>

      <AuthModal open={showAuth} onClose={() => setShowAuth(false)} />
    </div>
  );
}
