import { NextRequest, NextResponse } from 'next/server';
import { generateResumeHtml } from '../../../services/geminiService';
import { ProfileData } from '../../../types';

export async function POST(req: NextRequest) {
  try {
    const { data, userInstructions, seed } = await req.json() as {
      data: ProfileData;
      userInstructions?: string;
      seed?: number;
    };

    const html = await generateResumeHtml(data, userInstructions, seed ?? 42);

    return NextResponse.json({ html });
  } catch (error) {
    console.error('Generate resume API error:', error);
    return NextResponse.json(
      { error: 'Failed to generate resume' },
      { status: 500 }
    );
  }
}
