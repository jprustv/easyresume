/**
 * Provides translated section headings for resume templates.
 *
 * Each template calls `getSectionLabels(content.detectedLanguage)` once and
 * uses the returned object instead of hardcoded English strings.
 *
 * To add a new language: add an entry to `LABELS` below.
 */

export interface SectionLabels {
  // "About" variants
  summary: string;
  about: string;
  aboutMe: string;
  profile: string;

  // Experience variants
  experience: string;
  workExperience: string;
  professionalExperience: string;

  // Other sections
  education: string;
  skills: string;
  expertise: string;
  certifications: string;
  courses: string;
  coursesTraining: string;
  languages: string;
  additional: string;
  additionalInfo: string;
  contact: string;
}

const LABELS: Record<string, SectionLabels> = {
  en: {
    summary: 'Professional Summary',
    about: 'About',
    aboutMe: 'About Me',
    profile: 'Profile',
    experience: 'Experience',
    workExperience: 'Work Experience',
    professionalExperience: 'Professional Experience',
    education: 'Education',
    skills: 'Skills',
    expertise: 'Expertise',
    certifications: 'Certifications',
    courses: 'Courses',
    coursesTraining: 'Courses & Training',
    languages: 'Languages',
    additional: 'Additional',
    additionalInfo: 'Additional Information',
    contact: 'Contact',
  },
  pt: {
    summary: 'Resumo Profissional',
    about: 'Sobre',
    aboutMe: 'Sobre Mim',
    profile: 'Perfil',
    experience: 'Experiência',
    workExperience: 'Experiência Profissional',
    professionalExperience: 'Experiência Profissional',
    education: 'Formação',
    skills: 'Habilidades',
    expertise: 'Especialização',
    certifications: 'Certificações',
    courses: 'Cursos',
    coursesTraining: 'Cursos e Treinamentos',
    languages: 'Idiomas',
    additional: 'Informações Adicionais',
    additionalInfo: 'Informações Adicionais',
    contact: 'Contato',
  },
};

/**
 * Returns section labels for the given language code.
 * Falls back to English for any unsupported language.
 */
export function getSectionLabels(lang?: string): SectionLabels {
  if (!lang) return LABELS.en;
  const key = lang.toLowerCase().slice(0, 2);
  return LABELS[key] ?? LABELS.en;
}
