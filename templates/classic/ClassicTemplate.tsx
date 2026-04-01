import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * Classic Template — traditional resume style with serif-influenced headings,
 * horizontal dividers, conservative colors, emphasis on chronological experience.
 */
const ClassicTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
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

  return (
    <div className="bg-white text-gray-900 px-12 py-10 font-serif leading-relaxed">
      {/* ── Header ── */}
      <header className="text-center mb-6">
        <h1 className="text-3xl font-bold tracking-wide uppercase text-gray-900">{fullName}</h1>
        {headline && <p className="text-sm text-gray-600 mt-1 italic">{headline}</p>}
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-3 text-xs text-gray-600">
          {email && <span>{email}</span>}
          {phone && <span>{phone}</span>}
          {location && <span>{location}</span>}
          {linkedinUrl && <a href={ensureHttps(linkedinUrl)} target="_blank" rel="noopener noreferrer" className="text-gray-600 hover:text-blue-700">{linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
          {portfolioUrl && <a href={ensureHttps(portfolioUrl)} target="_blank" rel="noopener noreferrer" className="text-gray-600 hover:text-blue-700">{portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
        </div>
      </header>

      <hr className="border-gray-400 mb-5" />

      {/* ── Professional Summary ── */}
      {professionalSummary && (
        <section className="mb-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-800 border-b border-gray-300 pb-1 mb-2">{labels.summary}</h2>
          <p className="text-sm text-gray-700 leading-relaxed">{professionalSummary}</p>
        </section>
      )}

      {/* ── Experience ── */}
      {experience.length > 0 && (
        <section className="mb-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-800 border-b border-gray-300 pb-1 mb-3">{labels.professionalExperience}</h2>
          {experience.map((exp, i) => (
            <div key={i} className={i > 0 ? 'mt-4' : ''}>
              <div className="flex justify-between items-baseline">
                <div>
                  <span className="text-sm font-bold text-gray-900">{exp.title}</span>
                  <span className="text-sm text-gray-600"> — {exp.company}</span>
                </div>
                <span className="text-xs text-gray-500 italic whitespace-nowrap">{exp.duration}</span>
              </div>
              {exp.bullets.length > 0 && (
                <ul className="list-disc list-outside ml-5 mt-1 space-y-0.5 text-sm text-gray-700">
                  {exp.bullets.map((b, j) => (
                    <li key={j}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </section>
      )}

      {/* ── Education ── */}
      {education.length > 0 && (
        <section className="mb-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-800 border-b border-gray-300 pb-1 mb-3">{labels.education}</h2>
          {education.map((edu, i) => (
            <div key={i} className={`flex justify-between items-baseline ${i > 0 ? 'mt-2' : ''}`}>
              <div>
                <span className="text-sm font-bold text-gray-900">{edu.degree}</span>
                <span className="text-sm text-gray-600"> — {edu.school}</span>
              </div>
              <span className="text-xs text-gray-500 italic">{edu.year}</span>
            </div>
          ))}
        </section>
      )}

      {/* ── Skills ── */}
      {skills.length > 0 && (
        <section className="mb-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-800 border-b border-gray-300 pb-1 mb-2">{labels.skills}</h2>
          <p className="text-sm text-gray-700">{skills.join(' · ')}</p>
        </section>
      )}

      {/* ── Certifications ── */}
      {certifications.length > 0 && (
        <section className="mb-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-800 border-b border-gray-300 pb-1 mb-2">{labels.certifications}</h2>
          {certifications.map((cert, i) => (
            <div key={i} className="text-sm text-gray-700 flex items-center gap-2">
              {cert.badgeUrl && <img src={cert.badgeUrl} alt="" className="w-6 h-6 object-contain shrink-0" />}
              <p>
                <span className="font-semibold">{cert.name}</span> — {cert.issuer}, {cert.year}
              </p>
            </div>
          ))}
        </section>
      )}

      {/* ── Courses ── */}
      {courses.length > 0 && (
        <section className="mb-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-800 border-b border-gray-300 pb-1 mb-2">{labels.courses}</h2>
          {courses.map((course, i) => (
            <p key={i} className="text-sm text-gray-700">
              <span className="font-semibold">{course.name}</span> — {course.institution}, {course.year}
            </p>
          ))}
        </section>
      )}

      {/* ── Languages ── */}
      {languages.length > 0 && (
        <section className="mb-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-800 border-b border-gray-300 pb-1 mb-2">{labels.languages}</h2>
          <p className="text-sm text-gray-700">{languages.join(' · ')}</p>
        </section>
      )}

      {/* ── Extra Information ── */}
      {extraInformation && (
        <section className="mb-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-800 border-b border-gray-300 pb-1 mb-2">{labels.additionalInfo}</h2>
          <p className="text-sm text-gray-700">{extraInformation}</p>
        </section>
      )}
    </div>
  );
};

export default ClassicTemplate;
