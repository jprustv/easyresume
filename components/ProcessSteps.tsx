"use client";

import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { Upload, Sparkles, Download } from 'lucide-react';

interface ProcessStepsProps {
  visible: boolean;
}

const STEPS = [
  { num: 1, icon: Upload, key: 'step1' },
  { num: 2, icon: Sparkles, key: 'step2' },
  { num: 3, icon: Download, key: 'step3' },
] as const;

/**
 * 3-step process visualization showing the user journey:
 * Import → AI generates → Download.
 */
const ProcessSteps: React.FC<ProcessStepsProps> = ({ visible }) => {
  const { t } = useLanguage();

  return (
    <div
      className={`transition-all duration-700 ease-in-out overflow-hidden ${visible ? 'max-h-[800px] opacity-100' : 'max-h-0 opacity-0'}`}
    >
      <section className="bg-white py-14 lg:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section header */}
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 text-center mb-12 lg:mb-16">
            {t('landing.process.title')}
          </h2>

          {/* Steps row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            {STEPS.map(({ num, icon: Icon, key }, idx) => (
              <div key={key} className="relative flex flex-col items-center text-center">
                {/* Connector line (desktop only, skip for last) */}
                {idx < STEPS.length - 1 && (
                  <div className="hidden md:block absolute top-8 left-[calc(50%+2rem)] w-[calc(100%-4rem)] h-px bg-gradient-to-r from-primary/30 to-primary/10" />
                )}

                {/* Numbered circle with icon */}
                <div className="relative mb-5">
                  <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                    <Icon size={24} className="text-primary" />
                  </div>
                  <span className="absolute -top-1 -right-1 h-6 w-6 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center shadow">
                    {num}
                  </span>
                </div>

                {/* Title + description */}
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {t(`landing.process.${key}Title`)}
                </h3>
                <p className="text-sm text-gray-500 max-w-xs mx-auto leading-relaxed">
                  {t(`landing.process.${key}Desc`)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default ProcessSteps;
