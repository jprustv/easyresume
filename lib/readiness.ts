import { ProfileData } from '../types';

export type ReadinessSuggestionKey =
  | 'targetJobTitle'
  | 'experienceBullets'
  | 'skills'
  | 'experienceEntries'
  | 'about'
  | 'avatar'
  | 'languages'
  | 'certifications'
  | 'education'
  | 'courses'
  | 'none';

export function getTopReadinessSuggestion(profile: ProfileData): { key: ReadinessSuggestionKey } {
  if (!profile) return { key: 'none' };

  // Highest impact: target job title
  if (!profile.targetJobTitle || !String(profile.targetJobTitle).trim()) return { key: 'targetJobTitle' };

  // Experience bullets (sum across experiences)
  const totalBullets = (profile.experience || []).reduce((acc, e) => acc + (e.bullets ? e.bullets.length : 0), 0);
  if (totalBullets === 0) return { key: 'experienceBullets' };

  // Skills: recommend if not many skills present
  const skillsCount = (profile.skills || []).filter(Boolean).length;
  if (skillsCount < 3) return { key: 'skills' };

  // Experience entries completeness (title/company/duration)
  const completeExpEntries = (profile.experience || []).filter(e => e.company && e.duration && e.title).length;
  if (completeExpEntries === 0) return { key: 'experienceEntries' };

  // About/facts bullets
  const aboutCount = (profile.aboutBullets || []).length;
  if (aboutCount < 2) return { key: 'about' };

  // Avatar
  if (!profile.avatarUrl) return { key: 'avatar' };

  // Languages
  if (!profile.languages || profile.languages.length === 0) return { key: 'languages' };

  // Certifications
  if (!profile.certifications || profile.certifications.length === 0) return { key: 'certifications' };

  // Education
  if (!profile.education || profile.education.length === 0) return { key: 'education' };

  // Courses
  if (!profile.courses || profile.courses.length === 0) return { key: 'courses' };

  return { key: 'none' };
}
