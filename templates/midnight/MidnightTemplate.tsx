import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * Midnight Template — dark-mode inspired with a near-black background
 * and electric blue accents. Unique look for tech/startup roles.
 */
const MidnightTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
  const {
    fullName, headline, email, phone, location, linkedinUrl, portfolioUrl,
    avatarUrl, professionalSummary, experience, education, skills, skillGroups,
    certifications, courses, languages, extraInformation,
    detectedLanguage,

  } = content;


  const labels = getSectionLabels(detectedLanguage);

  return (
    <div className="bg-gray-900 text-gray-100 font-sans leading-relaxed min-h-[297mm] px-10 py-10">
      {/* Header */}
      <header className="mb-8">
        <div className="flex items-center gap-5">
          {avatarUrl && (
            <img src={avatarUrl} alt={fullName} className="w-20 h-20 rounded-full object-cover border-2 border-blue-500 shadow-lg" />
          )}
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">{fullName}</h1>
            {headline && <p className="text-sm text-blue-400 mt-1 font-medium">{headline}</p>}
          </div>
        </div>
        <div className="flex flex-wrap gap-4 mt-4 text-xs text-gray-400">
          {email && <span><i className="fa-solid fa-envelope mr-1 text-blue-400" />{email}</span>}
          {phone && <span><i className="fa-solid fa-phone mr-1 text-blue-400" />{phone}</span>}
          {location && <span><i className="fa-solid fa-location-dot mr-1 text-blue-400" />{location}</span>}
          {linkedinUrl && <a href={ensureHttps(linkedinUrl)} className="hover:text-blue-300"><i className="fa-brands fa-linkedin mr-1 text-blue-400" />{linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
          {portfolioUrl && <a href={ensureHttps(portfolioUrl)} className="hover:text-blue-300"><i className="fa-solid fa-globe mr-1 text-blue-400" />{portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
        </div>
        <div className="h-0.5 bg-gradient-to-r from-blue-500 to-transparent mt-5" />
      </header>

      {/* Summary */}
      {professionalSummary && (
        <section className="mb-7">
          <h2 className="text-xs font-bold uppercase tracking-widest text-blue-400 mb-2">{labels.about}</h2>
          <p className="text-sm text-gray-300 leading-relaxed">{professionalSummary}</p>
        </section>
      )}

      {/* Experience */}
      {experience.length > 0 && (
        <section className="mb-7">
          <h2 className="text-xs font-bold uppercase tracking-widest text-blue-400 mb-4">{labels.experience}</h2>
          {experience.map((exp, i) => (
            <div key={i} className={i > 0 ? 'mt-5 pt-5 border-t border-gray-800' : ''}>
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-sm font-bold text-white">{exp.title}</h3>
                  <p className="text-xs text-blue-400">{exp.company}</p>
                </div>
                <span className="text-[10px] text-gray-500 whitespace-nowrap bg-gray-800 px-2 py-0.5 rounded">{exp.duration}</span>
              </div>
              {exp.bullets.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs text-gray-300">
                  {exp.bullets.map((b, j) => <li key={j} className="pl-3 relative before:content-['▹'] before:absolute before:left-0 before:text-blue-500">{b}</li>)}
                </ul>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Skills */}
      {(skillGroups && skillGroups.length > 0 ? true : skills.length > 0) && (
        <section className="mb-7">
          <h2 className="text-xs font-bold uppercase tracking-widest text-blue-400 mb-3">{labels.skills}</h2>
          {skillGroups && skillGroups.length > 0 ? (
            skillGroups.map((g, i) => (
              <div key={i} className="mb-2">
                <span className="text-[9px] font-bold text-gray-500 uppercase mr-2">{g.category}:</span>
                <span className="text-xs text-gray-300">{g.skills.join(' · ')}</span>
              </div>
            ))
          ) : (
            <div className="flex flex-wrap gap-2">
              {skills.map((s, i) => <span key={i} className="text-[10px] bg-gray-800 text-blue-300 px-2 py-1 rounded border border-gray-700">{s}</span>)}
            </div>
          )}
        </section>
      )}

      {/* Education */}
      {education.length > 0 && (
        <section className="mb-6">
          <h2 className="text-xs font-bold uppercase tracking-widest text-blue-400 mb-3">{labels.education}</h2>
          {education.map((edu, i) => (
            <div key={i} className={`flex justify-between items-baseline ${i > 0 ? 'mt-2' : ''}`}>
              <div>
                <p className="text-sm font-semibold text-white">{edu.degree}</p>
                <p className="text-xs text-gray-400">{edu.school}</p>
              </div>
              <span className="text-[10px] text-gray-500">{edu.year}</span>
            </div>
          ))}
        </section>
      )}

      {/* Certifications & Courses */}
      <div className="flex gap-8 mb-4">
        {certifications.length > 0 && (
          <section className="flex-1">
            <h2 className="text-xs font-bold uppercase tracking-widest text-blue-400 mb-2">{labels.certifications}</h2>
            {certifications.map((c, i) => (
              <div key={i} className="text-xs text-gray-300 flex items-center gap-2">
                {c.badgeUrl && <img src={c.badgeUrl} alt="" className="w-5 h-5 object-contain shrink-0" />}
                <p><span className="font-semibold text-white">{c.name}</span> — {c.issuer}</p>
              </div>
            ))}
          </section>
        )}
        {courses.length > 0 && (
          <section className="flex-1">
            <h2 className="text-xs font-bold uppercase tracking-widest text-blue-400 mb-2">{labels.courses}</h2>
            {courses.map((c, i) => <p key={i} className="text-xs text-gray-300"><span className="font-semibold text-white">{c.name}</span> — {c.institution}</p>)}
          </section>
        )}
      </div>

      {languages.length > 0 && (
        <section className="mb-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-blue-400 mb-2">{labels.languages}</h2>
          <p className="text-xs text-gray-400">{languages.join(' · ')}</p>
        </section>
      )}

      {extraInformation && (
        <section>
          <h2 className="text-xs font-bold uppercase tracking-widest text-blue-400 mb-1">{labels.additional}</h2>
          <p className="text-xs text-gray-400">{extraInformation}</p>
        </section>
      )}
    </div>
  );
};

export default MidnightTemplate;
