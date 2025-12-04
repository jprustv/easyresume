export interface Experience {
  title: string;
  company: string;
  duration: string;
  description: string;
}

export interface Education {
  school: string;
  degree: string;
  year: string;
}

export interface Certification {
  name: string;
  issuer: string;
  year: string;
  badgeUrl?: string;
}

export interface ProfileData {
  avatarUrl: string;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  role: string;
  headline: string;
  about: string;
  skills: string[];
  experience: Experience[];
  education: Education[];
  certifications: Certification[];
  languages: string[];
}

export const INITIAL_PROFILE_DATA: ProfileData = {
  avatarUrl: "",
  fullName: "",
  email: "",
  phone: "",
  location: "",
  linkedinUrl: "",
  portfolioUrl: "",
  role: "",
  headline: "",
  about: "",
  skills: [],
  experience: [],
  education: [],
  certifications: [],
  languages: []
};

export interface GenerationConfig {
  seed: number;
}
