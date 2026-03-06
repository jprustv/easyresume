"use client";

import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { Quote, Star } from 'lucide-react';

interface SocialProofProps {
  visible: boolean;
}

const TESTIMONIALS = [
  { key: 'testimonial1', initials: 'SM', color: 'from-pink-400 to-rose-500' },
  { key: 'testimonial2', initials: 'JK', color: 'from-sky-400 to-indigo-500' },
  { key: 'testimonial3', initials: 'PR', color: 'from-amber-400 to-orange-500' },
] as const;

/**
 * Social proof section with a headline stat and 3 curated testimonial cards.
 * Shown on the landing page below the hero.
 */
const SocialProof: React.FC<SocialProofProps> = ({ visible }) => {
  const { t } = useLanguage();

  return (
    <div
      className={`transition-all duration-700 ease-in-out overflow-hidden ${visible ? 'max-h-[1200px] opacity-100' : 'max-h-0 opacity-0'}`}
    >
      <section className="bg-white py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Stat headline */}
          <div className="text-center mb-12">
            <p className="text-4xl sm:text-5xl font-extrabold text-gray-900">
              {t('landing.socialProof.stat')}
            </p>
            <p className="mt-2 text-lg text-gray-500">
              {t('landing.socialProof.statSub')}
            </p>
          </div>

          {/* Testimonial cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {TESTIMONIALS.map(({ key, initials, color }) => (
              <div
                key={key}
                className="relative bg-gray-50 rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col"
              >
                <Quote size={24} className="text-primary/20 mb-3" />
                <p className="text-gray-700 text-sm leading-relaxed flex-1">
                  {t(`landing.socialProof.${key}.quote`)}
                </p>
                <div className="mt-4 flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} size={16} className="fill-amber-400 text-amber-400" />
                  ))}
                  <span className="ml-1 text-sm font-semibold text-gray-700">5 / 5</span>
                </div>
                <div className="mt-4 flex items-center gap-3">
                  <div
                    className={`h-10 w-10 rounded-full bg-gradient-to-tr ${color} flex items-center justify-center text-white text-xs font-bold`}
                  >
                    {initials}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">
                      {t(`landing.socialProof.${key}.name`)}
                    </p>
                    <p className="text-xs text-gray-500">
                      {t(`landing.socialProof.${key}.role`)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default SocialProof;
