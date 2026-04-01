import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * Elegant Template — centered name in a teal/emerald banner header with
 * decorative dividers. Two-column body: left for timeline-style content,
 * right for sidebar info. Refined and distinctive.
 */
const ElegantTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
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
      {/* ── Banner Header ── */}
      <header className="bg-emerald-700 text-white text-center py-8 px-10 relative">
        {avatarUrl && (
          <img
            src={avatarUrl}
            alt={fullName}
            className="w-20 h-20 rounded-full object-cover border-4 border-emerald-300 mx-auto mb-3"
          />
        )}
        <h1 className="text-3xl font-bold tracking-wide">{fullName}</h1>
        {headline && (
          <p className="text-emerald-200 text-sm mt-1 tracking-wider">{headline}</p>
        )}

        {/* Contact row */}
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-4 text-xs text-emerald-100">
          {email && (
            <span><i className="fa-solid fa-envelope mr-1" />{email}</span>
          )}
          {phone && (
            <span><i className="fa-solid fa-phone mr-1" />{phone}</span>
          )}
          {location && (
            <span><i className="fa-solid fa-location-dot mr-1" />{location}</span>
          )}
          {linkedinUrl && (
            <a href={ensureHttps(linkedinUrl)} target="_blank" rel="noopener noreferrer" className="text-emerald-100 hover:text-white">
              <i className="fa-brands fa-linkedin mr-1" />
              {linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}
            </a>
          )}
          {portfolioUrl && (
            <a href={ensureHttps(portfolioUrl)} target="_blank" rel="noopener noreferrer" className="text-emerald-100 hover:text-white">
              <i className="fa-solid fa-globe mr-1" />
              {portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}
            </a>
          )}
        </div>

        {/* Decorative bottom edge */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-emerald-400" />
      </header>

      {/* ── Professional Summary ── */}
      {professionalSummary && (
        <div className="px-10 py-5 bg-emerald-50 border-b border-emerald-100">
          <p className="text-sm text-gray-700 leading-relaxed text-center italic">{professionalSummary}</p>
        </div>
      )}

      {/* ── Two-column body ── */}
      <div className="flex px-10 py-8 gap-8">
        {/* Left — Main content */}
        <main className="flex-1">
          {/* Experience */}
          {experience.length > 0 && (
            <section className="mb-6">
              <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-700 border-b-2 border-emerald-200 pb-1 mb-3">
                <i className="fa-solid fa-briefcase mr-1" />{labels.experience}</h2>
              {experience.map((exp, i) => (
                <div key={i} className={i > 0 ? 'mt-4' : ''}>
                  <div className="flex justify-between items-baseline">
                    <h3 className="text-sm font-bold text-gray-900">{exp.title}</h3>
                    <span className="text-[10px] text-gray-500 whitespace-nowrap">{exp.duration}</span>
                  </div>
                  <p className="text-xs text-emerald-600 font-medium">{exp.company}</p>
                  {exp.bullets.length > 0 && (
                    <ul className="mt-1.5 space-y-0.5 text-xs text-gray-700">
                      {exp.bullets.map((b, j) => (
                        <li key={j} className="pl-3 relative before:content-['◆'] before:absolute before:left-0 before:text-emerald-400 before:text-[8px] before:top-0.5">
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
            <section className="mb-6">
              <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-700 border-b-2 border-emerald-200 pb-1 mb-2">
                <i className="fa-solid fa-book mr-1" />{labels.courses}</h2>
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
              <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-700 border-b-2 border-emerald-200 pb-1 mb-2">{labels.additional}</h2>
              <p className="text-xs text-gray-700">{extraInformation}</p>
            </section>
          )}
        </main>

        {/* Right — Sidebar */}
        <aside className="w-56 flex-shrink-0">
          {/* Education */}
          {education.length > 0 && (
            <section className="mb-6">
              <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-700 border-b-2 border-emerald-200 pb-1 mb-3">
                <i className="fa-solid fa-graduation-cap mr-1" />{labels.education}</h2>
              {education.map((edu, i) => (
                <div key={i} className={`bg-emerald-50 rounded-lg p-3 ${i > 0 ? 'mt-2' : ''}`}>
                  <p className="text-xs font-bold text-gray-900">{edu.degree}</p>
                  <p className="text-[10px] text-gray-600 mt-0.5">{edu.school}</p>
                  <p className="text-[10px] text-emerald-600 font-medium mt-0.5">{edu.year}</p>
                </div>
              ))}
            </section>
          )}

          {/* Skills */}
          {(skillGroups && skillGroups.length > 0 ? true : skills.length > 0) && (
            <section className="mb-6">
              <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-700 border-b-2 border-emerald-200 pb-1 mb-3">
                <i className="fa-solid fa-code mr-1" />{labels.skills}</h2>
              {skillGroups && skillGroups.length > 0 ? (
                <div className="space-y-2">
                  {skillGroups.map((group, i) => (
                    <div key={i}>
                      <p className="text-[10px] font-bold text-emerald-700 mb-1">{group.category}</p>
                      <div className="flex flex-wrap gap-1">
                        {group.skills.map((skill, j) => (
                          <span key={j} className="px-2 py-0.5 text-[9px] bg-emerald-100 text-emerald-800 rounded-full font-medium">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap gap-1">
                  {skills.map((skill, i) => (
                    <span key={i} className="px-2 py-0.5 text-[9px] bg-emerald-100 text-emerald-800 rounded-full font-medium">
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Certifications */}
          {certifications.length > 0 && (
            <section className="mb-6">
              <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-700 border-b-2 border-emerald-200 pb-1 mb-2">
                <i className="fa-solid fa-certificate mr-1" />{labels.certifications}</h2>
              {certifications.map((cert, i) => (
                <div key={i} className={`text-xs ${i > 0 ? 'mt-2' : ''} flex items-start gap-2`}>
                  {cert.badgeUrl && <img src={cert.badgeUrl} alt="" className="w-5 h-5 object-contain shrink-0" />}
                  <div>
                    <p className="font-semibold text-gray-800">{cert.name}</p>
                    <p className="text-[10px] text-gray-500">{cert.issuer}, {cert.year}</p>
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* Languages */}
          {languages.length > 0 && (
            <section>
              <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-700 border-b-2 border-emerald-200 pb-1 mb-2">
                <i className="fa-solid fa-language mr-1" />{labels.languages}</h2>
              <ul className="text-xs text-gray-700 space-y-1">
                {languages.map((lang, i) => <li key={i}>{lang}</li>)}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
};

export default ElegantTemplate;
