import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * Minimal Template — maximum whitespace, grayscale only, typography-driven.
 * No color accents, no icons, relying purely on hierarchy and spacing.
 */
const MinimalTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
  const {
    fullName,
    headline,
    email,
    phone,
    location,
    linkedinUrl,
    portfolioUrl,
    professionalSummary,
    experience,
    education,
    skills,
    certifications,
    courses,
    languages,
    extraInformation,
    detectedLanguage,

  } = content;


  const labels = getSectionLabels(detectedLanguage);

  const contactParts: (string | React.ReactElement)[] = [];
  if (email) contactParts.push(email);
  if (phone) contactParts.push(phone);
  if (location) contactParts.push(location);
  if (linkedinUrl) contactParts.push(
    <a key="li" href={ensureHttps(linkedinUrl)} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-gray-600">{linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>
  );
  if (portfolioUrl) contactParts.push(
    <a key="pf" href={ensureHttps(portfolioUrl)} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-gray-600">{portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>
  );

  return (
    <div className="bg-white text-gray-900 px-16 py-14 font-sans leading-relaxed">
      {/* ── Header ── */}
      <header className="mb-10">
        <h1 className="text-4xl font-light tracking-tight text-gray-900">{fullName}</h1>
        {headline && (
          <p className="text-sm text-gray-500 mt-2 tracking-wide">{headline}</p>
        )}
        {contactParts.length > 0 && (
          <p className="text-xs text-gray-400 mt-3">
            {contactParts.map((part, i) => (
              <React.Fragment key={i}>
                {i > 0 && '  ·  '}
                {part}
              </React.Fragment>
            ))}
          </p>
        )}
      </header>

      {/* ── Professional Summary ── */}
      {professionalSummary && (
        <section className="mb-8">
          <p className="text-sm text-gray-600 leading-relaxed">{professionalSummary}</p>
        </section>
      )}

      {/* ── Experience ── */}
      {experience.length > 0 && (
        <section className="mb-8">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.2em] text-gray-400 mb-4">{labels.experience}</h2>
          {experience.map((exp, i) => (
            <div key={i} className={i > 0 ? 'mt-5' : ''}>
              <div className="flex justify-between items-baseline">
                <h3 className="text-sm font-medium text-gray-900">{exp.title}</h3>
                <span className="text-xs text-gray-400 whitespace-nowrap">{exp.duration}</span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">{exp.company}</p>
              {exp.bullets.length > 0 && (
                <ul className="mt-2 space-y-1 text-sm text-gray-600">
                  {exp.bullets.map((b, j) => (
                    <li key={j} className="pl-4 relative before:content-['–'] before:absolute before:left-0 before:text-gray-300">
                      {b}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </section>
      )}

      {/* ── Education ── */}
      {education.length > 0 && (
        <section className="mb-8">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.2em] text-gray-400 mb-4">{labels.education}</h2>
          {education.map((edu, i) => (
            <div key={i} className={`flex justify-between items-baseline ${i > 0 ? 'mt-2' : ''}`}>
              <div>
                <span className="text-sm font-medium text-gray-900">{edu.degree}</span>
                <span className="text-sm text-gray-500"> — {edu.school}</span>
              </div>
              <span className="text-xs text-gray-400">{edu.year}</span>
            </div>
          ))}
        </section>
      )}

      {/* ── Skills ── */}
      {skills.length > 0 && (
        <section className="mb-8">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.2em] text-gray-400 mb-3">{labels.skills}</h2>
          <p className="text-sm text-gray-600">{skills.join('  ·  ')}</p>
        </section>
      )}

      {/* ── Certifications ── */}
      {certifications.length > 0 && (
        <section className="mb-8">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.2em] text-gray-400 mb-3">{labels.certifications}</h2>
          {certifications.map((cert, i) => (
            <div key={i} className="text-sm text-gray-600 flex items-center gap-2">
              {cert.badgeUrl && <img src={cert.badgeUrl} alt="" className="w-6 h-6 object-contain shrink-0" />}
              <p>{cert.name} — {cert.issuer}, {cert.year}</p>
            </div>
          ))}
        </section>
      )}

      {/* ── Courses ── */}
      {courses.length > 0 && (
        <section className="mb-8">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.2em] text-gray-400 mb-3">{labels.courses}</h2>
          {courses.map((course, i) => (
            <p key={i} className="text-sm text-gray-600">
              {course.name} — {course.institution}, {course.year}
            </p>
          ))}
        </section>
      )}

      {/* ── Languages ── */}
      {languages.length > 0 && (
        <section className="mb-8">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.2em] text-gray-400 mb-3">{labels.languages}</h2>
          <p className="text-sm text-gray-600">{languages.join('  ·  ')}</p>
        </section>
      )}

      {/* ── Extra Information ── */}
      {extraInformation && (
        <section className="mb-8">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.2em] text-gray-400 mb-3">{labels.additional}</h2>
          <p className="text-sm text-gray-600">{extraInformation}</p>
        </section>
      )}
    </div>
  );
};

export default MinimalTemplate;
