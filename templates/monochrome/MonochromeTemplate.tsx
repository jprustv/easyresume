import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * Monochrome Template — strictly black, white, and gray.
 * Clean ATS-friendly layout with no color distractions, perfect print rendering.
 * Uses only typography hierarchy for emphasis.
 */
const MonochromeTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
  const {
    fullName, headline, email, phone, location, linkedinUrl, portfolioUrl,
    avatarUrl, professionalSummary, experience, education, skills, skillGroups,
    certifications, courses, languages, extraInformation,
    detectedLanguage,

  } = content;


  const labels = getSectionLabels(detectedLanguage);

  return (
    <div className="bg-white text-gray-900 font-sans leading-relaxed min-h-[297mm] px-12 py-10">
      {/* Header */}
      <header className="mb-6 pb-5 border-b-2 border-black">
        <div className="flex items-center gap-5">
          {avatarUrl && (
            <img src={avatarUrl} alt={fullName} className="w-16 h-16 rounded-full object-cover border border-gray-400 grayscale" />
          )}
          <div>
            <h1 className="text-2xl font-black text-black uppercase tracking-wide">{fullName}</h1>
            {headline && <p className="text-sm text-gray-600 mt-0.5">{headline}</p>}
          </div>
        </div>
        <div className="flex flex-wrap gap-4 mt-3 text-[10px] text-gray-500">
          {email && <span>{email}</span>}
          {phone && <span>{phone}</span>}
          {location && <span>{location}</span>}
          {linkedinUrl && <a href={ensureHttps(linkedinUrl)} className="underline">{linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
          {portfolioUrl && <a href={ensureHttps(portfolioUrl)} className="underline">{portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
        </div>
      </header>

      {/* Summary */}
      {professionalSummary && (
        <section className="mb-6">
          <h2 className="text-[10px] font-black uppercase tracking-widest text-black mb-2">{labels.summary}</h2>
          <p className="text-sm text-gray-700 leading-relaxed">{professionalSummary}</p>
        </section>
      )}

      {/* Experience */}
      {experience.length > 0 && (
        <section className="mb-6">
          <h2 className="text-[10px] font-black uppercase tracking-widest text-black mb-3">{labels.experience}</h2>
          {experience.map((exp, i) => (
            <div key={i} className={i > 0 ? 'mt-4 pt-4 border-t border-gray-300' : ''}>
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-sm font-bold text-black">{exp.title}</h3>
                  <p className="text-xs text-gray-600">{exp.company}</p>
                </div>
                <span className="text-[10px] text-gray-500 whitespace-nowrap">{exp.duration}</span>
              </div>
              {exp.bullets.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs text-gray-700 list-disc list-inside">
                  {exp.bullets.map((b, j) => <li key={j}>{b}</li>)}
                </ul>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Education */}
      {education.length > 0 && (
        <section className="mb-6">
          <h2 className="text-[10px] font-black uppercase tracking-widest text-black mb-3">{labels.education}</h2>
          {education.map((edu, i) => (
            <div key={i} className={`flex justify-between items-baseline ${i > 0 ? 'mt-2' : ''}`}>
              <div>
                <p className="text-sm font-bold text-black">{edu.degree}</p>
                <p className="text-xs text-gray-500">{edu.school}</p>
              </div>
              <span className="text-[10px] text-gray-500">{edu.year}</span>
            </div>
          ))}
        </section>
      )}

      {/* Skills */}
      {(skillGroups && skillGroups.length > 0 ? true : skills.length > 0) && (
        <section className="mb-6">
          <h2 className="text-[10px] font-black uppercase tracking-widest text-black mb-2">{labels.skills}</h2>
          {skillGroups && skillGroups.length > 0 ? (
            skillGroups.map((g, i) => (
              <div key={i} className="mb-1">
                <span className="text-[10px] font-bold text-gray-600 uppercase">{g.category}: </span>
                <span className="text-xs text-gray-700">{g.skills.join(', ')}</span>
              </div>
            ))
          ) : (
            <p className="text-xs text-gray-700">{skills.join(' | ')}</p>
          )}
        </section>
      )}

      {/* Certifications & Courses */}
      {certifications.length > 0 && (
        <section className="mb-4">
          <h2 className="text-[10px] font-black uppercase tracking-widest text-black mb-2">{labels.certifications}</h2>
          {certifications.map((c, i) => (
            <div key={i} className="text-xs text-gray-700 flex items-center gap-2">
              {c.badgeUrl && <img src={c.badgeUrl} alt="" className="w-5 h-5 object-contain shrink-0" />}
              <p>{c.name} — {c.issuer}, {c.year}</p>
            </div>
          ))}
        </section>
      )}
      {courses.length > 0 && (
        <section className="mb-4">
          <h2 className="text-[10px] font-black uppercase tracking-widest text-black mb-2">{labels.courses}</h2>
          {courses.map((c, i) => <p key={i} className="text-xs text-gray-700">{c.name} — {c.institution}, {c.year}</p>)}
        </section>
      )}

      {/* Footer row */}
      {languages.length > 0 && (
        <section className="mb-4">
          <h2 className="text-[10px] font-black uppercase tracking-widest text-black mb-1">{labels.languages}</h2>
          <p className="text-xs text-gray-600">{languages.join(' | ')}</p>
        </section>
      )}
      {extraInformation && (
        <section>
          <h2 className="text-[10px] font-black uppercase tracking-widest text-black mb-1">{labels.additionalInfo}</h2>
          <p className="text-xs text-gray-700">{extraInformation}</p>
        </section>
      )}
    </div>
  );
};

export default MonochromeTemplate;
