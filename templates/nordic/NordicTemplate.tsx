import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * Nordic Template — Scandinavian-inspired clean design with ice-blue accents,
 * generous whitespace, and subtle geometric decorations.
 */
const NordicTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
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
      <header className="mb-8">
        <div className="flex items-center gap-5">
          {avatarUrl && (
            <img src={avatarUrl} alt={fullName} className="w-20 h-20 rounded-lg object-cover border border-sky-200" />
          )}
          <div>
            <h1 className="text-2xl font-light text-gray-900 tracking-wide">{fullName}</h1>
            {headline && <p className="text-sm text-sky-600 mt-1 font-medium">{headline}</p>}
          </div>
        </div>
        <div className="flex flex-wrap gap-4 mt-4 text-[10px] text-gray-500">
          {email && <span><i className="fa-solid fa-envelope mr-1 text-sky-400" />{email}</span>}
          {phone && <span><i className="fa-solid fa-phone mr-1 text-sky-400" />{phone}</span>}
          {location && <span><i className="fa-solid fa-location-dot mr-1 text-sky-400" />{location}</span>}
          {linkedinUrl && <a href={ensureHttps(linkedinUrl)} className="hover:text-sky-600"><i className="fa-brands fa-linkedin mr-1 text-sky-400" />{linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
          {portfolioUrl && <a href={ensureHttps(portfolioUrl)} className="hover:text-sky-600"><i className="fa-solid fa-globe mr-1 text-sky-400" />{portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
        </div>
        <div className="h-px bg-gradient-to-r from-sky-300 via-sky-100 to-transparent mt-5" />
      </header>

      {/* Summary */}
      {professionalSummary && (
        <section className="mb-7">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-600 mb-2">{labels.profile}</h2>
          <p className="text-sm text-gray-700 leading-relaxed">{professionalSummary}</p>
        </section>
      )}

      {/* Experience */}
      {experience.length > 0 && (
        <section className="mb-7">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-600 mb-4">{labels.experience}</h2>
          {experience.map((exp, i) => (
            <div key={i} className={i > 0 ? 'mt-5' : ''}>
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">{exp.title}</h3>
                  <p className="text-xs text-sky-500">{exp.company}</p>
                </div>
                <span className="text-[10px] text-gray-400 whitespace-nowrap">{exp.duration}</span>
              </div>
              {exp.bullets.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs text-gray-600">
                  {exp.bullets.map((b, j) => <li key={j} className="pl-3 relative before:content-['—'] before:absolute before:left-0 before:text-sky-300 before:text-[10px]">{b}</li>)}
                </ul>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Two columns */}
      <div className="flex gap-10 mb-7">
        {education.length > 0 && (
          <section className="flex-1">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-600 mb-3">{labels.education}</h2>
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
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-600 mb-3">{labels.skills}</h2>
            {skillGroups && skillGroups.length > 0 ? (
              skillGroups.map((g, i) => (
                <div key={i} className="mb-2">
                  <p className="text-[9px] font-semibold text-gray-500 uppercase mb-1">{g.category}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {g.skills.map((s, j) => <span key={j} className="text-[10px] bg-sky-50 text-sky-700 px-2 py-0.5 rounded border border-sky-100">{s}</span>)}
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {skills.map((s, i) => <span key={i} className="text-[10px] bg-sky-50 text-sky-700 px-2 py-0.5 rounded border border-sky-100">{s}</span>)}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Certifications */}
      {certifications.length > 0 && (
        <section className="mb-5">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-600 mb-2">{labels.certifications}</h2>
          <div className="flex flex-wrap gap-2">
            {certifications.map((c, i) => (
              <div key={i} className="bg-sky-50 rounded px-3 py-1.5 border border-sky-100 flex items-start gap-2">
                {c.badgeUrl && <img src={c.badgeUrl} alt="" className="w-5 h-5 object-contain shrink-0" />}
                <div>
                  <p className="text-[10px] font-semibold text-gray-800">{c.name}</p>
                  <p className="text-[9px] text-gray-500">{c.issuer}, {c.year}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {courses.length > 0 && (
        <section className="mb-4">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-600 mb-2">{labels.courses}</h2>
          {courses.map((c, i) => <p key={i} className="text-[10px] text-gray-700"><span className="font-semibold">{c.name}</span> — {c.institution}, {c.year}</p>)}
        </section>
      )}

      {languages.length > 0 && (
        <section className="mb-4">
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-600 mb-2">{labels.languages}</h2>
          <p className="text-xs text-gray-600">{languages.join(' · ')}</p>
        </section>
      )}

      {extraInformation && (
        <section>
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-sky-600 mb-1">{labels.additional}</h2>
          <p className="text-xs text-gray-700">{extraInformation}</p>
        </section>
      )}
    </div>
  );
};

export default NordicTemplate;
