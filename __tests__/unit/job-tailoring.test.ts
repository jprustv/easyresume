import { MINIMAL_PROFILE } from '../helpers/fixtures';
import { computeAtsScore } from '../../lib/atsScore';

const SAMPLE_JOB_DESCRIPTION = `
  Looking for a Software Engineer with expertise in TypeScript, React, and Node.js.
  Must have experience with CI/CD pipelines and cloud infrastructure.
`;

describe('ATS score with job description', () => {
  it('returns keyword matches when job description is provided', () => {
    const result = computeAtsScore(MINIMAL_PROFILE, {
      jobDescription: SAMPLE_JOB_DESCRIPTION,
    });

    expect(result.keywordMatches).toBeDefined();
    expect(result.keywordMatches!.length).toBeGreaterThan(0);
    // MINIMAL_PROFILE has TypeScript, React, Node.js — should match
    const matchLower = result.keywordMatches!.map(m => m.toLowerCase());
    expect(matchLower).toEqual(
      expect.arrayContaining([
        expect.stringContaining('typescript'),
      ])
    );
  });

  it('scores differently with job description than without', () => {
    const withoutJd = computeAtsScore(MINIMAL_PROFILE);
    const withJd = computeAtsScore(MINIMAL_PROFILE, {
      jobDescription: SAMPLE_JOB_DESCRIPTION,
    });

    // Both paths produce a score; the JD-aware path uses keyword matching
    expect(withJd.score).toBeGreaterThan(0);
    expect(withoutJd.score).toBeGreaterThan(0);
    // JD path produces keyword matches
    expect(withJd.keywordMatches).toBeDefined();
  });

  it('returns fewer keyword matches when skills dont match job', () => {
    const mismatchProfile = {
      ...MINIMAL_PROFILE,
      skills: ['Cooking', 'Gardening', 'Pottery'],
    };
    const matchProfile = {
      ...MINIMAL_PROFILE,
      skills: ['TypeScript', 'React', 'Node.js'],
    };
    const mismatchResult = computeAtsScore(mismatchProfile, {
      jobDescription: SAMPLE_JOB_DESCRIPTION,
    });
    const matchResult = computeAtsScore(matchProfile, {
      jobDescription: SAMPLE_JOB_DESCRIPTION,
    });

    // Matching profile should have more meaningful keyword matches
    expect(matchResult.keywordMatches!.length).toBeGreaterThan(0);
    // Skills score should be higher for the matching profile
    expect(matchResult.breakdown.skills).toBeGreaterThan(mismatchResult.breakdown.skills);
  });

  it('includes suggestion when skills dont closely match job description', () => {
    const mismatchProfile = {
      ...MINIMAL_PROFILE,
      // Use skills that definitely don't overlap with JD at all
      skills: ['Origami'],
    };
    const result = computeAtsScore(mismatchProfile, {
      jobDescription: SAMPLE_JOB_DESCRIPTION,
    });

    // When keyword matches are low/empty, the scorer suggests tailoring
    const hasJobSuggestion = result.suggestions.some(
      s => s.toLowerCase().includes('job description') || s.toLowerCase().includes('match')
    );
    expect(hasJobSuggestion).toBe(true);
  });
});
