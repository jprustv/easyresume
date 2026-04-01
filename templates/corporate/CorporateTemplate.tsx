import React from 'react';
import type { ResumeContent } from '../../types';
import { ensureHttps } from '../urlHelper';
import { getSectionLabels } from '../sectionLabels';

/**
 * Corporate Template — conservative navy + gold design for banking, law, consulting.
 * Single-column with horizontal rule separators and serif-influenced styling.
 */
const CorporateTemplate: React.FC<{ content: ResumeContent }> = ({ content }) => {
  const {
    fullName, headline, email, phone, location, linkedinUrl, portfolioUrl,
    avatarUrl, professionalSummary, experience, education, skills, skillGroups,
    certifications, courses, languages, extraInformation,
    detectedLanguage,

  } = content;


  const labels = getSectionLabels(detectedLanguage);

  return (
    <div className="bg-white text-gray-900 font-serif leading-relaxed min-h-[297mm] px-12 py-10">
      {/* Header */}
      <header className="border-b-2 border-amber-600 pb-5 mb-6">
        <div className="flex items-center gap-5">
          {avatarUrl && (
            <img src={avatarUrl} alt={fullName} className="w-20 h-20 rounded-full object-cover border-2 border-amber-500" />
          )}
          <div>
            <h1 className="text-2xl font-bold text-navy-900" style={{ color: '#1a2744' }}>{fullName}</h1>
            {headline && <p className="text-sm text-amber-700 mt-0.5 font-medium">{headline}</p>}
            <div className="flex flex-wrap gap-4 mt-2 text-[10px] text-gray-500">
              {email && <span><i className="fa-solid fa-envelope mr-1" />{email}</span>}
              {phone && <span><i className="fa-solid fa-phone mr-1" />{phone}</span>}
              {location && <span><i className="fa-solid fa-location-dot mr-1" />{location}</span>}
              {linkedinUrl && <a href={ensureHttps(linkedinUrl)} className="hover:text-amber-700"><i className="fa-brands fa-linkedin mr-1" />{linkedinUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
              {portfolioUrl && <a href={ensureHttps(portfolioUrl)} className="hover:text-amber-700"><i className="fa-solid fa-globe mr-1" />{portfolioUrl.replace(/^https?:\/\/(www\.)?/, '')}</a>}
            </div>
          </div>
        </div>
      </header>

      {/* Summary */}
      {professionalSummary && (
        <section className="mb-6">
          <h2 className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: '#1a2744' }}>{labels.summary}</h2>
          <p className="text-sm text-gray-700 leading-relaxed">{professionalSummary}</p>
        </section>
      )}

      {/* Experience */}
      {experience.length > 0 && (
        <section className="mb-6">
          <h2 className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: '#1a2744' }}>{labels.experience}</h2>
          {experience.map((exp, i) => (
            <div key={i} className={i > 0 ? 'mt-4 pt-4 border-t border-gray-200' : ''}>
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-sm font-bold text-gray-900">{exp.title}</h3>
                  <p className="text-xs text-amber-700 font-medium">{exp.company}</p>
                </div>
                <span className="text-[10px] text-gray-400 whitespace-nowrap">{exp.duration}</span>
              </div>
              {exp.bullets.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs text-gray-700 list-disc list-inside">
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
          <h2 className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: '#1a2744' }}>{labels.education}</h2>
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

      {/* Skills */}
      {(skillGroups && skillGroups.length > 0 ? true : skills.length > 0) && (
        <section className="mb-6">
          <h2 className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: '#1a2744' }}>{labels.skills}</h2>
          {skillGroups && skillGroups.length > 0 ? (
            skillGroups.map((g, i) => (
              <div key={i} className="mb-2">
                <span className="text-[10px] font-bold text-gray-600 uppercase">{g.category}: </span>
                <span className="text-xs text-gray-700">{g.skills.join(', ')}</span>
              </div>
            ))
          ) : (
            <p className="text-xs text-gray-700">{skills.join(' · ')}</p>
          )}
        </section>
      )}

      {/* Certifications */}
      {certifications.length > 0 && (
        <section className="mb-4">
          <h2 className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: '#1a2744' }}>{labels.certifications}</h2>
          {certifications.map((c, i) => (
            <div key={i} className="text-xs text-gray-700 flex items-center gap-2">
              {c.badgeUrl && <img src={c.badgeUrl} alt="" className="w-5 h-5 object-contain shrink-0" />}
              <p><span className="font-semibold">{c.name}</span> — {c.issuer}, {c.year}</p>
            </div>
          ))}
        </section>
      )}

      {/* Bottom row */}
      <div className="flex gap-8">
        {courses.length > 0 && (
          <section className="flex-1">
            <h2 className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: '#1a2744' }}>{labels.courses}</h2>
            {courses.map((c, i) => <p key={i} className="text-[10px] text-gray-700"><span className="font-semibold">{c.name}</span> — {c.institution}</p>)}
          </section>
        )}
        {languages.length > 0 && (
          <section>
            <h2 className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: '#1a2744' }}>{labels.languages}</h2>
            <p className="text-xs text-gray-600">{languages.join(', ')}</p>
          </section>
        )}
      </div>

      {extraInformation && (
        <section className="mt-4">
          <h2 className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: '#1a2744' }}>{labels.additionalInfo}</h2>
          <p className="text-xs text-gray-700">{extraInformation}</p>
        </section>
      )}
    </div>
  );
};

export default CorporateTemplate;
