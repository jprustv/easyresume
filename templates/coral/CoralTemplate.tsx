import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * Coral Template — warm coral/salmon accent with a soft, approachable aesthetic.
 * Single-column layout with rounded card sections and icon-based contact details.
 */
const CoralTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
  const {
    fullName, headline, email, phone, location, linkedinUrl, portfolioUrl,
    avatarUrl, professionalSummary, experience, education, skills, skillGroups,
    certifications, courses, languages, extraInformation,
    detectedLanguage,

  } = content;


  const labels = getSectionLabels(detectedLanguage);

  const accent = 'text-rose-600';
  const accentBg = 'bg-rose-50';
  const accentBorder = 'border-rose-200';

  return (
    <div className="bg-white text-gray-900 font-sans leading-relaxed min-h-[297mm] px-10 py-10">
      {/* Header */}
      <header className="text-center mb-8">
        {avatarUrl && (
          <img src={avatarUrl} alt={fullName} className="w-24 h-24 rounded-full object-cover mx-auto mb-3 border-4 border-rose-200 shadow" />
        )}
        <h1 className="text-3xl font-bold text-gray-900">{fullName}</h1>
        {headline && <p className={`text-sm ${accent} mt-1 font-medium`}>{headline}</p>}
        <div className="flex flex-wrap justify-center gap-4 mt-3 text-xs text-gray-500">
          {email && <span><i className="fa-solid fa-envelope mr-1 text-rose-400" />{email}</span>}
          {phone && <span><i className="fa-solid fa-phone mr-1 text-rose-400" />{phone}</span>}
          {location && <span><i className="fa-solid fa-location-dot mr-1 text-rose-400" />{location}</span>}
          {linkedinUrl && <a href={ensureHttps(linkedinUrl)} className="hover:text-rose-600"><i className="fa-brands fa-linkedin mr-1 text-rose-400" />{linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
          {portfolioUrl && <a href={ensureHttps(portfolioUrl)} className="hover:text-rose-600"><i className="fa-solid fa-globe mr-1 text-rose-400" />{portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
        </div>
      </header>

      {/* Summary */}
      {professionalSummary && (
        <section className={`${accentBg} rounded-xl p-5 mb-6 border ${accentBorder}`}>
          <p className="text-sm text-gray-700 leading-relaxed">{professionalSummary}</p>
        </section>
      )}

      {/* Experience */}
      {experience.length > 0 && (
        <section className="mb-6">
          <h2 className={`text-xs font-bold uppercase tracking-widest ${accent} mb-4`}>{labels.experience}</h2>
          {experience.map((exp, i) => (
            <div key={i} className={`${i > 0 ? 'mt-4 pt-4 border-t border-gray-100' : ''}`}>
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-sm font-bold text-gray-900">{exp.title}</h3>
                  <p className="text-xs text-rose-500 font-medium">{exp.company}</p>
                </div>
                <span className="text-[10px] text-gray-400 whitespace-nowrap">{exp.duration}</span>
              </div>
              {exp.bullets.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs text-gray-700">
                  {exp.bullets.map((b, j) => <li key={j} className="pl-3 relative before:content-['•'] before:absolute before:left-0 before:text-rose-400">{b}</li>)}
                </ul>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Two-column: Education + Skills */}
      <div className="flex gap-8 mb-6">
        {education.length > 0 && (
          <section className="flex-1">
            <h2 className={`text-xs font-bold uppercase tracking-widest ${accent} mb-3`}>{labels.education}</h2>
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
            <h2 className={`text-xs font-bold uppercase tracking-widest ${accent} mb-3`}>{labels.skills}</h2>
            {skillGroups && skillGroups.length > 0 ? (
              skillGroups.map((g, i) => (
                <div key={i} className="mb-2">
                  <p className="text-[9px] font-bold text-gray-500 uppercase mb-1">{g.category}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {g.skills.map((s, j) => <span key={j} className={`text-[10px] ${accentBg} ${accent} px-2 py-0.5 rounded-full border ${accentBorder}`}>{s}</span>)}
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {skills.map((s, i) => <span key={i} className={`text-[10px] ${accentBg} ${accent} px-2 py-0.5 rounded-full border ${accentBorder}`}>{s}</span>)}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Certifications, Courses, Languages */}
      {certifications.length > 0 && (
        <section className="mb-4">
          <h2 className={`text-xs font-bold uppercase tracking-widest ${accent} mb-2`}>{labels.certifications}</h2>
          <div className="flex flex-wrap gap-2">
            {certifications.map((c, i) => <span key={i} className="text-[10px] bg-gray-50 text-gray-700 px-2 py-1 rounded border border-gray-100 inline-flex items-center gap-1">{c.badgeUrl && <img src={c.badgeUrl} alt="" className="w-4 h-4 object-contain" />}{c.name} — {c.issuer}</span>)}
          </div>
        </section>
      )}
      {courses.length > 0 && (
        <section className="mb-4">
          <h2 className={`text-xs font-bold uppercase tracking-widest ${accent} mb-2`}>{labels.courses}</h2>
          {courses.map((c, i) => <p key={i} className="text-[10px] text-gray-700"><span className="font-semibold">{c.name}</span> — {c.institution}, {c.year}</p>)}
        </section>
      )}
      {languages.length > 0 && (
        <section className="mb-4">
          <h2 className={`text-xs font-bold uppercase tracking-widest ${accent} mb-2`}>{labels.languages}</h2>
          <p className="text-xs text-gray-600">{languages.join(' · ')}</p>
        </section>
      )}
      {extraInformation && (
        <section>
          <h2 className={`text-xs font-bold uppercase tracking-widest ${accent} mb-2`}>{labels.additional}</h2>
          <p className="text-xs text-gray-700">{extraInformation}</p>
        </section>
      )}
    </div>
  );
};

export default CoralTemplate;
