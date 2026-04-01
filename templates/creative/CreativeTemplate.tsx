import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * Creative Template — two-column layout with a colored left sidebar for
 * contact info and skills, and a wide right content area. More visual flair
 * with accent colors and skill tags.
 */
const CreativeTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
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
    <div className="bg-white text-slate-900 font-sans leading-relaxed flex min-h-[297mm]">
      {/* ── Left Sidebar ── */}
      <aside className="w-64 bg-indigo-900 text-white px-6 py-10 flex-shrink-0">
        {avatarUrl && (
          <img
            src={avatarUrl}
            alt={fullName}
            className="w-24 h-24 rounded-full object-cover border-4 border-indigo-400 mx-auto mb-4"
          />
        )}
        <h1 className="text-xl font-bold text-center">{fullName}</h1>
        {headline && (
          <p className="text-xs text-indigo-300 text-center mt-1">{headline}</p>
        )}

        {/* Contact */}
        <div className="mt-6 space-y-2 text-xs">
          <h3 className="text-[10px] font-semibold uppercase tracking-widest text-indigo-300">{labels.contact}</h3>
          {email && (
            <div className="flex items-start gap-2">
              <i className="fa-solid fa-envelope mt-0.5 text-indigo-400" />
              <span className="break-all">{email}</span>
            </div>
          )}
          {phone && (
            <div className="flex items-start gap-2">
              <i className="fa-solid fa-phone mt-0.5 text-indigo-400" />
              <span>{phone}</span>
            </div>
          )}
          {location && (
            <div className="flex items-start gap-2">
              <i className="fa-solid fa-location-dot mt-0.5 text-indigo-400" />
              <span>{location}</span>
            </div>
          )}
          {linkedinUrl && (
            <div className="flex items-start gap-2">
              <i className="fa-brands fa-linkedin mt-0.5 text-indigo-400" />
              <a href={ensureHttps(linkedinUrl)} target="_blank" rel="noopener noreferrer" className="break-all text-white hover:text-indigo-200">{linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>
            </div>
          )}
          {portfolioUrl && (
            <div className="flex items-start gap-2">
              <i className="fa-solid fa-globe mt-0.5 text-indigo-400" />
              <a href={ensureHttps(portfolioUrl)} target="_blank" rel="noopener noreferrer" className="break-all text-white hover:text-indigo-200">{portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>
            </div>
          )}
        </div>

        {/* Skills */}
        {(skillGroups && skillGroups.length > 0 ? true : skills.length > 0) && (
          <div className="mt-6">
            <h3 className="text-[10px] font-semibold uppercase tracking-widest text-indigo-300 mb-2">{labels.skills}</h3>
            {skillGroups && skillGroups.length > 0 ? (
              <div className="space-y-3">
                {skillGroups.map((group, i) => (
                  <div key={i}>
                    <p className="text-[10px] font-semibold text-indigo-300 mb-1">{group.category}</p>
                    <div className="flex flex-wrap gap-1">
                      {group.skills.map((skill, j) => (
                        <span
                          key={j}
                          className="px-2 py-0.5 text-[10px] bg-indigo-700 text-indigo-100 rounded-full"
                        >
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
                  <span
                    key={i}
                    className="px-2 py-0.5 text-[10px] bg-indigo-700 text-indigo-100 rounded-full"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Languages */}
        {languages.length > 0 && (
          <div className="mt-6">
            <h3 className="text-[10px] font-semibold uppercase tracking-widest text-indigo-300 mb-2">{labels.languages}</h3>
            <ul className="text-xs space-y-1">
              {languages.map((lang, i) => (
                <li key={i}>{lang}</li>
              ))}
            </ul>
          </div>
        )}
      </aside>

      {/* ── Right Content ── */}
      <main className="flex-1 px-8 py-10">
        {/* Professional Summary */}
        {professionalSummary && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-700 mb-2">{labels.about}</h2>
            <p className="text-sm text-slate-700">{professionalSummary}</p>
          </section>
        )}

        {/* Experience */}
        {experience.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-700 mb-3">{labels.experience}</h2>
            {experience.map((exp, i) => (
              <div key={i} className={i > 0 ? 'mt-4' : ''}>
                <div className="flex justify-between items-baseline">
                  <h3 className="text-sm font-semibold text-slate-900">{exp.title}</h3>
                  <span className="text-xs text-slate-500 whitespace-nowrap">{exp.duration}</span>
                </div>
                <p className="text-sm text-indigo-600 font-medium">{exp.company}</p>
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

        {/* Education */}
        {education.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-700 mb-3">{labels.education}</h2>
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

        {/* Certifications */}
        {certifications.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-700 mb-2">{labels.certifications}</h2>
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

        {/* Courses */}
        {courses.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-700 mb-2">{labels.courses}</h2>
            {courses.map((course, i) => (
              <div key={i} className={`text-sm ${i > 0 ? 'mt-1' : ''}`}>
                <span className="font-semibold text-slate-800">{course.name}</span>
                <span className="text-slate-500"> — {course.institution}, {course.year}</span>
              </div>
            ))}
          </section>
        )}

        {/* Extra Information */}
        {extraInformation && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-700 mb-2">{labels.additional}</h2>
            <p className="text-sm text-slate-700">{extraInformation}</p>
          </section>
        )}
      </main>
    </div>
  );
};

export default CreativeTemplate;
