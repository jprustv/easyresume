import React from 'react';
import type { CoverLetterContent } from '../../types';

/**
 * Modern Cover Letter — matches the Modern resume template styling.
 *
 * Design: slate/blue accents, sans-serif, full-width letterhead, clean layout.
 * Uses Tailwind utility classes rendered via CDN in Lambda.
 */
const ModernCoverLetter: React.FC<{ content: CoverLetterContent }> = ({ content }) => {
  const {
    greeting,
    opening,
    bodyParagraphs,
    closing,
    signOff,
    fullName,
    email,
    phone,
  } = content;

  return (
    <div className="bg-white text-slate-900 px-12 py-10 font-sans leading-relaxed">
      {/* ── Letterhead ── */}
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">{fullName}</h1>
        <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2 text-sm text-slate-600">
          {email && (
            <span>
              <i className="fa-solid fa-envelope mr-1 text-slate-400" />
              {email}
            </span>
          )}
          {phone && (
            <span>
              <i className="fa-solid fa-phone mr-1 text-slate-400" />
              {phone}
            </span>
          )}
        </div>
        <hr className="mt-4 border-slate-200" />
      </header>

      {/* ── Body ── */}
      <section className="space-y-4 text-base text-slate-800">
        <p className="font-medium">{greeting}</p>
        <p>{opening}</p>
        {bodyParagraphs.map((paragraph, idx) => (
          <p key={idx}>{paragraph}</p>
        ))}
        <p>{closing}</p>
      </section>

      {/* ── Sign-off ── */}
      <footer className="mt-8">
        <p className="text-slate-800">{signOff}</p>
        <p className="mt-2 font-semibold text-slate-900">{fullName}</p>
      </footer>
    </div>
  );
};

export default ModernCoverLetter;
