"use client";

import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { Briefcase, GraduationCap, ArrowRight } from 'lucide-react';

interface BeforeAfterProps {
  visible: boolean;
}

/**
 * Before → After transformation section.
 * Left: a plain, badly-formatted resume mockup.
 * Right: a polished, AI-generated resume mockup.
 */
const BeforeAfter: React.FC<BeforeAfterProps> = ({ visible }) => {
  const { t } = useLanguage();

  return (
    <div
      className={`transition-all duration-700 ease-in-out overflow-hidden ${visible ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'}`}
    >
      <section className="bg-gradient-to-b from-gray-50 to-white py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section header */}
          <div className="text-center mb-10 lg:mb-14">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900">
              {t('landing.beforeAfter.title')}
            </h2>
            <p className="mt-2 text-lg text-gray-500 max-w-2xl mx-auto">
              {t('landing.beforeAfter.subtitle')}
            </p>
          </div>

          {/* Side-by-side cards */}
          <div className="flex flex-col lg:flex-row items-stretch gap-6 lg:gap-4 max-w-5xl mx-auto">
            {/* ── BEFORE card ────────────────────────────── */}
            <div className="flex-1 relative">
              {/* Label badge */}
              <div className="absolute -top-3 left-4 z-10 bg-red-500 text-white rounded-full px-3 py-0.5 text-xs font-bold shadow">
                {t('landing.beforeAfter.beforeLabel')}
              </div>
              <div className="bg-white rounded-2xl border-2 border-red-200/60 shadow-sm p-6 pt-8 h-full">
                {/* Plain header — no color, no structure */}
                <div className="mb-4">
                  <p className="text-lg font-bold text-gray-800">{t('landing.beforeAfter.beforeName')}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{t('landing.beforeAfter.beforeRole')}</p>
                </div>

                {/* About — generic, vague */}
                <p className="text-[11px] text-gray-500 mb-4 leading-relaxed">
                  {t('landing.beforeAfter.beforeAbout')}
                </p>

                {/* Experience — plain bullets, no metrics */}
                <div className="mb-3">
                  <p className="text-xs font-semibold text-gray-600 mb-1.5">Experience</p>
                  <ul className="space-y-1 text-[11px] text-gray-400 list-disc list-inside">
                    <li>{t('landing.beforeAfter.beforeBullet1')}</li>
                    <li>{t('landing.beforeAfter.beforeBullet2')}</li>
                    <li>{t('landing.beforeAfter.beforeBullet3')}</li>
                  </ul>
                </div>

                {/* Skills — plain text */}
                <div>
                  <p className="text-xs font-semibold text-gray-600 mb-1">Skills</p>
                  <p className="text-[11px] text-gray-400">Excel, SQL, Word</p>
                </div>
              </div>
            </div>

            {/* Arrow between */}
            <div className="flex items-center justify-center lg:flex-col py-2 lg:py-0">
              <ArrowRight size={28} className="text-primary rotate-90 lg:rotate-0" />
            </div>

            {/* ── AFTER card ─────────────────────────────── */}
            <div className="flex-1 relative">
              {/* Label badge */}
              <div className="absolute -top-3 left-4 z-10 bg-emerald-500 text-white rounded-full px-3 py-0.5 text-xs font-bold shadow">
                {t('landing.beforeAfter.afterLabel')}
              </div>
              <div className="bg-white rounded-2xl border-2 border-emerald-200/60 shadow-lg p-0 overflow-hidden h-full">
                {/* Polished header band with photo */}
                <div className="bg-gradient-to-r from-slate-800 to-slate-700 px-6 pt-6 pb-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-lg font-bold text-white tracking-tight">{t('landing.beforeAfter.afterName')}</p>
                    <p className="text-xs text-slate-300 mt-0.5">{t('landing.beforeAfter.afterRole')}</p>
                  </div>
                  <div className="shrink-0 h-14 w-14 rounded-full overflow-hidden shadow-md ring-2 ring-white/30">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/john.png"
                      alt="John profile"
                      className="h-14 w-14 object-cover"
                    />
                  </div>
                </div>

                <div className="px-6 py-5 space-y-4">
                  {/* About — specific, metric-driven */}
                  <div>
                    <h4 className="text-xs font-bold text-gray-800 mb-1 flex items-center gap-1.5">
                      <Briefcase size={12} className="text-primary" /> About
                    </h4>
                    <p className="text-[11px] text-gray-600 leading-relaxed">
                      {t('landing.beforeAfter.afterAbout')}
                    </p>
                  </div>

                  {/* Experience — polished bullets with metrics */}
                  <div>
                    <h4 className="text-xs font-bold text-gray-800 mb-1.5 flex items-center gap-1.5">
                      <Briefcase size={12} className="text-primary" /> Experience
                    </h4>
                    <ul className="space-y-1 text-[11px] text-gray-600 list-disc list-inside marker:text-primary/50">
                      <li>{t('landing.beforeAfter.afterBullet1')}</li>
                      <li>{t('landing.beforeAfter.afterBullet2')}</li>
                      <li>{t('landing.beforeAfter.afterBullet3')}</li>
                    </ul>
                  </div>

                  {/* Skills — pills */}
                  <div>
                    <h4 className="text-xs font-bold text-gray-800 mb-1.5 flex items-center gap-1.5">
                      <GraduationCap size={12} className="text-primary" /> Skills
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {['Python', 'SQL', 'BigQuery', 'Tableau', 'Pandas', 'A/B Testing'].map((skill) => (
                        <span key={skill} className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-medium text-slate-600">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default BeforeAfter;
