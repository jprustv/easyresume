import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * Nature Template — earthy green palette with organic rounded shapes.
 * Two-column layout with a sage-green sidebar. Good for sustainability,
 * healthcare, education roles.
 */
const NatureTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
  const {
    fullName, headline, email, phone, location, linkedinUrl, portfolioUrl,
    avatarUrl, professionalSummary, experience, education, skills, skillGroups,
    certifications, courses, languages, extraInformation,
    detectedLanguage,

  } = content;


  const labels = getSectionLabels(detectedLanguage);

  return (
    <div className="bg-white text-gray-900 font-sans leading-relaxed flex min-h-[297mm]">
      {/* Sidebar */}
      <aside className="w-64 bg-emerald-800 text-white px-5 py-10 flex-shrink-0">
        {avatarUrl && (
          <div className="flex justify-center mb-5">
            <img src={avatarUrl} alt={fullName} className="w-24 h-24 rounded-full object-cover border-4 border-emerald-400" />
          </div>
        )}
        <h1 className="text-lg font-bold text-center">{fullName}</h1>
        {headline && <p className="text-[10px] text-emerald-200 text-center mt-1">{headline}</p>}

        {/* Contact */}
        <div className="mt-6 space-y-2">
          <h3 className="text-[9px] font-bold uppercase tracking-widest text-emerald-300 mb-1">{labels.contact}</h3>
          {email && <p className="text-[10px] text-emerald-100"><i className="fa-solid fa-envelope mr-2 text-emerald-300" />{email}</p>}
          {phone && <p className="text-[10px] text-emerald-100"><i className="fa-solid fa-phone mr-2 text-emerald-300" />{phone}</p>}
          {location && <p className="text-[10px] text-emerald-100"><i className="fa-solid fa-location-dot mr-2 text-emerald-300" />{location}</p>}
          {linkedinUrl && <p className="text-[10px]"><a href={ensureHttps(linkedinUrl)} className="text-emerald-100 hover:text-white"><i className="fa-brands fa-linkedin mr-2 text-emerald-300" />{linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}</a></p>}
          {portfolioUrl && <p className="text-[10px]"><a href={ensureHttps(portfolioUrl)} className="text-emerald-100 hover:text-white"><i className="fa-solid fa-globe mr-2 text-emerald-300" />{portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}</a></p>}
        </div>

        {/* Skills as tags */}
        {(skillGroups && skillGroups.length > 0 ? true : skills.length > 0) && (
          <div className="mt-6">
            <h3 className="text-[9px] font-bold uppercase tracking-widest text-emerald-300 mb-2">{labels.skills}</h3>
            {skillGroups && skillGroups.length > 0 ? (
              skillGroups.map((g, i) => (
                <div key={i} className="mb-2">
                  <p className="text-[8px] font-bold text-emerald-200 uppercase mb-1">{g.category}</p>
                  <div className="flex flex-wrap gap-1">
                    {g.skills.map((s, j) => <span key={j} className="text-[8px] bg-emerald-700 text-emerald-100 px-1.5 py-0.5 rounded-full">{s}</span>)}
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-wrap gap-1">
                {skills.map((s, i) => <span key={i} className="text-[8px] bg-emerald-700 text-emerald-100 px-1.5 py-0.5 rounded-full">{s}</span>)}
              </div>
            )}
          </div>
        )}

        {languages.length > 0 && (
          <div className="mt-6">
            <h3 className="text-[9px] font-bold uppercase tracking-widest text-emerald-300 mb-2">{labels.languages}</h3>
            <ul className="text-[10px] text-emerald-100 space-y-1">
              {languages.map((l, i) => <li key={i}>🌿 {l}</li>)}
            </ul>
          </div>
        )}

        {certifications.length > 0 && (
          <div className="mt-6">
            <h3 className="text-[9px] font-bold uppercase tracking-widest text-emerald-300 mb-2">{labels.certifications}</h3>
            {certifications.map((c, i) => (
              <div key={i} className="text-[10px] text-emerald-100 mb-1 flex items-start gap-1.5">
                {c.badgeUrl && <img src={c.badgeUrl} alt="" className="w-4 h-4 object-contain shrink-0" />}
                <div>
                  <p className="font-semibold">{c.name}</p>
                  <p className="text-emerald-300">{c.issuer}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </aside>

      {/* Main */}
      <main className="flex-1 px-8 py-10">
        {professionalSummary && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-700 mb-2">{labels.aboutMe}</h2>
            <p className="text-sm text-gray-700 leading-relaxed bg-emerald-50 rounded-lg p-4 border border-emerald-100">{professionalSummary}</p>
          </section>
        )}

        {experience.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-700 mb-4">{labels.experience}</h2>
            {experience.map((exp, i) => (
              <div key={i} className={i > 0 ? 'mt-4 pt-4 border-t border-emerald-100' : ''}>
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">{exp.title}</h3>
                    <p className="text-xs text-emerald-600 font-medium">{exp.company}</p>
                  </div>
                  <span className="text-[10px] text-gray-400 whitespace-nowrap">{exp.duration}</span>
                </div>
                {exp.bullets.length > 0 && (
                  <ul className="mt-2 space-y-1 text-xs text-gray-700">
                    {exp.bullets.map((b, j) => <li key={j} className="pl-3 relative before:content-['•'] before:absolute before:left-0 before:text-emerald-500">{b}</li>)}
                  </ul>
                )}
              </div>
            ))}
          </section>
        )}

        {education.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-700 mb-3">{labels.education}</h2>
            {education.map((edu, i) => (
              <div key={i} className={`flex justify-between items-baseline ${i > 0 ? 'mt-2' : ''}`}>
                <div>
                  <p className="text-sm font-semibold text-gray-900">{edu.degree}</p>
                  <p className="text-xs text-gray-500">{edu.school}</p>
                </div>
                <span className="text-[10px] text-gray-400">{edu.year}</span>
              </div>
            ))}
          </section>
        )}

        {courses.length > 0 && (
          <section className="mb-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-700 mb-2">{labels.courses}</h2>
            {courses.map((c, i) => <p key={i} className="text-xs text-gray-700"><span className="font-semibold">{c.name}</span> — {c.institution}, {c.year}</p>)}
          </section>
        )}

        {extraInformation && (
          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest text-emerald-700 mb-1">{labels.additional}</h2>
            <p className="text-xs text-gray-700">{extraInformation}</p>
          </section>
        )}
      </main>
    </div>
  );
};

export default NatureTemplate;
