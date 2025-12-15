import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { generateProfileFieldText } from '../../../services/geminiService';
import { ProfileData } from '../../../types';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { field, profile, experienceIndex, language } = body as { field: string; profile: ProfileData; experienceIndex?: number; language?: 'en' | 'pt'};
    if (!field) return NextResponse.json({ error: 'Missing field' }, { status: 400 });
    if (!profile) return NextResponse.json({ error: 'Missing profile' }, { status: 400 });
    if (field === 'experience_bullets') {
      // Log incoming requests for observability during development
      console.log('generate-field: experience_bullets request', { creative: body?.creative, experienceIndex, title: (profile?.targetJobTitle || profile?.role) });
      const { generateExperienceBullets } = await import('../../../services/geminiService');
      // Primary generation (non-creative by default). If it returns empty and
      // the client did not explicitly request creative output, attempt a
      // single creative fallback server-side to improve UX and reduce round trips.
      let bullets = await generateExperienceBullets(profile, { experienceIndex, userLanguage: language, creative: body?.creative });
      console.log('generate-field: experience_bullets primary response count', (bullets || []).length);
      if ((!bullets || bullets.length === 0) && !body?.creative) {
        try {
          console.log('generate-field: primary returned no bullets; attempting server-side creative fallback');
          const fb = await generateExperienceBullets(profile, { experienceIndex, userLanguage: language, creative: true });
          console.log('generate-field: creative fallback response count', (fb || []).length);
          if (fb && fb.length > 0) bullets = fb;
        } catch (e) {
          console.error('generate-field: creative fallback error', e);
        }
      }
      console.log('generate-field: experience_bullets response count', (bullets || []).length);
      return NextResponse.json({ bullets });
    }
    const text = await generateProfileFieldText(profile, field, { experienceIndex, userLanguage: language });
    return NextResponse.json({ text });
  } catch (err: any) {
    console.error('generate-field route error:', err);
    try { Sentry.captureException(err); await Sentry.flush(2000); } catch {};
    return NextResponse.json({ error: String(err?.message || err) }, { status: 500 });
  }
}
