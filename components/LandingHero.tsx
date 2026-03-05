"use client";

import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { Mail, Phone, MapPin, Linkedin, Github, Briefcase, GraduationCap, CheckCircle2 } from 'lucide-react';
import TemplateGallery from './TemplateGallery';

interface LandingHeroProps {
  visible: boolean;
  onUploadClick: () => void;
  onCreateClick: () => void;
  onSelectTemplate?: (id: string) => void;
  selectedTemplateId?: string;
}

/**
 * Marketing hero section shown on the landing page before the user
 * uploads a resume or starts from scratch.
 */
const LandingHero: React.FC<LandingHeroProps> = ({ visible, onUploadClick, onCreateClick, onSelectTemplate, selectedTemplateId }) => {
  const { t } = useLanguage();

  return (
    <div className={`transition-all duration-700 ease-in-out overflow-hidden ${visible ? 'max-h-[1400px] opacity-100' : 'max-h-0 opacity-0'}`}>
      <section className="bg-gradient-to-br from-slate-50 via-sky-50/40 to-indigo-50/60 border-b overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16 flex flex-col lg:flex-row items-center gap-10 lg:gap-14">
          {/* Left column: copy + CTAs */}
          <div className="w-full lg:w-[45%] space-y-6">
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
                <CheckCircle2 size={16} className="text-emerald-500" />
                <span>{t('hero.trustedBy')}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 px-2 items-center justify-center rounded-full bg-sky-100 text-sky-700 text-[11px] font-semibold">
                  {t('hero.realTimeFeedback')}
                </span>
              </div>
            </div>
          </div>

          {/* Right column: realistic resume mockup with ATS badge */}
          <div className="w-full lg:w-[55%] flex justify-center">
            <div className="relative w-full max-w-lg">
              {/* Decorative background blur blobs */}
              <div className="absolute -top-8 -right-8 w-40 h-40 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-6 -left-6 w-32 h-32 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />

              {/* ── Resume document ─────────────────────────── */}
              <div className="relative bg-white rounded-2xl shadow-2xl border border-gray-200/60 overflow-hidden">
                {/* Header band */}
                <div className="bg-gradient-to-r from-slate-800 to-slate-700 px-6 pt-6 pb-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Emily Carter</h2>
                      <p className="text-sm text-slate-300 mt-0.5">Sr. Data Analyst</p>
                      <p className="text-[11px] text-slate-400 mt-1 leading-snug max-w-xs">
                        Senior Data Analyst | 9+ Years Driving Data‑Informed Decisions, Business Growth &amp; Optimization
                      </p>
                    </div>
                    <div className="shrink-0 h-14 w-14 rounded-full ring-2 ring-white/30 overflow-hidden bg-gradient-to-tr from-sky-400 to-indigo-500 flex items-center justify-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/maya.png"
                        alt="Profile avatar"
                        className="h-14 w-14 object-cover"
                      />
                    </div>
                  </div>
                  {/* Contact row */}
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-[10px] text-slate-300">
                    <span className="inline-flex items-center gap-1"><Mail size={10} /> emily.carter@email.com</span>
                    <span className="inline-flex items-center gap-1"><Phone size={10} /> (917) 555‑0184</span>
                    <span className="inline-flex items-center gap-1"><MapPin size={10} /> New York, NY</span>
                    <span className="inline-flex items-center gap-1"><Linkedin size={10} /> linkedin.com/in/emilycarter</span>
                    <span className="inline-flex items-center gap-1"><Github size={10} /> github.com/emilycarter</span>
                  </div>
                </div>

                {/* Body */}
                <div className="px-6 py-5 space-y-4 text-[11px] text-gray-600 leading-relaxed">
                  {/* About */}
                  <div>
                    <h3 className="text-xs font-bold text-gray-800 mb-1 flex items-center gap-1.5">
                      <Briefcase size={12} className="text-primary" /> {t('hero.mock.about')}
                    </h3>
                    <p>
                      {t('hero.mock.aboutText')}
                    </p>
                  </div>

                  {/* Experience */}
                  <div>
                    <h3 className="text-xs font-bold text-gray-800 mb-1.5 flex items-center gap-1.5">
                      <Briefcase size={12} className="text-primary" /> {t('hero.mock.experience')}
                    </h3>
                    <div className="space-y-2">
                      <div>
                        <div className="flex items-center justify-between">
                          <p className="font-semibold text-gray-700 text-[11px]">Senior Data Analyst</p>
                          <p className="text-[10px] text-gray-400">2021 – {t('hero.mock.present')}</p>
                        </div>
                        <p className="text-[10px] text-gray-400 italic">TechCorp Inc. — New York, NY</p>
                        <ul className="mt-1 space-y-0.5 list-disc list-inside marker:text-primary/50">
                          <li>{t('hero.mock.bullet1')}</li>
                          <li>{t('hero.mock.bullet2')}</li>
                        </ul>
                      </div>
                      <div>
                        <div className="flex items-center justify-between">
                          <p className="font-semibold text-gray-700 text-[11px]">Data Analyst</p>
                          <p className="text-[10px] text-gray-400">2017 – 2021</p>
                        </div>
                        <p className="text-[10px] text-gray-400 italic">DataDriven Co. — Boston, MA</p>
                        <ul className="mt-1 space-y-0.5 list-disc list-inside marker:text-primary/50">
                          <li>{t('hero.mock.bullet3')}</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Education */}
                  <div>
                    <h3 className="text-xs font-bold text-gray-800 mb-1 flex items-center gap-1.5">
                      <GraduationCap size={12} className="text-primary" /> {t('hero.mock.education')}
                    </h3>
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-gray-700 text-[11px]">B.S. Statistics — NYU</p>
                      <p className="text-[10px] text-gray-400">2013 – 2017</p>
                    </div>
                  </div>

                  {/* Skills pills */}
                  <div>
                    <h3 className="text-xs font-bold text-gray-800 mb-1.5">{t('hero.mock.skills')}</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {['Python', 'SQL', 'Tableau', 'Power BI', 'A/B Testing', 'BigQuery', 'Pandas'].map((skill) => (
                        <span key={skill} className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-medium text-slate-600">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Fade-out at the bottom to suggest the document continues */}
                <div className="h-6 bg-gradient-to-t from-white to-transparent" />
              </div>

              {/* ── ATS Score floating badge ────────────────── */}
              <div className="absolute -top-4 -right-4 sm:-right-8 z-10 bg-white rounded-2xl shadow-xl border border-emerald-200/60 p-4 flex flex-col items-center gap-1 min-w-[100px]">
                <p className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">ATS Score</p>
                {/* Circular gauge */}
                <div className="relative h-[72px] w-[72px]">
                  <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                    <circle cx="18" cy="18" r="15.5" fill="none" stroke="#e5e7eb" strokeWidth="2.5" />
                    <circle
                      cx="18" cy="18" r="15.5" fill="none"
                      stroke="#16a34a"
                      strokeWidth="2.5"
                      strokeDasharray={`${95 * 0.974} ${100 * 0.974}`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-lg font-extrabold text-emerald-600">95%</span>
                </div>
                <p className="text-[10px] text-emerald-600 font-semibold text-center leading-tight">{t('hero.atsExcellent')}</p>
              </div>

              {/* ── "AI-powered" floating pill ──────────────── */}
              <div className="absolute -bottom-3 left-4 sm:left-6 z-10 bg-primary text-white rounded-full shadow-lg px-4 py-2 flex items-center gap-2 text-xs font-semibold">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[10px] font-bold">
                  AI
                </span>
                {t('hero.askAi')}
              </div>

              {/* ── "Tailored" floating pill ────────────────── */}
              <div className="hidden sm:flex absolute top-1/3 -left-6 z-10 bg-white rounded-full shadow-lg border border-indigo-100 px-3 py-1.5 items-center gap-1.5 text-[11px] font-semibold text-indigo-600">
                <CheckCircle2 size={13} />
                {t('hero.tailoredToRole')}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Template Gallery */}
      {onSelectTemplate && (
        <TemplateGallery
          onSelectTemplate={onSelectTemplate}
          selectedTemplateId={selectedTemplateId}
        />
      )}
    </div>
  );
};

export default LandingHero;
