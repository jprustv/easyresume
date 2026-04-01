import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * Professional Template — left sidebar with blue accent bar, photo, contact,
 * and skills. Right main area with timeline-style experience, education,
 * and achievements. Clean corporate feel with structured blocks.
 */
const ProfessionalTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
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
      {/* ── Left Sidebar ── */}
      <aside className="w-72 bg-slate-50 border-r-4 border-blue-500 px-6 py-10 flex-shrink-0">
        {/* Photo */}
        {avatarUrl && (
          <div className="flex justify-center mb-5">
            <img
              src={avatarUrl}
              alt={fullName}
              className="w-28 h-28 rounded-lg object-cover shadow-md"
            />
          </div>
        )}

        {/* Name */}
        <h1 className="text-xl font-bold text-gray-900 text-center">{fullName}</h1>
        {headline && (
          <p className="text-[10px] text-blue-600 text-center mt-1 uppercase tracking-wider font-semibold">{headline}</p>
        )}

        {/* Contact */}
        <div className="mt-6 space-y-2.5">
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-blue-600 border-b border-blue-200 pb-1">{labels.contact}</h3>
          {email && (
            <div className="flex items-center gap-2 text-xs text-gray-700">
              <div className="w-6 h-6 rounded bg-blue-500 flex items-center justify-center flex-shrink-0">
                <i className="fa-solid fa-envelope text-white text-[9px]" />
              </div>
              <span className="break-all">{email}</span>
            </div>
          )}
          {phone && (
            <div className="flex items-center gap-2 text-xs text-gray-700">
              <div className="w-6 h-6 rounded bg-blue-500 flex items-center justify-center flex-shrink-0">
                <i className="fa-solid fa-phone text-white text-[9px]" />
              </div>
              <span>{phone}</span>
            </div>
          )}
          {location && (
            <div className="flex items-center gap-2 text-xs text-gray-700">
              <div className="w-6 h-6 rounded bg-blue-500 flex items-center justify-center flex-shrink-0">
                <i className="fa-solid fa-location-dot text-white text-[9px]" />
              </div>
              <span>{location}</span>
            </div>
          )}
          {linkedinUrl && (
            <div className="flex items-center gap-2 text-xs">
              <div className="w-6 h-6 rounded bg-blue-500 flex items-center justify-center flex-shrink-0">
                <i className="fa-brands fa-linkedin text-white text-[9px]" />
              </div>
              <a href={ensureHttps(linkedinUrl)} target="_blank" rel="noopener noreferrer" className="text-gray-700 hover:text-blue-600 break-all">
                {linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}
              </a>
            </div>
          )}
          {portfolioUrl && (
            <div className="flex items-center gap-2 text-xs">
              <div className="w-6 h-6 rounded bg-blue-500 flex items-center justify-center flex-shrink-0">
                <i className="fa-solid fa-globe text-white text-[9px]" />
              </div>
              <a href={ensureHttps(portfolioUrl)} target="_blank" rel="noopener noreferrer" className="text-gray-700 hover:text-blue-600 break-all">
                {portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}
              </a>
            </div>
          )}
        </div>

        {/* Skills */}
        {(skillGroups && skillGroups.length > 0 ? true : skills.length > 0) && (
          <div className="mt-6">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-blue-600 border-b border-blue-200 pb-1 mb-3">{labels.skills}</h3>
            {skillGroups && skillGroups.length > 0 ? (
              <div className="space-y-3">
                {skillGroups.map((group, i) => (
                  <div key={i}>
                    <p className="text-[10px] font-bold text-gray-600 uppercase mb-1">{group.category}</p>
                    <div className="space-y-1">
                      {group.skills.map((skill, j) => (
                        <div key={j} className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-500 rounded-full" style={{ width: `${70 + (j * 7) % 30}%` }} />
                          </div>
                          <span className="text-[9px] text-gray-600 w-16 text-right">{skill}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-1">
                {skills.map((skill, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full" style={{ width: `${70 + (i * 11) % 30}%` }} />
                    </div>
                    <span className="text-[9px] text-gray-600 w-16 text-right">{skill}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Languages */}
        {languages.length > 0 && (
          <div className="mt-6">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-blue-600 border-b border-blue-200 pb-1 mb-2">{labels.languages}</h3>
            <ul className="text-xs text-gray-700 space-y-1">
              {languages.map((lang, i) => <li key={i}>{lang}</li>)}
            </ul>
          </div>
        )}
      </aside>

      {/* ── Right Content ── */}
      <main className="flex-1 px-8 py-10">
        {/* Profile Summary */}
        {professionalSummary && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-blue-600 flex items-center gap-2 mb-2">
              <i className="fa-solid fa-user text-blue-500" />{labels.profile}</h2>
            <p className="text-sm text-gray-700 leading-relaxed">{professionalSummary}</p>
          </section>
        )}

        {/* Work Experience */}
        {experience.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-blue-600 flex items-center gap-2 mb-3">
              <i className="fa-solid fa-briefcase text-blue-500" />{labels.workExperience}</h2>
            {experience.map((exp, i) => (
              <div key={i} className={`relative pl-5 ${i > 0 ? 'mt-4 pt-4 border-t border-gray-100' : ''}`}>
                <div className="absolute left-0 top-1 w-2.5 h-2.5 rounded-full bg-blue-500 border-2 border-white shadow" />
                <div className="flex justify-between items-baseline">
                  <h3 className="text-sm font-bold text-gray-900">{exp.title}</h3>
                  <span className="text-[10px] text-gray-500 whitespace-nowrap ml-2">{exp.duration}</span>
                </div>
                <p className="text-xs text-blue-600 font-medium">{exp.company}</p>
                {exp.bullets.length > 0 && (
                  <ul className="list-disc list-outside ml-4 mt-1.5 space-y-0.5 text-xs text-gray-700">
                    {exp.bullets.map((b, j) => <li key={j}>{b}</li>)}
                  </ul>
                )}
              </div>
            ))}
          </section>
        )}

        {/* Education */}
        {education.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-blue-600 flex items-center gap-2 mb-3">
              <i className="fa-solid fa-graduation-cap text-blue-500" />{labels.education}</h2>
            {education.map((edu, i) => (
              <div key={i} className={`relative pl-5 ${i > 0 ? 'mt-3' : ''}`}>
                <div className="absolute left-0 top-1 w-2.5 h-2.5 rounded-full bg-blue-500 border-2 border-white shadow" />
                <div className="flex justify-between items-baseline">
                  <p className="text-sm font-bold text-gray-900">{edu.degree}</p>
                  <span className="text-[10px] text-gray-500">{edu.year}</span>
                </div>
                <p className="text-xs text-gray-600">{edu.school}</p>
              </div>
            ))}
          </section>
        )}

        {/* Certifications */}
        {certifications.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-blue-600 flex items-center gap-2 mb-2">
              <i className="fa-solid fa-certificate text-blue-500" />{labels.certifications}</h2>
            {certifications.map((cert, i) => (
              <div key={i} className="text-xs mt-1 flex items-center gap-2">
                {cert.badgeUrl && <img src={cert.badgeUrl} alt="" className="w-5 h-5 object-contain shrink-0" />}
                <div>
                  <span className="font-semibold text-gray-800">{cert.name}</span>
                  <span className="text-gray-500"> — {cert.issuer}, {cert.year}</span>
                </div>
              </div>
            ))}
          </section>
        )}

        {/* Courses */}
        {courses.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-blue-600 flex items-center gap-2 mb-2">
              <i className="fa-solid fa-book text-blue-500" />{labels.courses}</h2>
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
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-blue-600 mb-2">{labels.additional}</h2>
            <p className="text-xs text-gray-700">{extraInformation}</p>
          </section>
        )}
      </main>
    </div>
  );
};

export default ProfessionalTemplate;
