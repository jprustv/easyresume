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
    const text = await generateProfileFieldText(profile, field, { experienceIndex, userLanguage: language });
    return NextResponse.json({ text });
  } catch (err: any) {
    console.error('generate-field route error:', err);
    try { Sentry.captureException(err); await Sentry.flush(2000); } catch {};
    return NextResponse.json({ error: String(err?.message || err) }, { status: 500 });
  }
}
