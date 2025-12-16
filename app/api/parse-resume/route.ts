import { NextRequest, NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { GoogleGenAI, Type } from '@google/genai';
import { retryGeminiCall } from '../../../services/geminiService';
import { ProfileData } from '../../../types';

const apiKey = process.env.GEMINI_API_KEY;
const aiModel = process.env.GEMINI_MODEL;

if (!apiKey) {
  throw new Error('GEMINI_API_KEY is not set in environment variables');
}

if (!aiModel) {
  throw new Error('GEMINI_MODEL is not set in environment variables');
}

const ai = new GoogleGenAI({ apiKey });

export async function POST(req: NextRequest) {
  try {
    const { prompt, filePart } = await req.json() as {
      prompt: string;
      filePart: { inlineData: { data: string; mimeType: string } };
    };

      const systemInstruction = `You are a resume parsing assistant. First detect the PRIMARY language used in the attached resume text and return all textual fields in that SAME language. DO NOT translate the resume into any other language.

STRICT AGE RULES (READ CAREFULLY):
- Never guess or infer a candidate's age from indirect signals (employment dates, graduation years, years of experience, or other contextual hints).
- Set the top-level numeric field "age" ONLY WHEN there is an explicit age string or an exact date of birth present verbatim in the resume text. Explicit examples that allow setting age:
  - "Age: 32"
  - "32 years old"
  - "Born: 1993-05-01" (ISO date)
- If a date-of-birth is present, compute the candidate's age in years using the DOB and today's date, and set "age" to that integer.
- When you set "age", you MUST also include the exact verbatim text excerpt from the resume that justifies this value in a field named "ageEvidence" (do NOT paraphrase or invent text). Example: "ageEvidence": "Age: 32".
- If there is NO exact age string or exact DOB in the resume text, you MUST set "age": null and "ageEvidence": "" (empty string). Do NOT invent or hallucinate an age or an evidence snippet under any circumstances.

EXTRA GUIDANCE:
- Do not invent names, numbers, or quotes that do not appear in the resume.
- If you are unsure, default to null/empty as specified above.

Return only valid JSON matching the response schema and do not add extra commentary.`;

    const response = await retryGeminiCall(() => ai.models.generateContent({
      model: aiModel,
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
