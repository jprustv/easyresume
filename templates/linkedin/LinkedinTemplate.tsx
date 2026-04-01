import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * LinkedIn Template — professional blue tones inspired by LinkedIn's palette,
 * rounded avatar, grouped skills in pill badges, clean two-column body.
 */
const LinkedinTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
  const {
    fullName, headline, email, phone, location, linkedinUrl, portfolioUrl,
    avatarUrl, professionalSummary, experience, education, skills, skillGroups,
    certifications, courses, languages, extraInformation,
    detectedLanguage,

  } = content;


  const labels = getSectionLabels(detectedLanguage);

  const hasSkills = (skillGroups && skillGroups.length > 0) || skills.length > 0;

  return (
    <div className="bg-white text-gray-800 font-sans leading-relaxed min-h-[297mm]">
      {/* ─── Header banner ─── */}
      <div className="bg-gradient-to-r from-[#0077B5] to-[#005582] px-10 pt-8 pb-6 text-white">
        <div className="flex items-center gap-6">
          {avatarUrl && (
            <img
              src={avatarUrl}
              alt={fullName}
              className="w-20 h-20 rounded-full object-cover border-[3px] border-white shadow-lg"
            />
          )}
          <div className="flex-1">
            <h1 className="text-2xl font-bold tracking-tight">{fullName}</h1>
            {headline && <p className="text-sm text-blue-100 mt-1">{headline}</p>}
            <div className="flex flex-wrap gap-4 mt-3 text-[10px] text-blue-200">
              {email && (
                <span className="flex items-center gap-1">
                  <i className="fa-solid fa-envelope text-blue-300" />{email}
                </span>
              )}
              {phone && (
                <span className="flex items-center gap-1">
                  <i className="fa-solid fa-phone text-blue-300" />{phone}
                </span>
              )}
              {location && (
                <span className="flex items-center gap-1">
                  <i className="fa-solid fa-location-dot text-blue-300" />{location}
                </span>
              )}
              {linkedinUrl && (
                <a href={ensureHttps(linkedinUrl)} className="flex items-center gap-1 hover:text-white">
                  <i className="fa-brands fa-linkedin text-blue-300" />
                  {linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}
                </a>
              )}
              {portfolioUrl && (
                <a href={ensureHttps(portfolioUrl)} className="flex items-center gap-1 hover:text-white">
                  <i className="fa-solid fa-globe text-blue-300" />
                  {portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ─── Thin accent bar ─── */}
      <div className="h-1 bg-gradient-to-r from-[#0077B5] via-[#00A0DC] to-[#0077B5]" />

      {/* ─── Body: two columns ─── */}
      <div className="flex">
        {/* ─── Main column ─── */}
        <div className="flex-1 px-8 py-6">
          {/* Summary */}
          {professionalSummary && (
            <section className="mb-5">
              <h2 className="text-xs font-bold uppercase tracking-widest text-[#0077B5] border-b-2 border-[#0077B5] pb-1 mb-3">{labels.about}</h2>
              <p className="text-[11px] text-gray-700 leading-relaxed">{professionalSummary}</p>
            </section>
          )}

          {/* Experience */}
          {experience.length > 0 && (
            <section className="mb-5">
              <h2 className="text-xs font-bold uppercase tracking-widest text-[#0077B5] border-b-2 border-[#0077B5] pb-1 mb-3">{labels.experience}</h2>
              {experience.map((exp, i) => (
                <div key={i} className={i > 0 ? 'mt-4' : ''}>
                  <div className="flex items-start gap-3">
                    <div className="mt-1 w-8 h-8 rounded bg-blue-50 flex items-center justify-center flex-shrink-0">
                      <i className="fa-solid fa-briefcase text-[#0077B5] text-xs" />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-baseline">
                        <h3 className="text-sm font-bold text-gray-900">{exp.title}</h3>
                        <span className="text-[10px] text-gray-400 whitespace-nowrap ml-2">{exp.duration}</span>
                      </div>
                      <p className="text-[11px] text-[#0077B5] font-medium">{exp.company}</p>
                      {exp.bullets.length > 0 && (
                        <ul className="mt-1.5 space-y-1">
                          {exp.bullets.map((b, j) => (
                            <li key={j} className="text-[11px] text-gray-600 pl-3 relative before:content-['•'] before:absolute before:left-0 before:text-[#0077B5] before:font-bold">{b}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* Education */}
          {education.length > 0 && (
            <section className="mb-5">
              <h2 className="text-xs font-bold uppercase tracking-widest text-[#0077B5] border-b-2 border-[#0077B5] pb-1 mb-3">{labels.education}</h2>
              {education.map((edu, i) => (
                <div key={i} className={`flex items-start gap-3 ${i > 0 ? 'mt-3' : ''}`}>
                  <div className="mt-1 w-8 h-8 rounded bg-blue-50 flex items-center justify-center flex-shrink-0">
                    <i className="fa-solid fa-graduation-cap text-[#0077B5] text-xs" />
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-baseline">
                      <p className="text-sm font-bold text-gray-900">{edu.degree}</p>
                      <span className="text-[10px] text-gray-400 ml-2">{edu.year}</span>
                    </div>
                    <p className="text-[11px] text-gray-500">{edu.school}</p>
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* Certifications */}
          {certifications.length > 0 && (
            <section className="mb-5">
              <h2 className="text-xs font-bold uppercase tracking-widest text-[#0077B5] border-b-2 border-[#0077B5] pb-1 mb-3">{labels.certifications}</h2>
              <div className="space-y-2">
                {certifications.map((c, i) => (
                  <div key={i} className="flex items-center gap-2">
                    {c.badgeUrl ? <img src={c.badgeUrl} alt="" className="w-5 h-5 object-contain shrink-0" /> : <i className="fa-solid fa-certificate text-[#0077B5] text-[10px]" />}
                    <span className="text-[11px] text-gray-800 font-medium">{c.name}</span>
                    <span className="text-[10px] text-gray-400">· {c.issuer}, {c.year}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Courses */}
          {courses.length > 0 && (
            <section className="mb-5">
              <h2 className="text-xs font-bold uppercase tracking-widest text-[#0077B5] border-b-2 border-[#0077B5] pb-1 mb-3">{labels.courses}</h2>
              {courses.map((c, i) => (
                <p key={i} className="text-[11px] text-gray-700">
                  <span className="font-medium">{c.name}</span> — {c.institution}, {c.year}
                </p>
              ))}
            </section>
          )}

          {extraInformation && (
            <section>
              <h2 className="text-xs font-bold uppercase tracking-widest text-[#0077B5] border-b-2 border-[#0077B5] pb-1 mb-2">{labels.additional}</h2>
              <p className="text-[11px] text-gray-600">{extraInformation}</p>
            </section>
          )}
        </div>

        {/* ─── Right sidebar ─── */}
        <aside className="w-56 bg-[#F3F6F8] px-5 py-6 border-l border-blue-100">
          {/* Skills — grouped */}
          {hasSkills && (
            <section className="mb-5">
              <h2 className="text-xs font-bold uppercase tracking-widest text-[#0077B5] mb-3">{labels.skills}</h2>
              {skillGroups && skillGroups.length > 0 ? (
                <div className="space-y-3">
                  {skillGroups.map((group, i) => (
                    <div key={i}>
                      <p className="text-[10px] font-bold text-gray-500 uppercase mb-1.5">{group.category}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {group.skills.map((skill, j) => (
                          <span key={j} className="text-[9px] bg-white text-[#0077B5] border border-[#0077B5]/30 rounded-full px-2.5 py-0.5 font-medium">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {skills.map((skill, i) => (
                    <span key={i} className="text-[9px] bg-white text-[#0077B5] border border-[#0077B5]/30 rounded-full px-2.5 py-0.5 font-medium">
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Languages */}
          {languages.length > 0 && (
            <section>
              <h2 className="text-xs font-bold uppercase tracking-widest text-[#0077B5] mb-3">{labels.languages}</h2>
              <div className="space-y-1.5">
                {languages.map((lang, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <i className="fa-solid fa-globe text-[#0077B5] text-[9px]" />
                    <span className="text-[11px] text-gray-700">{lang}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
};

export default LinkedinTemplate;
