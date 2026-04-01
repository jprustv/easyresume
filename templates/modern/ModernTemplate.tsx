import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * Modern Template — clean single-column layout with subtle accent colors.
 *
 * Design notes:
 * - Full-width header with name, headline, and contact row
 * - Professional summary box with left accent border
 * - Sections separated by thin horizontal rules
 * - Tailwind utility classes (rendered via CDN in Lambda)
 * - Font Awesome 6 icons for contact info (loaded globally)
 * - No fixed height — Lambda measures #resume-root to fit content
 */
const ModernTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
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
    <div className="bg-white text-slate-900 px-12 py-10 font-sans leading-relaxed">
      {/* ── Header ── */}
      <header className="mb-6">
        <div className="flex items-center gap-6">
          {avatarUrl && (
            <img
              src={avatarUrl}
              alt={fullName}
              className="w-20 h-20 rounded-full object-cover border-2 border-slate-200"
            />
          )}
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">{fullName}</h1>
            {headline && (
              <p className="text-base text-slate-500 mt-1">{headline}</p>
            )}
          </div>
        </div>

        {/* Contact row */}
        <div className="flex flex-wrap gap-x-5 gap-y-1 mt-4 text-sm text-slate-600">
          {email && (
            <span>
              <i className="fa-solid fa-envelope mr-1 text-slate-400" />
              {email}
            </span>
          )}
          {phone && (
            <span>
              <i className="fa-solid fa-phone mr-1 text-slate-400" />
              {phone}
            </span>
          )}
          {location && (
            <span>
              <i className="fa-solid fa-location-dot mr-1 text-slate-400" />
              {location}
            </span>
          )}
          {linkedinUrl && (
            <a href={ensureHttps(linkedinUrl)} target="_blank" rel="noopener noreferrer" className="text-slate-600 hover:text-blue-600">
              <i className="fa-brands fa-linkedin mr-1 text-slate-400" />
              {linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}
            </a>
          )}
          {portfolioUrl && (
            <a href={ensureHttps(portfolioUrl)} target="_blank" rel="noopener noreferrer" className="text-slate-600 hover:text-blue-600">
              <i className="fa-solid fa-globe mr-1 text-slate-400" />
              {portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}
            </a>
          )}
        </div>
      </header>

      {/* ── Professional Summary ── */}
      {professionalSummary && (
        <section className="mb-6">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-2">{labels.summary}</h2>
          <p className="text-sm text-slate-700 border-l-4 border-blue-500 pl-4">
            {professionalSummary}
          </p>
        </section>
      )}

      <hr className="border-slate-200 mb-6" />

      {/* ── Experience ── */}
      {experience.length > 0 && (
        <section className="mb-6">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-3">{labels.experience}</h2>
          {experience.map((exp, i) => (
            <div key={i} className={i > 0 ? 'mt-4' : ''}>
              <div className="flex justify-between items-baseline">
                <h3 className="text-sm font-semibold text-slate-900">{exp.title}</h3>
                <span className="text-xs text-slate-500 whitespace-nowrap">{exp.duration}</span>
              </div>
              <p className="text-sm text-slate-600">{exp.company}</p>
              {exp.bullets.length > 0 && (
                <ul className="list-disc list-outside ml-5 mt-1 space-y-0.5 text-sm text-slate-700">
                  {exp.bullets.map((b, j) => (
                    <li key={j}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </section>
      )}

      {/* ── Education ── */}
      {education.length > 0 && (
        <section className="mb-6">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-3">{labels.education}</h2>
          {education.map((edu, i) => (
            <div key={i} className={i > 0 ? 'mt-2' : ''}>
              <div className="flex justify-between items-baseline">
                <h3 className="text-sm font-semibold text-slate-900">{edu.degree}</h3>
                <span className="text-xs text-slate-500">{edu.year}</span>
              </div>
              <p className="text-sm text-slate-600">{edu.school}</p>
            </div>
          ))}
        </section>
      )}

      {/* ── Skills ── */}
      {(skillGroups && skillGroups.length > 0 ? true : skills.length > 0) && (
        <section className="mb-6">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-3">{labels.skills}</h2>
          {skillGroups && skillGroups.length > 0 ? (
            <div className="space-y-2">
              {skillGroups.map((group, i) => (
                <div key={i} className="text-sm">
                  <span className="font-semibold text-slate-800">{group.category}: </span>
                  <span className="text-slate-700">{group.skills.join(', ')}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {skills.map((skill, i) => (
                <span
                  key={i}
                  className="px-2.5 py-0.5 text-xs font-medium bg-slate-100 text-slate-700 rounded-full"
                >
                  {skill}
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ── Certifications ── */}
      {certifications.length > 0 && (
        <section className="mb-6">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-3">{labels.certifications}</h2>
          {certifications.map((cert, i) => (
            <div key={i} className={`text-sm ${i > 0 ? 'mt-1' : ''} flex items-center gap-2`}>
              {cert.badgeUrl && <img src={cert.badgeUrl} alt="" className="w-6 h-6 object-contain shrink-0" />}
              <div>
                <span className="font-semibold text-slate-800">{cert.name}</span>
                <span className="text-slate-500"> — {cert.issuer}, {cert.year}</span>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* ── Courses ── */}
      {courses.length > 0 && (
        <section className="mb-6">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-3">{labels.courses}</h2>
          {courses.map((course, i) => (
            <div key={i} className={`text-sm ${i > 0 ? 'mt-1' : ''}`}>
              <span className="font-semibold text-slate-800">{course.name}</span>
              <span className="text-slate-500"> — {course.institution}, {course.year}</span>
            </div>
          ))}
        </section>
      )}

      {/* ── Languages ── */}
      {languages.length > 0 && (
        <section className="mb-6">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-3">{labels.languages}</h2>
          <p className="text-sm text-slate-700">{languages.join(' · ')}</p>
        </section>
      )}

      {/* ── Extra Information ── */}
      {extraInformation && (
        <section className="mb-6">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-3">{labels.additionalInfo}</h2>
          <p className="text-sm text-slate-700">{extraInformation}</p>
        </section>
      )}
    </div>
  );
};

export default ModernTemplate;
