/**
 * POST /api/ats-score — AI-powered ATS scoring for a resume.
 *
 * Accepts { profile, language?, html? }:
 * - With html + profile: scores the generated HTML resume (used after refinement)
 * - With profile only: scores from profile data (used in parallel with generation)
 * Falls back to the deterministic scorer if the AI call fails.
 */
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { scoreResumeWithAI, scoreProfileWithAI } from '../../../services/geminiService';
import { computeAtsScore } from '../../../lib/atsScore';
import type { ProfileData } from '../../../types';
import { getServerUser } from '@/lib/getServerUser';
import { checkRateLimit } from '@/lib/rateLimit';

const atsScoreSchema = z.object({
  html: z.string().max(500_000).optional(),
  profile: z.object({
    fullName: z.string().max(200),
  }).passthrough(),
  language: z.string().max(5).optional(),
  jobDescription: z.string().max(5000).optional(),
});

export async function POST(request: Request) {
  const { user } = await getServerUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rl = checkRateLimit(`ats-score:${user.id}`, { maxRequests: 20, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(Math.ceil((rl.retryAfterMs ?? 60_000) / 1000)) } },
    );
  }

  try {
    const raw = await request.json();
    const parsed = atsScoreSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors }, { status: 400 });
    }
    const { html, jobDescription } = parsed.data;
    const profile = parsed.data.profile as unknown as ProfileData;
    const language = parsed.data.language || 'en';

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
