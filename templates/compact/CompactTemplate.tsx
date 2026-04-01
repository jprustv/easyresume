import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * Compact Template — dense, information-rich layout for experienced professionals.
 * Two-column body with a narrow left rail for contact/skills and wide right for content.
 * Uses small font sizes and tight spacing to fit maximum content on one page.
 */
const CompactTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
  const {
    fullName, headline, email, phone, location, linkedinUrl, portfolioUrl,
    avatarUrl, professionalSummary, experience, education, skills, skillGroups,
    certifications, courses, languages, extraInformation,
    detectedLanguage,

  } = content;


  const labels = getSectionLabels(detectedLanguage);

  return (
    <div className="bg-white text-gray-900 font-sans leading-snug min-h-[297mm]">
      {/* Header */}
      <header className="bg-slate-700 text-white px-8 py-5">
        <div className="flex items-center gap-4">
          {avatarUrl && (
            <img src={avatarUrl} alt={fullName} className="w-16 h-16 rounded-full object-cover border-2 border-slate-400" />
          )}
          <div className="flex-1">
            <h1 className="text-xl font-bold tracking-tight">{fullName}</h1>
            {headline && <p className="text-xs text-slate-300 mt-0.5">{headline}</p>}
          </div>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-[10px] text-slate-300">
          {email && <span><i className="fa-solid fa-envelope mr-1" />{email}</span>}
          {phone && <span><i className="fa-solid fa-phone mr-1" />{phone}</span>}
          {location && <span><i className="fa-solid fa-location-dot mr-1" />{location}</span>}
          {linkedinUrl && <a href={ensureHttps(linkedinUrl)} className="hover:text-white"><i className="fa-brands fa-linkedin mr-1" />{linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
          {portfolioUrl && <a href={ensureHttps(portfolioUrl)} className="hover:text-white"><i className="fa-solid fa-globe mr-1" />{portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
        </div>
      </header>

      <div className="flex">
        {/* Left Rail */}
        <aside className="w-48 bg-slate-50 px-4 py-5 flex-shrink-0 border-r border-slate-200">
          {(skillGroups && skillGroups.length > 0 ? true : skills.length > 0) && (
            <div className="mb-4">
              <h3 className="text-[9px] font-bold uppercase tracking-widest text-slate-500 mb-2">{labels.skills}</h3>
              {skillGroups && skillGroups.length > 0 ? (
                skillGroups.map((g, i) => (
                  <div key={i} className="mb-2">
                    <p className="text-[8px] font-bold text-slate-600 uppercase mb-1">{g.category}</p>
                    <div className="flex flex-wrap gap-1">
                      {g.skills.map((s, j) => <span key={j} className="text-[8px] bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded">{s}</span>)}
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-wrap gap-1">
                  {skills.map((s, i) => <span key={i} className="text-[8px] bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded">{s}</span>)}
                </div>
              )}
            </div>
          )}
          {languages.length > 0 && (
            <div className="mb-4">
              <h3 className="text-[9px] font-bold uppercase tracking-widest text-slate-500 mb-2">{labels.languages}</h3>
              <ul className="text-[9px] text-slate-700 space-y-0.5">
                {languages.map((l, i) => <li key={i}>{l}</li>)}
              </ul>
            </div>
          )}
          {certifications.length > 0 && (
            <div className="mb-4">
              <h3 className="text-[9px] font-bold uppercase tracking-widest text-slate-500 mb-2">{labels.certifications}</h3>
              {certifications.map((c, i) => (
                <div key={i} className="text-[9px] text-slate-700 mb-1 flex items-start gap-1.5">
                  {c.badgeUrl && <img src={c.badgeUrl} alt="" className="w-4 h-4 object-contain shrink-0" />}
                  <div>
                    <p className="font-semibold">{c.name}</p>
                    <p className="text-slate-500">{c.issuer}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* Main Content */}
        <main className="flex-1 px-6 py-5">
          {professionalSummary && (
            <section className="mb-4">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">{labels.summary}</h2>
              <p className="text-xs text-gray-700 leading-relaxed">{professionalSummary}</p>
            </section>
          )}
          {experience.length > 0 && (
            <section className="mb-4">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">{labels.experience}</h2>
              {experience.map((exp, i) => (
                <div key={i} className={i > 0 ? 'mt-3' : ''}>
                  <div className="flex justify-between items-baseline">
                    <h3 className="text-xs font-bold text-gray-900">{exp.title} <span className="font-normal text-slate-500">at {exp.company}</span></h3>
                    <span className="text-[9px] text-slate-400 whitespace-nowrap ml-2">{exp.duration}</span>
                  </div>
                  {exp.bullets.length > 0 && (
                    <ul className="mt-1 space-y-0.5 text-[10px] text-gray-700 list-disc list-inside">
                      {exp.bullets.map((b, j) => <li key={j}>{b}</li>)}
                    </ul>
                  )}
                </div>
              ))}
            </section>
          )}
          {education.length > 0 && (
            <section className="mb-4">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">{labels.education}</h2>
              {education.map((edu, i) => (
                <div key={i} className={`flex justify-between items-baseline ${i > 0 ? 'mt-1' : ''}`}>
                  <div><span className="text-xs font-semibold">{edu.degree}</span> <span className="text-[10px] text-slate-500">— {edu.school}</span></div>
                  <span className="text-[9px] text-slate-400">{edu.year}</span>
                </div>
              ))}
            </section>
          )}
          {courses.length > 0 && (
            <section className="mb-4">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">{labels.courses}</h2>
              {courses.map((c, i) => (
                <p key={i} className="text-[10px] text-gray-700"><span className="font-semibold">{c.name}</span> — {c.institution}, {c.year}</p>
              ))}
            </section>
          )}
          {extraInformation && (
            <section>
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">{labels.additional}</h2>
              <p className="text-[10px] text-gray-700">{extraInformation}</p>
            </section>
          )}
        </main>
      </div>
    </div>
  );
};

export default CompactTemplate;
