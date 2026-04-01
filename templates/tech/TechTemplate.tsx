import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * Tech Template — developer/engineer focused with a terminal-inspired header,
 * monospace accents, and a structured grid layout for projects and skills.
 */
const TechTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
  const {
    fullName, headline, email, phone, location, linkedinUrl, portfolioUrl,
    avatarUrl, professionalSummary, experience, education, skills, skillGroups,
    certifications, courses, languages, extraInformation,
    detectedLanguage,

  } = content;


  const labels = getSectionLabels(detectedLanguage);

  return (
    <div className="bg-white text-gray-900 font-sans leading-relaxed min-h-[297mm]">
      {/* Terminal-style header */}
      <header className="bg-gray-900 text-green-400 px-10 py-6 font-mono">
        <div className="flex items-center gap-2 mb-3 text-xs text-gray-500">
          <span className="w-3 h-3 rounded-full bg-red-500" />
          <span className="w-3 h-3 rounded-full bg-yellow-500" />
          <span className="w-3 h-3 rounded-full bg-green-500" />
          <span className="ml-2">resume.tsx</span>
        </div>
        <div className="flex items-center gap-5">
          {avatarUrl && (
            <img src={avatarUrl} alt={fullName} className="w-16 h-16 rounded-lg object-cover border border-green-600" />
          )}
          <div>
            <h1 className="text-xl font-bold text-green-300">{`> ${fullName}`}</h1>
            {headline && <p className="text-xs text-gray-400 mt-1">{`// ${headline}`}</p>}
          </div>
        </div>
        <div className="flex flex-wrap gap-4 mt-4 text-[10px] text-gray-400">
          {email && <span><i className="fa-solid fa-envelope mr-1 text-green-500" />{email}</span>}
          {phone && <span><i className="fa-solid fa-phone mr-1 text-green-500" />{phone}</span>}
          {location && <span><i className="fa-solid fa-location-dot mr-1 text-green-500" />{location}</span>}
          {linkedinUrl && <a href={ensureHttps(linkedinUrl)} className="hover:text-green-300"><i className="fa-brands fa-linkedin mr-1 text-green-500" />{linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
          {portfolioUrl && <a href={ensureHttps(portfolioUrl)} className="hover:text-green-300"><i className="fa-solid fa-globe mr-1 text-green-500" />{portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
        </div>
      </header>

      {/* Skills bar */}
      {(skillGroups && skillGroups.length > 0 ? true : skills.length > 0) && (
        <div className="bg-gray-50 border-b border-gray-200 px-10 py-3">
          <div className="flex flex-wrap gap-2">
            {(skillGroups && skillGroups.length > 0 ? skillGroups.flatMap(g => g.skills) : skills).map((s, i) => (
              <span key={i} className="text-[10px] bg-gray-800 text-green-300 px-2 py-0.5 rounded font-mono">{s}</span>
            ))}
          </div>
        </div>
      )}

      <div className="px-10 py-8">
        {/* Summary */}
        {professionalSummary && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-800 mb-2 font-mono">{`/* ${labels.about} */`}</h2>
            <p className="text-sm text-gray-700 leading-relaxed">{professionalSummary}</p>
          </section>
        )}

        {/* Experience */}
        {experience.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-800 mb-4 font-mono">{`/* ${labels.experience} */`}</h2>
            {experience.map((exp, i) => (
              <div key={i} className={i > 0 ? 'mt-5' : ''}>
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">{exp.title}</h3>
                    <p className="text-xs text-green-600 font-mono">{exp.company}</p>
                  </div>
                  <span className="text-[10px] text-gray-400 whitespace-nowrap font-mono bg-gray-100 px-2 py-0.5 rounded">{exp.duration}</span>
                </div>
                {exp.bullets.length > 0 && (
                  <ul className="mt-2 space-y-1 text-xs text-gray-700">
                    {exp.bullets.map((b, j) => <li key={j} className="pl-4 relative"><span className="absolute left-0 text-green-500 font-mono">→</span>{b}</li>)}
                  </ul>
                )}
              </div>
            ))}
          </section>
        )}

        {/* Education */}
        {education.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-800 mb-3 font-mono">{`/* ${labels.education} */`}</h2>
            {education.map((edu, i) => (
              <div key={i} className={`flex justify-between items-baseline ${i > 0 ? 'mt-2' : ''}`}>
                <div>
                  <p className="text-sm font-semibold text-gray-900">{edu.degree}</p>
                  <p className="text-xs text-gray-500">{edu.school}</p>
                </div>
                <span className="text-[10px] text-gray-400 font-mono">{edu.year}</span>
              </div>
            ))}
          </section>
        )}

        {/* Certs & Courses */}
        {certifications.length > 0 && (
          <section className="mb-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-800 mb-2 font-mono">{`/* ${labels.certifications} */`}</h2>
            <div className="grid grid-cols-2 gap-2">
              {certifications.map((c, i) => (
                <div key={i} className="bg-gray-50 rounded p-2 border border-gray-100 flex items-start gap-2">
                  {c.badgeUrl && <img src={c.badgeUrl} alt="" className="w-5 h-5 object-contain shrink-0" />}
                  <div>
                    <p className="text-xs font-semibold text-gray-800">{c.name}</p>
                    <p className="text-[10px] text-gray-500">{c.issuer}, {c.year}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
        {courses.length > 0 && (
          <section className="mb-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-800 mb-2 font-mono">{`/* ${labels.courses} */`}</h2>
            {courses.map((c, i) => <p key={i} className="text-xs text-gray-700"><span className="font-semibold">{c.name}</span> — {c.institution}, {c.year}</p>)}
          </section>
        )}
        {languages.length > 0 && (
          <section className="mb-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-800 mb-2 font-mono">{`/* ${labels.languages} */`}</h2>
            <p className="text-xs text-gray-600 font-mono">[{languages.map((l, i) => `"${l}"`).join(', ')}]</p>
          </section>
        )}
        {extraInformation && (
          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest text-gray-800 mb-1 font-mono">{`/* ${labels.additional} */`}</h2>
            <p className="text-xs text-gray-700">{extraInformation}</p>
          </section>
        )}
      </div>
    </div>
  );
};

export default TechTemplate;
