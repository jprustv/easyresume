/**
 * RED SPEC — ATS (Applicant Tracking System) Scoring
 *
 * These tests define the expected behavior of a future `lib/atsScore.ts` module.
 * They will FAIL until the feature is implemented (TDD red-green pattern).
 *
 * Feature requirements from SPEC.md §5.3:
 * - Score 0-100 for a given ProfileData
 * - Penalize missing/empty critical sections
 * - Reward keywords matching a target job description
 * - Return actionable suggestions for improvement
 * - Pure function — no side effects, no API calls
 */

// This import will fail until the module is created — that's the RED in TDD
import { computeAtsScore, type AtsResult } from '../../lib/atsScore';
import { MINIMAL_PROFILE, FULL_PROFILE, EMPTY_PROFILE } from '../helpers/fixtures';

describe('ATS Scoring — computeAtsScore()', () => {
  // ---------- Basic scoring ----------

  it('returns a score between 0 and 100', () => {
    const result: AtsResult = computeAtsScore(MINIMAL_PROFILE);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it('returns a suggestions array', () => {
    const result = computeAtsScore(MINIMAL_PROFILE);
    expect(Array.isArray(result.suggestions)).toBe(true);
  });

  it('returns a breakdown object with section scores', () => {
    const result = computeAtsScore(MINIMAL_PROFILE);
    expect(result.breakdown).toBeDefined();
    expect(typeof result.breakdown.contactInfo).toBe('number');
    expect(typeof result.breakdown.experience).toBe('number');
    expect(typeof result.breakdown.education).toBe('number');
    expect(typeof result.breakdown.skills).toBe('number');
  });

  // ---------- Penalizing missing sections ----------

  it('gives a low score to an empty profile', () => {
    const result = computeAtsScore(EMPTY_PROFILE);
    expect(result.score).toBeLessThan(30);
    expect(result.suggestions.length).toBeGreaterThan(0);
  });

  it('penalizes missing email', () => {
    const noEmail = { ...MINIMAL_PROFILE, email: '' };
    const withEmail = computeAtsScore(MINIMAL_PROFILE);
    const withoutEmail = computeAtsScore(noEmail);
    expect(withoutEmail.score).toBeLessThan(withEmail.score);
  });

  it('penalizes empty experience array', () => {
    const noExp = { ...MINIMAL_PROFILE, experience: [] };
    const result = computeAtsScore(noExp);
    expect(result.suggestions).toEqual(
      expect.arrayContaining([expect.stringMatching(/experience/i)])
    );
  });

  it('penalizes experience entries with no bullets', () => {
    const noBullets = {
      ...MINIMAL_PROFILE,
      experience: [{ title: 'Dev', company: 'Co', duration: '2020-2024', bullets: [] }],
    };
    const result = computeAtsScore(noBullets);
    expect(result.suggestions).toEqual(
      expect.arrayContaining([expect.stringMatching(/bullet/i)])
    );
  });

  it('penalizes missing skills', () => {
    const noSkills = { ...MINIMAL_PROFILE, skills: [] };
    const result = computeAtsScore(noSkills);
    expect(result.score).toBeLessThan(computeAtsScore(MINIMAL_PROFILE).score);
  });

  // ---------- Rewarding keywords ----------

  it('boosts score when skills match the target job title keywords', () => {
    const matchProfile = {
      ...MINIMAL_PROFILE,
      targetJobTitle: 'React Developer',
      skills: ['React', 'JavaScript', 'TypeScript', 'CSS'],
    };
    const mismatchProfile = {
      ...MINIMAL_PROFILE,
      targetJobTitle: 'React Developer',
      skills: ['Java', 'Spring Boot', 'Hibernate'],
    };

    const matchResult = computeAtsScore(matchProfile);
    const mismatchResult = computeAtsScore(mismatchProfile);
    expect(matchResult.score).toBeGreaterThan(mismatchResult.score);
  });

  it('accepts an optional jobDescription for keyword matching', () => {
    const result = computeAtsScore(MINIMAL_PROFILE, {
      jobDescription: 'Looking for a TypeScript expert with React and Node.js experience',
    });
    expect(result.keywordMatches).toBeDefined();
    expect(result.keywordMatches!.length).toBeGreaterThan(0);
  });

  // ---------- Full profile scoring ----------

  it('gives a high score to a fully populated profile', () => {
    const result = computeAtsScore(FULL_PROFILE);
    expect(result.score).toBeGreaterThan(70);
    expect(result.suggestions.length).toBeLessThanOrEqual(3);
  });

  // ---------- Edge cases ----------

  it('handles profile with only required fields gracefully', () => {
    const bareMinimum = {
      ...EMPTY_PROFILE,
      fullName: 'Test User',
      email: 'test@example.com',
    };
    const result = computeAtsScore(bareMinimum);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it('is a pure function — same input yields same output', () => {
    const a = computeAtsScore(MINIMAL_PROFILE);
    const b = computeAtsScore(MINIMAL_PROFILE);
    expect(a.score).toBe(b.score);
    expect(a.suggestions).toEqual(b.suggestions);
  });
});
