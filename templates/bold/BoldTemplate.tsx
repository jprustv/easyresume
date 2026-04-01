import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * Bold Template — high-contrast dark sidebar with orange/amber accents.
 * Features progress-bar skill indicators, icon badges for contact,
 * and strong visual sections. Modern and eye-catching.
 */
const BoldTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
  const {
    fullName,
    headline,
    email,
    phone,
    location,
    linkedinUrl,
    portfolioUrl,
    avatarUrl,
    professionalSummary,
    experience,
    education,
    skills,
    skillGroups,
    certifications,
    courses,
    languages,
    extraInformation,
    detectedLanguage,

  } = content;


  const labels = getSectionLabels(detectedLanguage);

  return (
    <div className="bg-white text-gray-900 font-sans leading-relaxed flex min-h-[297mm]">
      {/* ── Dark Sidebar ── */}
      <aside className="w-72 bg-gray-800 text-white px-6 py-10 flex-shrink-0">
        {/* Avatar */}
        {avatarUrl && (
          <div className="flex justify-center mb-5">
            <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-amber-400 shadow-lg">
              <img src={avatarUrl} alt={fullName} className="w-full h-full object-cover" />
            </div>
          </div>
        )}

        <h1 className="text-xl font-extrabold text-center tracking-tight">{fullName}</h1>
        {headline && (
          <p className="text-[10px] text-amber-400 text-center mt-1 uppercase tracking-widest font-bold">{headline}</p>
        )}

        {/* Contact */}
        <div className="mt-6 space-y-3">
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-amber-400 mb-1">{labels.contact}</h3>
          {email && (
            <div className="flex items-center gap-3 text-xs">
              <div className="w-7 h-7 rounded-full bg-amber-400 flex items-center justify-center flex-shrink-0">
                <i className="fa-solid fa-envelope text-gray-800 text-[10px]" />
              </div>
              <span className="break-all text-gray-200">{email}</span>
            </div>
          )}
          {phone && (
            <div className="flex items-center gap-3 text-xs">
              <div className="w-7 h-7 rounded-full bg-amber-400 flex items-center justify-center flex-shrink-0">
                <i className="fa-solid fa-phone text-gray-800 text-[10px]" />
              </div>
              <span className="text-gray-200">{phone}</span>
            </div>
          )}
          {location && (
            <div className="flex items-center gap-3 text-xs">
              <div className="w-7 h-7 rounded-full bg-amber-400 flex items-center justify-center flex-shrink-0">
                <i className="fa-solid fa-location-dot text-gray-800 text-[10px]" />
              </div>
              <span className="text-gray-200">{location}</span>
            </div>
          )}
          {linkedinUrl && (
            <div className="flex items-center gap-3 text-xs">
              <div className="w-7 h-7 rounded-full bg-amber-400 flex items-center justify-center flex-shrink-0">
                <i className="fa-brands fa-linkedin text-gray-800 text-[10px]" />
              </div>
              <a href={ensureHttps(linkedinUrl)} target="_blank" rel="noopener noreferrer" className="text-gray-200 hover:text-amber-300 break-all">
                {linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}
              </a>
            </div>
          )}
          {portfolioUrl && (
            <div className="flex items-center gap-3 text-xs">
              <div className="w-7 h-7 rounded-full bg-amber-400 flex items-center justify-center flex-shrink-0">
                <i className="fa-solid fa-globe text-gray-800 text-[10px]" />
              </div>
              <a href={ensureHttps(portfolioUrl)} target="_blank" rel="noopener noreferrer" className="text-gray-200 hover:text-amber-300 break-all">
                {portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}
              </a>
            </div>
          )}
        </div>

        {/* Skills with progress bars */}
        {(skillGroups && skillGroups.length > 0 ? true : skills.length > 0) && (
          <div className="mt-6">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-amber-400 mb-3">{labels.skills}</h3>
            {skillGroups && skillGroups.length > 0 ? (
              <div className="space-y-3">
                {skillGroups.map((group, i) => (
                  <div key={i}>
                    <p className="text-[9px] font-bold text-amber-300 uppercase mb-1.5">{group.category}</p>
                    <div className="space-y-2">
                      {group.skills.map((skill, j) => (
                        <div key={j}>
                          <div className="flex justify-between mb-0.5">
                            <span className="text-[9px] text-gray-300">{skill}</span>
                          </div>
                          <div className="w-full h-1 bg-gray-600 rounded-full overflow-hidden">
                            <div className="h-full bg-amber-400 rounded-full" style={{ width: `${75 + (j * 8) % 25}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {skills.map((skill, i) => (
                  <div key={i}>
                    <span className="text-[9px] text-gray-300">{skill}</span>
                    <div className="w-full h-1 bg-gray-600 rounded-full overflow-hidden mt-0.5">
                      <div className="h-full bg-amber-400 rounded-full" style={{ width: `${75 + (i * 11) % 25}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Languages */}
        {languages.length > 0 && (
          <div className="mt-6">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-amber-400 mb-2">{labels.languages}</h3>
            <ul className="text-xs text-gray-300 space-y-1">
              {languages.map((lang, i) => <li key={i}>{lang}</li>)}
            </ul>
          </div>
        )}
      </aside>

      {/* ── Right Content ── */}
      <main className="flex-1 px-8 py-10">
        {/* Summary */}
        {professionalSummary && (
          <section className="mb-6">
            <h2 className="text-xs font-extrabold uppercase tracking-widest text-gray-800 flex items-center gap-2 mb-2">
              <span className="w-8 h-0.5 bg-amber-400 inline-block" />{labels.aboutMe}</h2>
            <p className="text-sm text-gray-700 leading-relaxed">{professionalSummary}</p>
          </section>
        )}

        {/* Experience */}
        {experience.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-extrabold uppercase tracking-widest text-gray-800 flex items-center gap-2 mb-4">
              <span className="w-8 h-0.5 bg-amber-400 inline-block" />{labels.workExperience}</h2>
            {experience.map((exp, i) => (
              <div key={i} className={i > 0 ? 'mt-5' : ''}>
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-sm font-extrabold text-gray-900">{exp.title}</h3>
                    <p className="text-xs text-amber-600 font-bold">{exp.company}</p>
                  </div>
                  <span className="text-[10px] text-white bg-gray-800 px-2 py-0.5 rounded whitespace-nowrap">{exp.duration}</span>
                </div>
                {exp.bullets.length > 0 && (
                  <ul className="mt-2 space-y-1 text-xs text-gray-700">
                    {exp.bullets.map((b, j) => (
                      <li key={j} className="pl-3 relative before:content-['●'] before:absolute before:left-0 before:text-amber-400 before:text-[6px] before:top-1">
                        {b}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </section>
        )}

        {/* Education */}
        {education.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-extrabold uppercase tracking-widest text-gray-800 flex items-center gap-2 mb-3">
              <span className="w-8 h-0.5 bg-amber-400 inline-block" />{labels.education}</h2>
            {education.map((edu, i) => (
              <div key={i} className={`flex justify-between items-baseline ${i > 0 ? 'mt-2' : ''}`}>
                <div>
                  <p className="text-sm font-bold text-gray-900">{edu.degree}</p>
                  <p className="text-xs text-gray-600">{edu.school}</p>
                </div>
                <span className="text-[10px] text-gray-500">{edu.year}</span>
              </div>
            ))}
          </section>
        )}

        {/* Certifications */}
        {certifications.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-extrabold uppercase tracking-widest text-gray-800 flex items-center gap-2 mb-2">
              <span className="w-8 h-0.5 bg-amber-400 inline-block" />{labels.certifications}</h2>
            <div className="grid grid-cols-2 gap-2">
              {certifications.map((cert, i) => (
                <div key={i} className="bg-gray-50 rounded p-2.5 border border-gray-100 flex items-start gap-2">
                  {cert.badgeUrl && <img src={cert.badgeUrl} alt="" className="w-6 h-6 object-contain shrink-0" />}
                  <div>
                    <p className="text-xs font-bold text-gray-800">{cert.name}</p>
                    <p className="text-[10px] text-gray-500 mt-0.5">{cert.issuer}, {cert.year}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Courses */}
        {courses.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-extrabold uppercase tracking-widest text-gray-800 flex items-center gap-2 mb-2">
              <span className="w-8 h-0.5 bg-amber-400 inline-block" />{labels.courses}</h2>
            {courses.map((course, i) => (
              <div key={i} className="text-xs mt-1">
                <span className="font-semibold text-gray-800">{course.name}</span>
                <span className="text-gray-500"> — {course.institution}, {course.year}</span>
              </div>
            ))}
          </section>
        )}

        {/* Extra Information */}
        {extraInformation && (
          <section>
            <h2 className="text-xs font-extrabold uppercase tracking-widest text-gray-800 flex items-center gap-2 mb-2">
              <span className="w-8 h-0.5 bg-amber-400 inline-block" />{labels.additional}</h2>
            <p className="text-xs text-gray-700">{extraInformation}</p>
          </section>
        )}
      </main>
    </div>
  );
};

export default BoldTemplate;
