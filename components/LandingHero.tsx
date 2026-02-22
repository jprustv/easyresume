"use client";

import React from 'react';
import { UploadCloud, Sparkles } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface LandingHeroProps {
  visible: boolean;
  onUploadClick: () => void;
  onCreateClick: () => void;
}

/**
 * Marketing hero section shown on the landing page before the user
 * uploads a resume or starts from scratch.
 */
const LandingHero: React.FC<LandingHeroProps> = ({ visible, onUploadClick, onCreateClick }) => {
  const { t } = useLanguage();

  return (
    <div className={`transition-all duration-700 ease-in-out overflow-hidden ${visible ? 'max-h-[1200px] opacity-100' : 'max-h-0 opacity-0'}`}>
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
                onClick={onCreateClick}
              >
                {t('hero.createResume')}
              </button>
              <button
                type="button"
                className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-white border border-gray-200 text-gray-900 font-semibold hover:bg-gray-50 shadow-sm transition"
                onClick={onUploadClick}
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
  );
};

export default LandingHero;
