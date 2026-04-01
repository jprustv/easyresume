import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * Executive Template — dark charcoal header with crimson accent, two-column
 * body with sidebar for skills/education and main area for experience.
 * Inspired by premium executive resume layouts.
 */
const ExecutiveTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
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
    <div className="bg-white text-gray-900 font-sans leading-relaxed">
      {/* ── Dark Header ── */}
      <header className="bg-gray-900 text-white px-10 py-8">
        <div className="flex items-center gap-6">
          {avatarUrl && (
            <img
              src={avatarUrl}
              alt={fullName}
              className="w-20 h-20 rounded-full object-cover border-3 border-red-500"
            />
          )}
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{fullName}</h1>
            {headline && (
              <p className="text-sm text-red-400 mt-1 tracking-wide uppercase font-medium">{headline}</p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1 mt-4 text-xs text-gray-300">
          {email && (
            <span><i className="fa-solid fa-envelope mr-1 text-red-400" />{email}</span>
          )}
          {phone && (
            <span><i className="fa-solid fa-phone mr-1 text-red-400" />{phone}</span>
          )}
          {location && (
            <span><i className="fa-solid fa-location-dot mr-1 text-red-400" />{location}</span>
          )}
          {linkedinUrl && (
            <a href={ensureHttps(linkedinUrl)} target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-red-300">
              <i className="fa-brands fa-linkedin mr-1 text-red-400" />
              {linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}
            </a>
          )}
          {portfolioUrl && (
            <a href={ensureHttps(portfolioUrl)} target="_blank" rel="noopener noreferrer" className="text-gray-300 hover:text-red-300">
              <i className="fa-solid fa-globe mr-1 text-red-400" />
              {portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}
            </a>
          )}
        </div>
      </header>

      {/* ── Summary bar ── */}
      {professionalSummary && (
        <div className="bg-red-600 text-white px-10 py-4">
          <p className="text-sm leading-relaxed">{professionalSummary}</p>
        </div>
      )}

      {/* ── Two-column body ── */}
      <div className="flex">
        {/* Left column — Skills, Education, Languages */}
        <aside className="w-1/3 bg-gray-50 px-6 py-8 border-r border-gray-200">
          {/* Skills */}
          {(skillGroups && skillGroups.length > 0 ? true : skills.length > 0) && (
            <section className="mb-6">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-red-600 mb-3">{labels.skills}</h2>
              {skillGroups && skillGroups.length > 0 ? (
                <div className="space-y-3">
                  {skillGroups.map((group, i) => (
                    <div key={i}>
                      <p className="text-[10px] font-bold text-gray-700 uppercase mb-1">{group.category}</p>
                      <div className="flex flex-wrap gap-1">
                        {group.skills.map((skill, j) => (
                          <span key={j} className="px-2 py-0.5 text-[10px] bg-gray-200 text-gray-700 rounded">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-1.5">
                  {skills.map((skill, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
                      <span className="text-xs text-gray-700">{skill}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Education */}
          {education.length > 0 && (
            <section className="mb-6">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-red-600 mb-3">{labels.education}</h2>
              {education.map((edu, i) => (
                <div key={i} className={i > 0 ? 'mt-3' : ''}>
                  <p className="text-xs font-bold text-gray-900">{edu.degree}</p>
                  <p className="text-[10px] text-gray-600">{edu.school}</p>
                  <p className="text-[10px] text-gray-400">{edu.year}</p>
                </div>
              ))}
            </section>
          )}

          {/* Languages */}
          {languages.length > 0 && (
            <section className="mb-6">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-red-600 mb-3">{labels.languages}</h2>
              <ul className="text-xs text-gray-700 space-y-1">
                {languages.map((lang, i) => <li key={i}>{lang}</li>)}
              </ul>
            </section>
          )}

          {/* Certifications */}
          {certifications.length > 0 && (
            <section className="mb-6">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-red-600 mb-3">{labels.certifications}</h2>
              {certifications.map((cert, i) => (
                <div key={i} className={`text-xs ${i > 0 ? 'mt-2' : ''} flex items-start gap-2`}>
                  {cert.badgeUrl && <img src={cert.badgeUrl} alt="" className="w-5 h-5 object-contain shrink-0" />}
                  <div>
                    <p className="font-semibold text-gray-800">{cert.name}</p>
                    <p className="text-gray-500">{cert.issuer}, {cert.year}</p>
                  </div>
                </div>
              ))}
            </section>
          )}
        </aside>

        {/* Right column — Experience */}
        <main className="flex-1 px-8 py-8">
          {experience.length > 0 && (
            <section>
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-red-600 mb-4">{labels.workExperience}</h2>
              {experience.map((exp, i) => (
                <div key={i} className={i > 0 ? 'mt-5 pt-5 border-t border-gray-100' : ''}>
                  <div className="flex justify-between items-baseline">
                    <h3 className="text-sm font-bold text-gray-900">{exp.title}</h3>
                    <span className="text-[10px] text-gray-500 whitespace-nowrap">{exp.duration}</span>
                  </div>
                  <p className="text-xs text-red-600 font-medium mt-0.5">{exp.company}</p>
                  {exp.bullets.length > 0 && (
                    <ul className="mt-2 space-y-1 text-xs text-gray-700">
                      {exp.bullets.map((b, j) => (
                        <li key={j} className="pl-3 relative before:content-['▸'] before:absolute before:left-0 before:text-red-400">
                          {b}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </section>
          )}

          {/* Courses */}
          {courses.length > 0 && (
            <section className="mt-6">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-red-600 mb-3">{labels.courses}</h2>
              {courses.map((course, i) => (
                <div key={i} className="text-xs">
                  <span className="font-semibold text-gray-800">{course.name}</span>
                  <span className="text-gray-500"> — {course.institution}, {course.year}</span>
                </div>
              ))}
            </section>
          )}

          {/* Extra Information */}
          {extraInformation && (
            <section className="mt-6">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-red-600 mb-2">{labels.additional}</h2>
              <p className="text-xs text-gray-700">{extraInformation}</p>
            </section>
          )}
        </main>
      </div>
    </div>
  );
};

export default ExecutiveTemplate;
