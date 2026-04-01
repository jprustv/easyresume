import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * Slate Template — tones of gray with a creative twist: diagonal header accent,
 * rounded avatar with a ring, grouped skills as stacked tag clouds, and
 * subtle card-styled sections with shadow borders.
 */
const SlateTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
  const {
    fullName, headline, email, phone, location, linkedinUrl, portfolioUrl,
    avatarUrl, professionalSummary, experience, education, skills, skillGroups,
    certifications, courses, languages, extraInformation,
    detectedLanguage,

  } = content;


  const labels = getSectionLabels(detectedLanguage);

  const hasSkills = (skillGroups && skillGroups.length > 0) || skills.length > 0;

  return (
    <div className="bg-gray-50 text-gray-800 font-sans leading-relaxed min-h-[297mm]">
      {/* ─── Header with diagonal cut ─── */}
      <header className="relative bg-gray-800 text-white overflow-hidden">
        {/* Diagonal accent */}
        <div className="absolute bottom-0 left-0 right-0 h-6 bg-gray-50" style={{ clipPath: 'polygon(0 100%, 100% 0, 100% 100%)' }} />
        <div className="relative px-10 pt-8 pb-10 flex items-center gap-6 z-10">
          {avatarUrl && (
            <div className="relative flex-shrink-0">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-gray-400 to-gray-600 p-[3px]">
                <img
                  src={avatarUrl}
                  alt={fullName}
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
            </div>
          )}
          <div className="flex-1">
            <h1 className="text-2xl font-extrabold tracking-tight">{fullName}</h1>
            {headline && <p className="text-sm text-gray-300 mt-1 italic">{headline}</p>}
            <div className="flex flex-wrap gap-4 mt-3 text-[10px] text-gray-400">
              {email && (
                <span className="flex items-center gap-1">
                  <i className="fa-solid fa-envelope text-gray-500" />{email}
                </span>
              )}
              {phone && (
                <span className="flex items-center gap-1">
                  <i className="fa-solid fa-phone text-gray-500" />{phone}
                </span>
              )}
              {location && (
                <span className="flex items-center gap-1">
                  <i className="fa-solid fa-location-dot text-gray-500" />{location}
                </span>
              )}
              {linkedinUrl && (
                <a href={ensureHttps(linkedinUrl)} className="flex items-center gap-1 hover:text-white">
                  <i className="fa-brands fa-linkedin text-gray-500" />
                  {linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}
                </a>
              )}
              {portfolioUrl && (
                <a href={ensureHttps(portfolioUrl)} className="flex items-center gap-1 hover:text-white">
                  <i className="fa-solid fa-globe text-gray-500" />
                  {portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}
                </a>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ─── Two-column body ─── */}
      <div className="flex gap-6 px-10 py-6">
        {/* ─── Left sidebar ─── */}
        <aside className="w-52 flex-shrink-0 space-y-5">
          {/* Skills — grouped with creative cards */}
          {hasSkills && (
            <section>
              <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 mb-3 flex items-center gap-2">
                <span className="w-4 h-px bg-gray-400" />{labels.skills}</h2>
              {skillGroups && skillGroups.length > 0 ? (
                <div className="space-y-3">
                  {skillGroups.map((group, i) => (
                    <div key={i} className="bg-white rounded-lg p-3 shadow-sm border border-gray-200">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400 mb-2">{group.category}</p>
                      <div className="flex flex-wrap gap-1">
                        {group.skills.map((skill, j) => (
                          <span
                            key={j}
                            className="text-[9px] bg-gray-100 text-gray-700 rounded px-2 py-0.5 font-medium border border-gray-200"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-lg p-3 shadow-sm border border-gray-200">
                  <div className="flex flex-wrap gap-1">
                    {skills.map((skill, i) => (
                      <span
                        key={i}
                        className="text-[9px] bg-gray-100 text-gray-700 rounded px-2 py-0.5 font-medium border border-gray-200"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Languages */}
          {languages.length > 0 && (
            <section>
              <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 mb-3 flex items-center gap-2">
                <span className="w-4 h-px bg-gray-400" />{labels.languages}</h2>
              <div className="bg-white rounded-lg p-3 shadow-sm border border-gray-200 space-y-1.5">
                {languages.map((lang, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
                    <span className="text-[11px] text-gray-700">{lang}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Certifications */}
          {certifications.length > 0 && (
            <section>
              <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 mb-3 flex items-center gap-2">
                <span className="w-4 h-px bg-gray-400" />{labels.certifications}</h2>
              <div className="space-y-2">
                {certifications.map((c, i) => (
                  <div key={i} className="bg-white rounded-lg p-2.5 shadow-sm border border-gray-200 flex items-start gap-2">
                    {c.badgeUrl && <img src={c.badgeUrl} alt="" className="w-5 h-5 object-contain shrink-0" />}
                    <div>
                      <p className="text-[10px] font-semibold text-gray-800">{c.name}</p>
                      <p className="text-[9px] text-gray-400">{c.issuer} · {c.year}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </aside>

        {/* ─── Main column ─── */}
        <div className="flex-1 space-y-5">
          {/* Summary */}
          {professionalSummary && (
            <section className="bg-white rounded-lg p-5 shadow-sm border border-gray-200">
              <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 mb-2 flex items-center gap-2">
                <span className="w-4 h-px bg-gray-400" />{labels.about}</h2>
              <p className="text-[11px] text-gray-600 leading-relaxed">{professionalSummary}</p>
            </section>
          )}

          {/* Experience */}
          {experience.length > 0 && (
            <section>
              <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 mb-3 flex items-center gap-2">
                <span className="w-4 h-px bg-gray-400" />{labels.experience}</h2>
              <div className="space-y-3">
                {experience.map((exp, i) => (
                  <div key={i} className="bg-white rounded-lg p-4 shadow-sm border border-gray-200 relative">
                    {/* Accent line on left */}
                    <div className="absolute left-0 top-3 bottom-3 w-[3px] rounded-full bg-gray-300" />
                    <div className="pl-3">
                      <div className="flex justify-between items-baseline">
                        <h3 className="text-sm font-bold text-gray-900">{exp.title}</h3>
                        <span className="text-[9px] text-gray-400 bg-gray-100 rounded-full px-2 py-0.5 whitespace-nowrap ml-2">{exp.duration}</span>
                      </div>
                      <p className="text-[11px] text-gray-500 font-medium mt-0.5">{exp.company}</p>
                      {exp.bullets.length > 0 && (
                        <ul className="mt-2 space-y-1">
                          {exp.bullets.map((b, j) => (
                            <li key={j} className="text-[11px] text-gray-600 flex items-start gap-2">
                              <span className="text-gray-400 mt-0.5 flex-shrink-0">▸</span>
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Education */}
          {education.length > 0 && (
            <section>
              <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 mb-3 flex items-center gap-2">
                <span className="w-4 h-px bg-gray-400" />{labels.education}</h2>
              <div className="grid grid-cols-2 gap-3">
                {education.map((edu, i) => (
                  <div key={i} className="bg-white rounded-lg p-3 shadow-sm border border-gray-200">
                    <p className="text-[11px] font-bold text-gray-900">{edu.degree}</p>
                    <p className="text-[10px] text-gray-500">{edu.school}</p>
                    <p className="text-[9px] text-gray-400 mt-1">{edu.year}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Courses */}
          {courses.length > 0 && (
            <section>
              <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 mb-3 flex items-center gap-2">
                <span className="w-4 h-px bg-gray-400" />{labels.courses}</h2>
              <div className="flex flex-wrap gap-2">
                {courses.map((c, i) => (
                  <div key={i} className="bg-white rounded-lg px-3 py-2 shadow-sm border border-gray-200">
                    <p className="text-[10px] font-medium text-gray-800">{c.name}</p>
                    <p className="text-[9px] text-gray-400">{c.institution} · {c.year}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Extra info */}
          {extraInformation && (
            <section className="bg-white rounded-lg p-4 shadow-sm border border-gray-200">
              <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 mb-2 flex items-center gap-2">
                <span className="w-4 h-px bg-gray-400" />{labels.additional}</h2>
              <p className="text-[11px] text-gray-600">{extraInformation}</p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default SlateTemplate;
