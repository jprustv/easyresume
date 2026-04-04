import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { generateCoverLetterContent } from '../../../services/geminiService';
import { getTemplate } from '../../../templates';
import { renderCoverLetterToHtml } from '../../../templates/coverLetterRender';
import type { ProfileData } from '../../../types';
import { getServerUser } from '../../../lib/getServerUser';
import { supabaseAdmin } from '../../../lib/supabase';
import * as Sentry from '@sentry/nextjs';
import { checkRateLimit } from '@/lib/rateLimit';

/** Returns 'pro' if the user has an active subscription, else 'free'. */
async function getUserTier(userId: string): Promise<'free' | 'pro'> {
  const { data: sub } = await supabaseAdmin
    .from('subscriptions')
    .select('status, current_period_end')
    .eq('user_id', userId)
    .single();
  if (sub?.status === 'active' && new Date(sub.current_period_end) > new Date()) {
    return 'pro';
  }
  return 'free';
}

const coverLetterSchema = z.object({
  profileData: z.object({ fullName: z.string().min(1).max(200) }).passthrough(),
  jobDescription: z.string().max(5000).optional(),
  companyName: z.string().max(200).optional(),
  hiringManagerName: z.string().max(200).optional(),
  templateId: z.string().max(50),
  resumeId: z.string().max(100),
});

export async function POST(req: NextRequest) {
  try {
    const { user } = await getServerUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rl = checkRateLimit(`gen-cover:${user.id}`, { maxRequests: 10, windowMs: 60_000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many requests' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil((rl.retryAfterMs ?? 60_000) / 1000)) } },
      );
    }

    const tier = await getUserTier(user.id);
    if (tier !== 'pro') {
      return NextResponse.json(
        { error: 'Pro subscription required for cover letter generation' },
        { status: 403 },
      );
    }

    const raw = await req.json();
    const parsed = coverLetterSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors }, { status: 400 });
    }
    const {
      jobDescription,
      companyName,
      hiringManagerName,
      templateId,
      resumeId,
    } = parsed.data;
    const profileData = parsed.data.profileData as unknown as ProfileData;

    if (!profileData?.fullName?.trim()) {
      return NextResponse.json({ error: 'profileData.fullName is required' }, { status: 400 });
    }

    if (!resumeId?.trim()) {
      return NextResponse.json({ error: 'resumeId is required' }, { status: 400 });
    }

    // Validate templateId exists in registry
    if (templateId && !getTemplate(templateId)) {
      return NextResponse.json({ error: `Unknown template: "${templateId}"` }, { status: 400 });
    }

    const coverLetterContent = await generateCoverLetterContent(profileData, {
      jobDescription: jobDescription?.trim()?.slice(0, 3000),
      companyName: companyName?.trim(),
      hiringManagerName: hiringManagerName?.trim(),
      detectedLanguage: profileData.detectedLanguage,
    });

    coverLetterContent.templateId = templateId || 'modern';

    const html = renderCoverLetterToHtml(coverLetterContent.templateId, coverLetterContent);

    return NextResponse.json({ html, coverLetterContent });
  } catch (error) {
    console.error('Generate cover letter API error:', error);
    Sentry.captureException(error);
    await Sentry.flush(2000);
    return NextResponse.json(
      { error: 'Failed to generate cover letter' },
      { status: 500 },
    );
  }
}
