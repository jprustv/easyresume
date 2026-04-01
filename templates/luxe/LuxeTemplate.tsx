import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * Luxe Template — premium matte-black and gold styling.
 * Centered header with decorative gold rules, columned layout below.
 * Designed for senior executives, directors, and C-suite profiles.
 */
const LuxeTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
  const {
    fullName, headline, email, phone, location, linkedinUrl, portfolioUrl,
    avatarUrl, professionalSummary, experience, education, skills, skillGroups,
    certifications, courses, languages, extraInformation,
    detectedLanguage,

  } = content;


  const labels = getSectionLabels(detectedLanguage);

  const gold = '#C9A84C';

  return (
    <div className="bg-white text-gray-900 font-serif leading-relaxed min-h-[297mm]">
      {/* Header */}
      <header className="text-center px-10 py-10" style={{ backgroundColor: '#1a1a1a' }}>
        {avatarUrl && (
          <img src={avatarUrl} alt={fullName} className="w-24 h-24 rounded-full object-cover mx-auto mb-4 border-2" style={{ borderColor: gold }} />
        )}
        <h1 className="text-3xl font-bold text-white tracking-widest uppercase">{fullName}</h1>
        {headline && <p className="text-sm mt-2 tracking-wider" style={{ color: gold }}>{headline}</p>}
        <div className="flex justify-center mt-4">
          <div className="w-16 h-0.5" style={{ backgroundColor: gold }} />
        </div>
        <div className="flex flex-wrap justify-center gap-4 mt-4 text-[10px] text-gray-400">
          {email && <span>{email}</span>}
          {phone && <span>{phone}</span>}
          {location && <span>{location}</span>}
          {linkedinUrl && <a href={ensureHttps(linkedinUrl)} className="hover:text-white">{linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
          {portfolioUrl && <a href={ensureHttps(portfolioUrl)} className="hover:text-white">{portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
        </div>
      </header>

      <div className="px-10 py-8">
        {/* Summary */}
        {professionalSummary && (
          <section className="mb-7 text-center">
            <p className="text-sm text-gray-700 leading-relaxed max-w-2xl mx-auto italic">{professionalSummary}</p>
            <div className="flex justify-center mt-4">
              <div className="w-10 h-px" style={{ backgroundColor: gold }} />
            </div>
          </section>
        )}

        {/* Experience */}
        {experience.length > 0 && (
          <section className="mb-7">
            <h2 className="text-xs font-bold uppercase tracking-[0.25em] text-center mb-5" style={{ color: gold }}>{labels.experience}</h2>
            {experience.map((exp, i) => (
              <div key={i} className={i > 0 ? 'mt-5 pt-5 border-t border-gray-200' : ''}>
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">{exp.title}</h3>
                    <p className="text-xs font-medium" style={{ color: gold }}>{exp.company}</p>
                  </div>
                  <span className="text-[10px] text-gray-400 whitespace-nowrap">{exp.duration}</span>
                </div>
                {exp.bullets.length > 0 && (
                  <ul className="mt-2 space-y-1 text-xs text-gray-700">
                    {exp.bullets.map((b, j) => <li key={j} className="pl-4 relative before:content-['◆'] before:absolute before:left-0 before:text-[8px] before:top-0.5" style={{ '--tw-content': undefined } as any}><span className="absolute left-0 text-[8px] top-0.5" style={{ color: gold }}>◆</span><span className="pl-4">{b}</span></li>)}
                  </ul>
                )}
              </div>
            ))}
          </section>
        )}

        {/* Two columns */}
        <div className="flex gap-8 mb-7">
          {education.length > 0 && (
            <section className="flex-1">
              <h2 className="text-xs font-bold uppercase tracking-[0.25em] mb-3" style={{ color: gold }}>{labels.education}</h2>
              {education.map((edu, i) => (
                <div key={i} className={i > 0 ? 'mt-2' : ''}>
                  <p className="text-sm font-semibold text-gray-900">{edu.degree}</p>
                  <p className="text-xs text-gray-500">{edu.school} — {edu.year}</p>
                </div>
              ))}
            </section>
          )}
          {(skillGroups && skillGroups.length > 0 ? true : skills.length > 0) && (
            <section className="flex-1">
              <h2 className="text-xs font-bold uppercase tracking-[0.25em] mb-3" style={{ color: gold }}>{labels.expertise}</h2>
              {skillGroups && skillGroups.length > 0 ? (
                skillGroups.map((g, i) => (
                  <div key={i} className="mb-2">
                    <p className="text-[9px] font-bold text-gray-500 uppercase">{g.category}</p>
                    <p className="text-xs text-gray-700">{g.skills.join(' · ')}</p>
                  </div>
                ))
              ) : (
                <p className="text-xs text-gray-700">{skills.join(' · ')}</p>
              )}
            </section>
          )}
        </div>

        {/* Certifications */}
        {certifications.length > 0 && (
          <section className="mb-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.25em] mb-2" style={{ color: gold }}>{labels.certifications}</h2>
            {certifications.map((c, i) => (
              <div key={i} className="text-xs text-gray-700 flex items-center gap-2">
                {c.badgeUrl && <img src={c.badgeUrl} alt="" className="w-5 h-5 object-contain shrink-0" />}
                <p><span className="font-semibold">{c.name}</span> — {c.issuer}, {c.year}</p>
              </div>
            ))}
          </section>
        )}
        {courses.length > 0 && (
          <section className="mb-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.25em] mb-2" style={{ color: gold }}>{labels.courses}</h2>
            {courses.map((c, i) => <p key={i} className="text-[10px] text-gray-700"><span className="font-semibold">{c.name}</span> — {c.institution}</p>)}
          </section>
        )}
        {languages.length > 0 && (
          <section className="mb-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.25em] mb-2" style={{ color: gold }}>{labels.languages}</h2>
            <p className="text-xs text-gray-600">{languages.join(' · ')}</p>
          </section>
        )}
        {extraInformation && (
          <section>
            <h2 className="text-xs font-bold uppercase tracking-[0.25em] mb-1" style={{ color: gold }}>{labels.additional}</h2>
            <p className="text-xs text-gray-700">{extraInformation}</p>
          </section>
        )}
      </div>
    </div>
  );
};

export default LuxeTemplate;
