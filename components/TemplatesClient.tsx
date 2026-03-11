'use client';

import React, { useState, useCallback } from 'react';
import { TEMPLATES, SAMPLE_RESUME_CONTENT } from '../templates';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import AuthModal from './AuthModal';

export default function TemplatesClient() {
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

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Header */}
      <header className="py-6 px-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <a href="/" className="text-2xl font-bold text-primary">EasyResume</a>
          <div className="flex items-center gap-4">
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
          22 Professional Resume Templates
        </h1>
        <p className="mt-4 text-lg text-gray-600 max-w-2xl mx-auto">
          Choose from beautifully designed, ATS-optimized templates. Each one is tailored for different
          industries and career levels — pick the perfect style and get started in minutes.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-4">
          <button
            type="button"
            onClick={handleCta}
            className="inline-flex items-center px-6 py-3 rounded-full bg-primary hover:bg-primary-dark text-white font-semibold shadow-md shadow-primary/30 transition"
          >
            {user ? 'Go to Dashboard' : 'Get Started Free'}
          </button>
          <a
            href="/pricing"
            className="inline-flex items-center px-6 py-3 rounded-full bg-white border border-gray-200 text-gray-900 font-semibold hover:bg-gray-50 shadow-sm transition"
          >
            View Pricing
          </a>
        </div>
      </section>

      {/* Template Grid */}
      <section className="max-w-7xl mx-auto px-4 pb-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {TEMPLATES.map((template) => {
            const Component = template.component;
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
                    <Component content={SAMPLE_RESUME_CONTENT} />
                  </div>

                  {/* Pro badge */}
                  {template.tier === 'pro' && (
                    <span className="absolute top-2 right-2 px-2 py-0.5 text-[10px] font-bold uppercase bg-amber-400 text-amber-900 rounded-full shadow-sm z-10">
                      Pro
                    </span>
                  )}

                  {/* Free badge */}
                  {template.tier === 'free' && (
                    <span className="absolute top-2 right-2 px-2 py-0.5 text-[10px] font-bold uppercase bg-emerald-100 text-emerald-700 rounded-full shadow-sm z-10">
                      Free
                    </span>
                  )}

                  {/* Hover overlay */}
                  <div className="absolute inset-0 bg-blue-600/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10">
                    <button
                      type="button"
                      onClick={handleCta}
                      className="text-white text-sm font-semibold px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 transition"
                    >
                      Use this template
                    </button>
                  </div>
                </div>

                {/* Info */}
                <div className="px-4 py-3">
                  <p className="text-sm font-semibold text-gray-900">{template.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{template.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="bg-gradient-to-r from-primary to-blue-700 text-white text-center py-16 px-4">
        <h2 className="text-3xl font-bold">Ready to build your resume?</h2>
        <p className="mt-3 text-blue-100 max-w-xl mx-auto">
          Create a professional, ATS-optimized resume in minutes with AI-powered content generation.
        </p>
        <button
          type="button"
          onClick={handleCta}
          className="mt-6 inline-flex items-center px-8 py-3 rounded-full bg-white text-primary font-semibold hover:bg-blue-50 shadow-lg transition"
        >
          {user ? 'Go to Dashboard' : 'Get Started — It\u0027s Free'}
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
