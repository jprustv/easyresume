import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { z } from 'zod';
import { generateProfileFieldText } from '../../../services/geminiService';
import { ProfileData } from '../../../types';
import { getServerUser } from '@/lib/getServerUser';
import { checkRateLimit } from '@/lib/rateLimit';

const ALLOWED_FIELDS = [
  'headline', 'summary', 'experience_bullets', 'skill_suggestions',
  'about', 'aboutBullets', 'extraInformation',
] as const;

const generateFieldSchema = z.object({
  field: z.enum(ALLOWED_FIELDS),
  profile: z.object({ fullName: z.string().max(200) }).passthrough().optional(),
  experienceIndex: z.number().int().min(0).max(100).optional(),
  language: z.enum(['en', 'pt']).optional(),
  creative: z.boolean().optional(),
  title: z.string().max(200).optional(),
});

export async function POST(req: NextRequest) {
  const { user } = await getServerUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rl = checkRateLimit(`gen-field:${user.id}`, { maxRequests: 30, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(Math.ceil((rl.retryAfterMs ?? 60_000) / 1000)) } },
    );
  }

  try {
    const raw = await req.json();
    const parsed = generateFieldSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors }, { status: 400 });
    }
    const { field, experienceIndex, language } = parsed.data;
    const profile = parsed.data.profile as unknown as ProfileData | undefined;
    if (!field) return NextResponse.json({ error: 'Missing field' }, { status: 400 });
    if (!profile && field !== 'skill_suggestions') return NextResponse.json({ error: 'Missing profile' }, { status: 400 });
    if (field === 'experience_bullets') {
      // Log incoming requests for observability during development
      console.debug('generate-field: experience_bullets request', { creative: parsed.data.creative, experienceIndex, title: (profile?.targetJobTitle || profile?.role) });
      const { generateExperienceBullets } = await import('../../../services/geminiService');
      // Attempt generation with a non-creative primary pass first (more deterministic)
      // and fall back to a creative pass if the primary yields no bullets or if the
      // client explicitly requested creativity.
      try {
        let bullets = await generateExperienceBullets(profile!, { experienceIndex, userLanguage: language, creative: true });
        console.debug('generate-field: experience_bullets primary response count', (bullets || []).length);

        // If primary produced nothing and the client either requested creative output
        // or primary was empty, attempt a single creative fallback.
        if ((!bullets || bullets.length === 0) && (parsed.data.creative || true)) {
          try {
            console.debug('generate-field: primary returned no bullets; attempting server-side creative fallback');
            const fb = await generateExperienceBullets(profile!, { experienceIndex, userLanguage: language, creative: true });
            console.debug('generate-field: creative fallback response count', (fb || []).length);
            if (fb && fb.length > 0) bullets = fb;
          } catch (e) {
            console.error('generate-field: creative fallback error', e);
          }
        }

        console.debug('generate-field: experience_bullets response count', (bullets || []).length);
        return NextResponse.json({ bullets });
      } catch (err) {
        // If generation fails (e.g., model overload/timeouts), return an empty
        // bullets array instead of propagating a 500 to the client. This keeps
        // the UI from showing a closed/errored request while allowing retries.
        console.error('generate-field: experience_bullets generation error:', err);
        try { Sentry.captureException(err); await Sentry.flush(2000); } catch {}
        return NextResponse.json({ bullets: [] });
      }
    }

    if (field === 'skill_suggestions') {
       // Support curated suggestions first, then fall back to the 
       // server-side Gemini generation.
      try {
        const title = (parsed.data.title || (profile?.targetJobTitle || profile?.role || '')).toString();
        console.debug('generate-field: skill_suggestions request for title', title, 'language', language);
        const { suggestSkillsForTitle } = await import('../../../lib/roleSkillMap');
        const curated = suggestSkillsForTitle(title, language || 'en');
        if (curated && curated.length > 0) {
          console.debug('generate-field: returning curated skill suggestions count', curated.length);
          return NextResponse.json({ skills: curated });
        }
        // No curated match — call server-side Gemini
        const { generateSkillsForTitle } = await import('../../../services/geminiService');
        try {
          const skills = await generateSkillsForTitle(title, { userLanguage: language || 'en' });
          console.debug('generate-field: gemini skills response count', (skills || []).length);
          return NextResponse.json({ skills: skills || [] });
        } catch (e) {
          console.error('generate-field: gemini skills generation error', e);
          try { Sentry.captureException(e); await Sentry.flush(2000); } catch {}
          return NextResponse.json({ skills: [] });
        }
      } catch (err) {
        console.error('generate-field: skill_suggestions error', err);
        try { Sentry.captureException(err); await Sentry.flush(2000); } catch {}
        return NextResponse.json({ skills: [] });
      }
    }
    const text = await generateProfileFieldText(profile!, field, { experienceIndex, userLanguage: language });
    return NextResponse.json({ text });
  } catch (err: any) {
    console.error('generate-field route error:', err);
    try { Sentry.captureException(err); await Sentry.flush(2000); } catch {};
    return NextResponse.json({ error: String(err?.message || err) }, { status: 500 });
  }
}
