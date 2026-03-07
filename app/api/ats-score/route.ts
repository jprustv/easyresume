/**
 * POST /api/ats-score — AI-powered ATS scoring for a resume.
 *
 * Accepts { profile, language?, html? }:
 * - With html + profile: scores the generated HTML resume (used after refinement)
 * - With profile only: scores from profile data (used in parallel with generation)
 * Falls back to the deterministic scorer if the AI call fails.
 */
import { NextResponse } from 'next/server';
import { scoreResumeWithAI, scoreProfileWithAI } from '../../../services/geminiService';
import { computeAtsScore } from '../../../lib/atsScore';
import type { ProfileData } from '../../../types';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const html = body.html as string | undefined;
    const profile = body.profile as ProfileData | undefined;
    const language = (body.language as string) || 'en';
    const jobDescription = body.jobDescription as string | undefined;

    if (!profile) {
      return NextResponse.json(
        { error: 'profile is required' },
        { status: 400 },
      );
    }

    try {
      // Use HTML-based scorer when HTML is available, otherwise profile-only
      const aiResult = html
        ? await scoreResumeWithAI(html, profile, language, jobDescription)
        : await scoreProfileWithAI(profile, language);
      return NextResponse.json({ source: 'ai', ...aiResult });
    } catch (aiErr) {
      console.warn('AI ATS scoring failed, falling back to rule-based:', aiErr);
      // Deterministic fallback
      const fallback = computeAtsScore(profile);
      return NextResponse.json({
        source: 'rule-based',
        ...fallback,
        summary: language === 'pt'
          ? 'A análise por IA não está disponível — mostrando estimativa baseada em regras.'
          : 'AI scoring unavailable — showing rule-based estimate.',
        breakdown: {
          ...fallback.breakdown,
          formatting: 75,
        },
        quickActions: [],
      });
    }
  } catch (err: any) {
    console.error('POST /api/ats-score error:', err);
    return NextResponse.json({ error: err.message ?? 'Scoring failed' }, { status: 500 });
  }
}
