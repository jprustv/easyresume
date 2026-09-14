import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { z } from 'zod';
import { GoogleGenAI, Type } from '@google/genai';
import { retryGeminiCall } from '../../../services/geminiService';
import { ProfileData } from '../../../types';
import { getServerUser } from '@/lib/getServerUser';
import { checkRateLimit } from '@/lib/rateLimit';

const parseResumeSchema = z.object({
  prompt: z.string().max(10_000),
  filePart: z.object({
    inlineData: z.object({
      data: z.string().max(10_000_000), // ~7.5MB base64
      mimeType: z.string().max(100),
    }),
  }),
});

const apiKey = process.env.GEMINI_API_KEY;
const aiModel = process.env.GEMINI_MODEL;

if (!apiKey) {
  throw new Error('GEMINI_API_KEY is not set in environment variables');
}

if (!aiModel) {
  throw new Error('GEMINI_MODEL is not set in environment variables');
}

const ai = new GoogleGenAI({ apiKey });

/** Parses allowed per minute. Signed-in callers are trusted more than anonymous ones. */
const RATE_LIMIT_SIGNED_IN = 10;
const RATE_LIMIT_ANONYMOUS = 3;

/** Client IP, used to rate-limit anonymous callers. Vercel sets x-forwarded-for. */
function clientIp(req: NextRequest): string {
  const forwarded = req.headers?.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers?.get('x-real-ip') ?? 'unknown';
}

export async function POST(req: NextRequest) {
  // Parsing is deliberately open to anonymous visitors so the landing page works
  // before sign-up. Signed-in callers are rate-limited per account, everyone else
  // per IP — otherwise a single visitor could exhaust the Gemini quota for all.
  const { user } = await getServerUser();

  const rl = user
    ? checkRateLimit(`parse-resume:user:${user.id}`, { maxRequests: RATE_LIMIT_SIGNED_IN, windowMs: 60_000 })
    : checkRateLimit(`parse-resume:ip:${clientIp(req)}`, { maxRequests: RATE_LIMIT_ANONYMOUS, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(Math.ceil((rl.retryAfterMs ?? 60_000) / 1000)) } },
    );
  }

  try {
    const raw = await req.json();
    const parsed = parseResumeSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input', details: parsed.error.flatten().fieldErrors }, { status: 400 });
    }
    const { prompt, filePart } = parsed.data;

      const systemInstruction = `You are a resume parsing assistant. First detect the PRIMARY language used in the attached resume text and return all textual fields in that SAME language. DO NOT translate the resume into any other language. If the resume contains a clear age or a date of birth, extract the age in years as an integer. If there is no explicit age or date of birth, return null for the age field. Parse the resume content accurately and return the requested fields in a JSON object as per the specified schema. Ensure the output is valid JSON.`;

    const response = await retryGeminiCall((modelOverride) => ai.models.generateContent({
      model: modelOverride || aiModel!,
      contents: [
        { text: systemInstruction },
        { text: prompt },
        filePart,
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            // New: indicate language the model detected / used for output
            detectedLanguage: { type: Type.STRING, description: "ISO 2-letter language code detected from the resume (e.g., 'en', 'pt')" },
            // age: { type: Type.INTEGER, description: 'Candidate age in years if explicit stated in the resueme, otherwise null' },
            age: {
              type: [Type.INTEGER, Type.NULL],
              description: 'Candidate age in years if explicitly stated in the resume, otherwise null',
            },
            avatarUrl: { type: Type.STRING, description: 'Leave empty string' },
            fullName: { type: Type.STRING, description: 'First and Last Name' },
            email: { type: Type.STRING, description: 'Email address' },
            phone: { type: Type.STRING, description: 'Phone number' },
            location: { type: Type.STRING, description: 'City, Country' },
            linkedinUrl: { type: Type.STRING, description: 'LinkedIn Profile URL' },
            portfolioUrl: { type: Type.STRING, description: 'Portfolio/Website URL' },
            role: { type: Type.STRING, description: 'Current Job Title' },
            headline: { type: Type.STRING, description: 'Professional Headline' },
            // Prefer returning `aboutBullets` where the parsed About
            // section becomes an array of short facts or sentences.
            // We still accept `about` from the model and convert it below
            // for backwards compatibility.
            aboutBullets: { type: Type.ARRAY, items: { type: Type.STRING } } ,
            skills: { type: Type.ARRAY, items: { type: Type.STRING } },
            certifications: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  issuer: { type: Type.STRING },
                  year: { type: Type.STRING },
                  badgeUrl: { type: Type.STRING, description: 'Leave empty' },
                },
              },
            },
            courses: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  institution: { type: Type.STRING },
                  year: { type: Type.STRING },
                },
              },
            },
            languages: { type: Type.ARRAY, items: { type: Type.STRING } },
            experience: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  company: { type: Type.STRING },
                  duration: { type: Type.STRING },
                  // Prefer returning `bullets` where the parsed description
                  // becomes the first bullet. We still accept `description`
                  // from the model and convert it below for backwards compat.
                  bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
              },
            },
            education: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  school: { type: Type.STRING },
                  degree: { type: Type.STRING },
                  year: { type: Type.STRING },
                },
              },
            },
          },
        },
      },
    }), { model: aiModel, context: { prompt: prompt ? String(prompt).slice(0, 2000) : undefined } });

    const parsedData = JSON.parse(response.text || '{}') as ProfileData;

    // Migration: if the model returned an experience `description`, convert it
    // into the canonical `bullets` array and remove `description` to avoid
    // duplicate content in the client UI. Also convert a top-level `about`
    // string into `aboutBullets` where applicable.
    try {
      if (Array.isArray((parsedData as any).experience)) {
        (parsedData as any).experience = (parsedData as any).experience.map((exp: any) => {
          const next: any = { ...exp };
          if (Array.isArray(next.bullets)) {
            // keep as-is
          } else if (typeof next.description === 'string' && next.description.trim()) {
            next.bullets = [ next.description.trim() ];
          } else {
            next.bullets = [];
          }
          delete next.description;
          return next;
        });
      }

      // Convert top-level `about` string into `aboutBullets` for the client
      if (typeof (parsedData as any).about === 'string' && (parsedData as any).about.trim()) {
        (parsedData as any).aboutBullets = [ (parsedData as any).about.trim() ];
      }
      // Ensure `aboutBullets` exists as an array
      if (!Array.isArray((parsedData as any).aboutBullets)) {
        (parsedData as any).aboutBullets = [];
      }

      // Remove legacy `about` property if present
      if (typeof (parsedData as any).about !== 'undefined') delete (parsedData as any).about;

      // Ensure `targetJobTitle` is filled from `role` when missing
      try {
        if (typeof (parsedData as any).role === 'string' && !(typeof (parsedData as any).targetJobTitle === 'string' && (parsedData as any).targetJobTitle.trim())) {
          (parsedData as any).targetJobTitle = (parsedData as any).role;
        }
      } catch (ee) {
        // ignore
      }
    } catch (e) {
      // be defensive: if anything goes wrong, fall back to the raw parsedData
    }

    return NextResponse.json(parsedData);
  } catch (error) {
    console.error('Parse resume API error:', error);
    try { Sentry.captureException(error); await Sentry.flush(2000); } catch {}
    return NextResponse.json(
      { error: 'Failed to parse resume' },
      { status: 500 },
    );
  }
}
