import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * Infographic Template — data-visualization inspired with colored bars,
 * percentage meters, and visual skill indicators. Great for marketing/design roles.
 */
const InfographicTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
  const {
    fullName, headline, email, phone, location, linkedinUrl, portfolioUrl,
    avatarUrl, professionalSummary, experience, education, skills, skillGroups,
    certifications, courses, languages, extraInformation,
    detectedLanguage,

  } = content;


  const labels = getSectionLabels(detectedLanguage);

  return (
    <div className="bg-white text-gray-900 font-sans leading-relaxed flex min-h-[297mm]">
      {/* Left Sidebar */}
      <aside className="w-72 bg-cyan-700 text-white px-6 py-10 flex-shrink-0">
        {avatarUrl && (
          <div className="flex justify-center mb-5">
            <img src={avatarUrl} alt={fullName} className="w-28 h-28 rounded-2xl object-cover border-3 border-cyan-300 shadow-lg" />
          </div>
        )}
        <h1 className="text-xl font-extrabold text-center">{fullName}</h1>
        {headline && <p className="text-[10px] text-cyan-200 text-center mt-1 uppercase tracking-wider font-bold">{headline}</p>}

        {/* Contact */}
        <div className="mt-6 space-y-2">
          <h3 className="text-[9px] font-bold uppercase tracking-widest text-cyan-300 mb-2">{labels.contact}</h3>
          {email && <p className="text-[10px] text-cyan-100"><i className="fa-solid fa-envelope mr-2 text-cyan-300" />{email}</p>}
          {phone && <p className="text-[10px] text-cyan-100"><i className="fa-solid fa-phone mr-2 text-cyan-300" />{phone}</p>}
          {location && <p className="text-[10px] text-cyan-100"><i className="fa-solid fa-location-dot mr-2 text-cyan-300" />{location}</p>}
          {linkedinUrl && <p className="text-[10px] text-cyan-100"><i className="fa-brands fa-linkedin mr-2 text-cyan-300" /><a href={ensureHttps(linkedinUrl)} className="hover:text-white">{linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}</a></p>}
          {portfolioUrl && <p className="text-[10px] text-cyan-100"><i className="fa-solid fa-globe mr-2 text-cyan-300" /><a href={ensureHttps(portfolioUrl)} className="hover:text-white">{portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}</a></p>}
        </div>

        {/* Skills with bars */}
        {(skillGroups && skillGroups.length > 0 ? true : skills.length > 0) && (
          <div className="mt-6">
            <h3 className="text-[9px] font-bold uppercase tracking-widest text-cyan-300 mb-3">{labels.skills}</h3>
            {skillGroups && skillGroups.length > 0 ? (
              skillGroups.map((g, i) => (
                <div key={i} className="mb-3">
                  <p className="text-[8px] font-bold text-cyan-200 uppercase mb-1">{g.category}</p>
                  {g.skills.map((s, j) => (
                    <div key={j} className="mb-1.5">
                      <div className="flex justify-between text-[9px] mb-0.5">
                        <span className="text-cyan-100">{s}</span>
                        <span className="text-cyan-300">{70 + (j * 7) % 30}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-cyan-900 rounded-full">
                        <div className="h-full bg-gradient-to-r from-cyan-300 to-cyan-100 rounded-full" style={{ width: `${70 + (j * 7) % 30}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              ))
            ) : (
              skills.map((s, i) => (
                <div key={i} className="mb-1.5">
                  <div className="flex justify-between text-[9px] mb-0.5">
                    <span className="text-cyan-100">{s}</span>
                    <span className="text-cyan-300">{75 + (i * 9) % 25}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-cyan-900 rounded-full">
                    <div className="h-full bg-gradient-to-r from-cyan-300 to-cyan-100 rounded-full" style={{ width: `${75 + (i * 9) % 25}%` }} />
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Languages */}
        {languages.length > 0 && (
          <div className="mt-6">
            <h3 className="text-[9px] font-bold uppercase tracking-widest text-cyan-300 mb-2">{labels.languages}</h3>
            <ul className="text-[10px] text-cyan-100 space-y-1">
              {languages.map((l, i) => <li key={i} className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-cyan-300" />{l}</li>)}
            </ul>
          </div>
        )}

        {/* Certifications */}
        {certifications.length > 0 && (
          <div className="mt-6">
            <h3 className="text-[9px] font-bold uppercase tracking-widest text-cyan-300 mb-2">{labels.certifications}</h3>
            {certifications.map((c, i) => (
              <div key={i} className="text-[10px] text-cyan-100 mb-1 flex items-start gap-1.5">
                {c.badgeUrl && <img src={c.badgeUrl} alt="" className="w-4 h-4 object-contain shrink-0" />}
                <div>
                  <p className="font-semibold">{c.name}</p>
                  <p className="text-cyan-300">{c.issuer}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 px-8 py-10">
        {professionalSummary && (
          <section className="mb-6">
            <h2 className="text-xs font-extrabold uppercase tracking-widest text-cyan-700 flex items-center gap-2 mb-2">
              <span className="w-6 h-1 bg-cyan-500 rounded" />{labels.profile}</h2>
            <p className="text-sm text-gray-700 leading-relaxed">{professionalSummary}</p>
          </section>
        )}

        {experience.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-extrabold uppercase tracking-widest text-cyan-700 flex items-center gap-2 mb-4">
              <span className="w-6 h-1 bg-cyan-500 rounded" />{labels.experience}</h2>
            {experience.map((exp, i) => (
              <div key={i} className={i > 0 ? 'mt-5' : ''}>
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">{exp.title}</h3>
                    <p className="text-xs text-cyan-600 font-semibold">{exp.company}</p>
                  </div>
                  <span className="text-[10px] bg-cyan-50 text-cyan-700 px-2 py-0.5 rounded whitespace-nowrap">{exp.duration}</span>
                </div>
                {exp.bullets.length > 0 && (
                  <ul className="mt-2 space-y-1 text-xs text-gray-700">
                    {exp.bullets.map((b, j) => <li key={j} className="pl-3 relative before:content-['●'] before:absolute before:left-0 before:text-cyan-400 before:text-[6px] before:top-1">{b}</li>)}
                  </ul>
                )}
              </div>
            ))}
          </section>
        )}

        {education.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-extrabold uppercase tracking-widest text-cyan-700 flex items-center gap-2 mb-3">
              <span className="w-6 h-1 bg-cyan-500 rounded" />{labels.education}</h2>
            {education.map((edu, i) => (
              <div key={i} className={`flex justify-between items-baseline ${i > 0 ? 'mt-2' : ''}`}>
                <div><p className="text-sm font-semibold text-gray-900">{edu.degree}</p><p className="text-xs text-gray-500">{edu.school}</p></div>
                <span className="text-[10px] text-gray-400">{edu.year}</span>
              </div>
            ))}
          </section>
        )}

        {courses.length > 0 && (
          <section className="mb-4">
            <h2 className="text-xs font-extrabold uppercase tracking-widest text-cyan-700 flex items-center gap-2 mb-2">
              <span className="w-6 h-1 bg-cyan-500 rounded" />{labels.courses}</h2>
            {courses.map((c, i) => <p key={i} className="text-xs text-gray-700"><span className="font-semibold">{c.name}</span> — {c.institution}, {c.year}</p>)}
          </section>
        )}

        {extraInformation && (
          <section>
            <h2 className="text-xs font-extrabold uppercase tracking-widest text-cyan-700 flex items-center gap-2 mb-1">
              <span className="w-6 h-1 bg-cyan-500 rounded" />{labels.additional}</h2>
            <p className="text-xs text-gray-700">{extraInformation}</p>
          </section>
        )}
      </main>
    </div>
  );
};

export default InfographicTemplate;
