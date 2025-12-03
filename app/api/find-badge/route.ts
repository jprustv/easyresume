import { NextRequest, NextResponse } from 'next/server';
import { findCertificationBadge } from '../../../services/geminiService';

export async function POST(req: NextRequest) {
  try {
    const { name, issuer } = await req.json() as {
      name: string;
      issuer: string;
    };

    const url = await findCertificationBadge(name, issuer);

    return NextResponse.json({ url });
  } catch (error) {
    console.error('Find badge API error:', error);
    return NextResponse.json(
      { error: 'Failed to find badge image' },
      { status: 500 }
    );
  }
}
