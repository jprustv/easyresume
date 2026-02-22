/**
 * ATS (Applicant Tracking System) Scoring — pure, deterministic scorer.
 *
 * Evaluates a ProfileData object against ATS best-practice heuristics and
 * returns a 0-100 score, section breakdown, actionable suggestions, and
 * optional keyword matches when a job description is provided.
 *
 * This is a **client-safe, zero-cost** function (no API calls). A separate
 * AI-powered scorer lives in `services/geminiService.ts` for deeper analysis.
 */

import type { ProfileData } from '../types';
import { suggestSkillsForTitle } from './roleSkillMap';

// ── Types ────────────────────────────────────────────────────────────────────

export interface AtsBreakdown {
  contactInfo: number;   // 0-100
  experience: number;    // 0-100
  education: number;     // 0-100
  skills: number;        // 0-100
}

export interface AtsResult {
  /** Overall weighted score 0-100 */
  score: number;
  /** Section-level scores */
  breakdown: AtsBreakdown;
  /** Actionable improvement suggestions */
  suggestions: string[];
  /** Skills/keywords that matched the target role or job description */
  keywordMatches?: string[];
}

export interface AtsOptions {
  /** Free-text job description — skills extracted and matched against profile */
  jobDescription?: string;
}

// ── Weights ──────────────────────────────────────────────────────────────────

const WEIGHTS = {
  contactInfo: 0.15,
  experience: 0.40,
  education: 0.15,
  skills: 0.30,
} as const;

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Normalise a string for case-insensitive comparison */
function norm(s: string): string {
  return s.toLowerCase().trim();
}

/** Extract plausible skill tokens from free text */
function extractKeywords(text: string): string[] {
  // Split on common delimiters, filter short tokens, dedupe
  const tokens = text
    .replace(/[,;./()]/g, ' ')
    .split(/\s+/)
    .map(t => t.trim())
    .filter(t => t.length > 1);

  // Also capture multi-word terms (2-3 word n-grams)
  const words = text.split(/\s+/).map(w => w.replace(/[^a-zA-Z0-9#+.-]/g, '').trim()).filter(Boolean);
  const bigrams: string[] = [];
  for (let i = 0; i < words.length - 1; i++) {
    bigrams.push(`${words[i]} ${words[i + 1]}`);
  }
  for (let i = 0; i < words.length - 2; i++) {
    bigrams.push(`${words[i]} ${words[i + 1]} ${words[i + 2]}`);
  }

  return [...new Set([...tokens, ...bigrams])];
}

// ── Section scorers ──────────────────────────────────────────────────────────

function scoreContactInfo(p: ProfileData): { score: number; suggestions: string[] } {
  let score = 0;
  const suggestions: string[] = [];

  if (p.fullName?.trim()) score += 30; else suggestions.push('Add your full name.');
  if (p.email?.trim()) score += 25; else suggestions.push('Add an email address — most ATS systems require it.');
  if (p.phone?.trim()) score += 15; else suggestions.push('Consider adding a phone number for recruiter callbacks.');
  if (p.location?.trim()) score += 15; else suggestions.push('Adding a location helps with regional job matches.');
  if (p.linkedinUrl?.trim() || p.portfolioUrl?.trim()) score += 15;

  return { score: Math.min(score, 100), suggestions };
}

function scoreExperience(p: ProfileData): { score: number; suggestions: string[] } {
  const suggestions: string[] = [];
  const exps = p.experience ?? [];

  if (exps.length === 0) {
    suggestions.push('Add at least one experience entry — it is the most important ATS section.');
    return { score: 0, suggestions };
  }

  // Base: up to 30 for having entries
  let score = Math.min(exps.length * 15, 30);

  // Bullets: up to 50
  const totalBullets = exps.reduce((n, e) => n + (e.bullets?.length ?? 0), 0);
  if (totalBullets === 0) {
    suggestions.push('Add bullet points to your experience entries — ATS parses them for relevant keywords.');
  }
  score += Math.min(totalBullets * 15, 50);

  // Duration present: up to 10
  const withDuration = exps.filter(e => e.duration?.trim()).length;
  score += Math.min((withDuration / exps.length) * 10, 10);

  // Title quality: up to 10
  const withTitle = exps.filter(e => e.title?.trim()).length;
  score += Math.min((withTitle / exps.length) * 10, 10);

  return { score: Math.min(Math.round(score), 100), suggestions };
}

function scoreEducation(p: ProfileData): { score: number; suggestions: string[] } {
  const suggestions: string[] = [];
  const edu = p.education ?? [];
  const certs = p.certifications ?? [];
  const courses = p.courses ?? [];

  if (edu.length === 0 && certs.length === 0 && courses.length === 0) {
    suggestions.push('Add education, certifications, or courses to strengthen your profile.');
    return { score: 0, suggestions };
  }

  let score = 0;
  // Formal education worth up to 50
  score += Math.min(edu.length * 25, 50);
  // Certifications up to 30
  score += Math.min(certs.length * 15, 30);
  // Courses up to 20
  score += Math.min(courses.length * 10, 20);

  return { score: Math.min(score, 100), suggestions };
}

function scoreSkills(
  p: ProfileData,
  opts?: AtsOptions,
): { score: number; suggestions: string[]; keywordMatches?: string[] } {
  const suggestions: string[] = [];
  const skills = (p.skills ?? []).map(norm);

  if (skills.length === 0) {
    suggestions.push('Add skills — ATS systems heavily weigh the skills section.');
    return { score: 0, suggestions };
  }

  // Base: up to 40 for having skills
  let score = Math.min(skills.length * 12, 40);

  // Keyword match against role skill map
  const roleKeywords = suggestSkillsForTitle(p.targetJobTitle || p.role || '');
  const roleNorm = roleKeywords.map(norm);
  const roleMatches = skills.filter(s => roleNorm.includes(s));
  const roleMatchPct = roleNorm.length > 0 ? roleMatches.length / roleNorm.length : 0;
  score += Math.round(roleMatchPct * 40); // up to 40

  // Job description keyword matching (optional)
  let keywordMatches: string[] | undefined;
  if (opts?.jobDescription) {
    const jdTokens = extractKeywords(opts.jobDescription).map(norm);
    keywordMatches = skills.filter(s => jdTokens.some(t => t.includes(s) || s.includes(t)));

    // Bonus from JD matches: up to 20
    const jdMatchPct = jdTokens.length > 0 ? keywordMatches.length / Math.min(jdTokens.length, 10) : 0;
    score += Math.round(Math.min(jdMatchPct, 1) * 20);

    if (keywordMatches.length === 0) {
      suggestions.push('Your skills don\'t closely match the job description — consider tailoring them.');
    }
  } else {
    // No JD: give partial credit (up to 20) based on skill count
    score += Math.min(skills.length * 6, 20);
  }

  return { score: Math.min(score, 100), suggestions, keywordMatches };
}

// ── Main scorer ──────────────────────────────────────────────────────────────

export function computeAtsScore(profile: ProfileData, opts?: AtsOptions): AtsResult {
  const contact = scoreContactInfo(profile);
  const experience = scoreExperience(profile);
  const education = scoreEducation(profile);
  const skillsResult = scoreSkills(profile, opts);

  const breakdown: AtsBreakdown = {
    contactInfo: contact.score,
    experience: experience.score,
    education: education.score,
    skills: skillsResult.score,
  };

  const weightedScore = Math.round(
    breakdown.contactInfo * WEIGHTS.contactInfo +
    breakdown.experience * WEIGHTS.experience +
    breakdown.education * WEIGHTS.education +
    breakdown.skills * WEIGHTS.skills,
  );

  const suggestions = [
    ...contact.suggestions,
    ...experience.suggestions,
    ...education.suggestions,
    ...skillsResult.suggestions,
  ];

  return {
    score: Math.max(0, Math.min(weightedScore, 100)),
    breakdown,
    suggestions,
    keywordMatches: skillsResult.keywordMatches,
  };
}
