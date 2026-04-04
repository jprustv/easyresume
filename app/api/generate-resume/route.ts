import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { generateResumeHtml, generateProfileFieldText, generateResumeContent } from '../../../services/geminiService';
import { getTemplate } from '../../../templates';
import { TEMPLATES } from '../../../templates';
import { renderTemplateToHtml } from '../../../templates/render';
import { ProfileData } from '../../../types';
import { getServerUser } from '../../../lib/getServerUser';
import { supabaseAdmin } from '../../../lib/supabase';
import * as Sentry from "@sentry/nextjs";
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

const generateResumeSchema = z.object({
  data: z.object({ fullName: z.string().min(1).max(200) }).passthrough(),
  userInstructions: z.string().max(2000).optional(),
  seed: z.number().optional(),
  templateId: z.string().max(50).optional(),
  jobDescription: z.string().max(5000).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = generateResumeSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors }, { status: 400 });
    }
    const { userInstructions, seed, templateId, jobDescription } = parsed.data;
    const data = parsed.data.data as unknown as ProfileData;

    // Rate limit by user if authenticated, else by IP
    const { user } = await getServerUser();
    const rlKey = user ? `gen-resume:${user.id}` : `gen-resume:anon`;
    const rl = checkRateLimit(rlKey, { maxRequests: 10, windowMs: 60_000 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many requests' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil((rl.retryAfterMs ?? 60_000) / 1000)) } },
      );
    }

    if (data.fullName?.trim() === '') {
      return NextResponse.json({ error: 'Full name is required in profile data' }, { status: 400 });
    }

    // Validate templateId if provided
    if (templateId && !getTemplate(templateId)) {
      return NextResponse.json(
        { error: `Unknown template: "${templateId}"` },
        { status: 400 }
      );
    }

    // Template tier gating — pro templates require an active subscription
    if (templateId) {
      const tmpl = TEMPLATES.find((t) => t.id === templateId);
      if (tmpl?.tier === 'pro') {
        const { user } = await getServerUser();
        const tier = user ? await getUserTier(user.id) : 'free';
        if (tier !== 'pro') {
          return NextResponse.json(
            { error: 'Pro subscription required for this template' },
            { status: 403 },
          );
        }
      }
    }

    // Job tailoring requires Pro subscription
    if (jobDescription?.trim()) {
      const { user } = await getServerUser();
      const tier = user ? await getUserTier(user.id) : 'free';
      if (tier !== 'pro') {
        return NextResponse.json(
          { error: 'Pro subscription required for job tailoring' },
          { status: 403 },
        );
      }
    }

    // If headline is not provided (we no longer ask for it in the editor), generate one
    let finalData: any = { ...data };
    try {
      const hasHeadline = (data as any).headline && String((data as any).headline).trim().length > 0;
      if (!hasHeadline) {
        const hl = await generateProfileFieldText(data, 'headline', { experienceIndex: undefined, userLanguage: undefined });
        if (hl) finalData = { ...finalData, headline: String(hl).trim() };
      }
    } catch (e) {
      // harmless if headline generation fails; resume generation will proceed without it
      console.warn('Headline generation failed:', e);
    }

    // Truncate job description to avoid exceeding token limits
    const trimmedJobDescription = jobDescription?.trim() ? jobDescription.trim().slice(0, 3000) : undefined;

    // New template-aware pipeline: Gemini → JSON → React template → HTML
    if (templateId) {
      const resumeContent = await generateResumeContent(finalData as any, userInstructions, seed ?? 42, trimmedJobDescription);
      resumeContent.templateId = templateId;
      const html = renderTemplateToHtml(templateId, resumeContent);
      return NextResponse.json({ html, resumeContent });
    }

    // Legacy pipeline: Gemini → raw HTML (backward compatibility)
    const html = await generateResumeHtml(finalData as any, userInstructions, seed ?? 42, trimmedJobDescription);

    return NextResponse.json({ html });
  } catch (error) {
    console.error('Generate resume API error:', error);
    Sentry.captureException(error);
    await Sentry.flush(2000);
    return NextResponse.json(
      { error: 'Failed to generate resume' },
      { status: 500 }
    );
  }
}
