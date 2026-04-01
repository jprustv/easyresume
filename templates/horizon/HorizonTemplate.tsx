import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * Horizon Template — gradient header (indigo → violet), modern sans-serif,
 * timeline-style experience section with connecting dots.
 */
const HorizonTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
  const {
    fullName, headline, email, phone, location, linkedinUrl, portfolioUrl,
    avatarUrl, professionalSummary, experience, education, skills, skillGroups,
    certifications, courses, languages, extraInformation,
    detectedLanguage,

  } = content;


  const labels = getSectionLabels(detectedLanguage);

  return (
    <div className="bg-white text-gray-900 font-sans leading-relaxed min-h-[297mm]">
      {/* Gradient Header */}
      <header className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-10 py-8">
        <div className="flex items-center gap-5">
          {avatarUrl && (
            <img src={avatarUrl} alt={fullName} className="w-20 h-20 rounded-2xl object-cover border-2 border-white/30 shadow-lg" />
          )}
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">{fullName}</h1>
            {headline && <p className="text-indigo-200 text-sm mt-1">{headline}</p>}
          </div>
        </div>
        <div className="flex flex-wrap gap-4 mt-4 text-xs text-indigo-200">
          {email && <span><i className="fa-solid fa-envelope mr-1" />{email}</span>}
          {phone && <span><i className="fa-solid fa-phone mr-1" />{phone}</span>}
          {location && <span><i className="fa-solid fa-location-dot mr-1" />{location}</span>}
          {linkedinUrl && <a href={ensureHttps(linkedinUrl)} className="hover:text-white"><i className="fa-brands fa-linkedin mr-1" />{linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
          {portfolioUrl && <a href={ensureHttps(portfolioUrl)} className="hover:text-white"><i className="fa-solid fa-globe mr-1" />{portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
        </div>
      </header>

      <div className="px-10 py-8">
        {/* Summary */}
        {professionalSummary && (
          <section className="mb-7">
            <p className="text-sm text-gray-700 leading-relaxed border-l-4 border-indigo-400 pl-4">{professionalSummary}</p>
          </section>
        )}

        {/* Experience — timeline */}
        {experience.length > 0 && (
          <section className="mb-7">
            <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-600 mb-4">{labels.experience}</h2>
            <div className="relative pl-6">
              <div className="absolute left-1.5 top-1 bottom-0 w-0.5 bg-indigo-200" />
              {experience.map((exp, i) => (
                <div key={i} className={`relative ${i > 0 ? 'mt-5' : ''}`}>
                  <div className="absolute -left-[18px] top-1 w-3 h-3 rounded-full bg-indigo-500 border-2 border-white shadow" />
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-sm font-bold text-gray-900">{exp.title}</h3>
                      <p className="text-xs text-indigo-500 font-medium">{exp.company}</p>
                    </div>
                    <span className="text-[10px] text-gray-400 whitespace-nowrap ml-3 bg-indigo-50 px-2 py-0.5 rounded">{exp.duration}</span>
                  </div>
                  {exp.bullets.length > 0 && (
                    <ul className="mt-2 space-y-1 text-xs text-gray-700">
                      {exp.bullets.map((b, j) => <li key={j} className="pl-3 relative before:content-['–'] before:absolute before:left-0 before:text-indigo-400">{b}</li>)}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Two columns: Education + Skills */}
        <div className="flex gap-8 mb-7">
          {education.length > 0 && (
            <section className="flex-1">
              <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-600 mb-3">{labels.education}</h2>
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
              <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-600 mb-3">{labels.skills}</h2>
              {skillGroups && skillGroups.length > 0 ? (
                skillGroups.map((g, i) => (
                  <div key={i} className="mb-2">
                    <p className="text-[9px] font-bold text-gray-500 uppercase mb-1">{g.category}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {g.skills.map((s, j) => <span key={j} className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded">{s}</span>)}
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {skills.map((s, i) => <span key={i} className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded">{s}</span>)}
                </div>
              )}
            </section>
          )}
        </div>

        {/* Remaining sections */}
        {certifications.length > 0 && (
          <section className="mb-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-600 mb-2">{labels.certifications}</h2>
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
            <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-600 mb-2">{labels.courses}</h2>
            {courses.map((c, i) => <p key={i} className="text-[10px] text-gray-700"><span className="font-semibold">{c.name}</span> — {c.institution}, {c.year}</p>)}
          </section>
        )}
        {languages.length > 0 && (
          <section className="mb-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-600 mb-2">{labels.languages}</h2>
            <p className="text-xs text-gray-600">{languages.join(' · ')}</p>
          </section>
        )}
        {extraInformation && (
          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-600 mb-1">{labels.additional}</h2>
            <p className="text-xs text-gray-700">{extraInformation}</p>
          </section>
        )}
      </div>
    </div>
  );
};

export default HorizonTemplate;
