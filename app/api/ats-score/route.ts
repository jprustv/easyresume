/**
 * POST /api/ats-score — AI-powered ATS scoring for a generated resume.
 *
 * Accepts { html, profile, language? } and returns a structured ATS analysis using Gemini.
 * Falls back to the deterministic scorer if the AI call fails.
 */
import { NextResponse } from 'next/server';
import { scoreResumeWithAI } from '../../../services/geminiService';
import { computeAtsScore } from '../../../lib/atsScore';
import type { ProfileData } from '../../../types';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const html = body.html as string | undefined;
    const profile = body.profile as ProfileData | undefined;
    const language = (body.language as string) || 'en';

    if (!html || !profile) {
      return NextResponse.json(
        { error: 'Both html and profile are required' },
        { status: 400 },
      );
    }

    try {
      const aiResult = await scoreResumeWithAI(html, profile, language);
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
          formatting: 75, // assume decent formatting since we generated it
        },
      });
    }
  } catch (err: any) {
    console.error('POST /api/ats-score error:', err);
    return NextResponse.json({ error: err.message ?? 'Scoring failed' }, { status: 500 });
  }
}
