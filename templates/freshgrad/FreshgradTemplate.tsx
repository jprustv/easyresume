import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * Freshgrad Template — optimized for entry-level / recent graduates.
 * Puts education first, uses a vibrant teal accent, and includes
 * a skills highlight bar for quick scanning by recruiters.
 */
const FreshgradTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
  const {
    fullName, headline, email, phone, location, linkedinUrl, portfolioUrl,
    avatarUrl, professionalSummary, experience, education, skills, skillGroups,
    certifications, courses, languages, extraInformation,
    detectedLanguage,

  } = content;


  const labels = getSectionLabels(detectedLanguage);

  return (
    <div className="bg-white text-gray-900 font-sans leading-relaxed min-h-[297mm]">
      {/* Hero Header */}
      <header className="bg-teal-600 text-white px-10 py-8">
        <div className="flex items-center gap-5">
          {avatarUrl && (
            <img src={avatarUrl} alt={fullName} className="w-20 h-20 rounded-full object-cover border-3 border-teal-300" />
          )}
          <div>
            <h1 className="text-2xl font-bold">{fullName}</h1>
            {headline && <p className="text-teal-100 text-sm mt-1">{headline}</p>}
          </div>
        </div>
        <div className="flex flex-wrap gap-4 mt-4 text-xs text-teal-100">
          {email && <span><i className="fa-solid fa-envelope mr-1" />{email}</span>}
          {phone && <span><i className="fa-solid fa-phone mr-1" />{phone}</span>}
          {location && <span><i className="fa-solid fa-location-dot mr-1" />{location}</span>}
          {linkedinUrl && <a href={ensureHttps(linkedinUrl)} className="hover:text-white"><i className="fa-brands fa-linkedin mr-1" />{linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
          {portfolioUrl && <a href={ensureHttps(portfolioUrl)} className="hover:text-white"><i className="fa-solid fa-globe mr-1" />{portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
        </div>
      </header>

      {/* Skills Bar */}
      {(skillGroups && skillGroups.length > 0 ? true : skills.length > 0) && (
        <div className="bg-teal-50 border-b border-teal-100 px-10 py-3">
          <div className="flex flex-wrap gap-2">
            {(skillGroups && skillGroups.length > 0 ? skillGroups.flatMap(g => g.skills) : skills).map((s, i) => (
              <span key={i} className="text-[10px] bg-teal-100 text-teal-700 px-2 py-0.5 rounded-full font-medium">{s}</span>
            ))}
          </div>
        </div>
      )}

      <div className="px-10 py-8">
        {/* Summary */}
        {professionalSummary && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-teal-600 mb-2">{labels.aboutMe}</h2>
            <p className="text-sm text-gray-700 leading-relaxed">{professionalSummary}</p>
          </section>
        )}

        {/* Education — displayed first for fresh grads */}
        {education.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-teal-600 mb-3">{labels.education}</h2>
            {education.map((edu, i) => (
              <div key={i} className={`flex justify-between items-baseline ${i > 0 ? 'mt-2' : ''}`}>
                <div>
                  <p className="text-sm font-bold text-gray-900">{edu.degree}</p>
                  <p className="text-xs text-gray-500">{edu.school}</p>
                </div>
                <span className="text-[10px] text-gray-400">{edu.year}</span>
              </div>
            ))}
          </section>
        )}

        {/* Experience */}
        {experience.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-teal-600 mb-3">{labels.experience}</h2>
            {experience.map((exp, i) => (
              <div key={i} className={i > 0 ? 'mt-4' : ''}>
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">{exp.title}</h3>
                    <p className="text-xs text-teal-600 font-medium">{exp.company}</p>
                  </div>
                  <span className="text-[10px] text-gray-400 whitespace-nowrap">{exp.duration}</span>
                </div>
                {exp.bullets.length > 0 && (
                  <ul className="mt-2 space-y-1 text-xs text-gray-700">
                    {exp.bullets.map((b, j) => <li key={j} className="pl-3 relative before:content-['▸'] before:absolute before:left-0 before:text-teal-400">{b}</li>)}
                  </ul>
                )}
              </div>
            ))}
          </section>
        )}

        {/* Courses */}
        {courses.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-teal-600 mb-2">{labels.coursesTraining}</h2>
            <div className="grid grid-cols-2 gap-2">
              {courses.map((c, i) => (
                <div key={i} className="bg-gray-50 rounded p-2 border border-gray-100">
                  <p className="text-xs font-semibold text-gray-800">{c.name}</p>
                  <p className="text-[10px] text-gray-500">{c.institution}, {c.year}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Certifications */}
        {certifications.length > 0 && (
          <section className="mb-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-teal-600 mb-2">{labels.certifications}</h2>
            <div className="flex flex-wrap gap-2">
              {certifications.map((c, i) => <span key={i} className="text-[10px] bg-teal-50 text-teal-700 px-2 py-1 rounded border border-teal-100 inline-flex items-center gap-1">{c.badgeUrl && <img src={c.badgeUrl} alt="" className="w-4 h-4 object-contain" />}{c.name} — {c.issuer}</span>)}
            </div>
          </section>
        )}

        {/* Languages */}
        {languages.length > 0 && (
          <section className="mb-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-teal-600 mb-2">{labels.languages}</h2>
            <p className="text-xs text-gray-600">{languages.join(' · ')}</p>
          </section>
        )}

        {extraInformation && (
          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest text-teal-600 mb-1">{labels.additional}</h2>
            <p className="text-xs text-gray-700">{extraInformation}</p>
          </section>
        )}
      </div>
    </div>
  );
};

export default FreshgradTemplate;
