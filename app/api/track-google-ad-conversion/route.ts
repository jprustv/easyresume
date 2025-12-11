import { NextResponse } from 'next/server';
// This endpoint is intentionally deprecated; the project now uses client-side gtag conversions.
// We keep a lightweight deprecation implementation that returns 410 GONE to avoid runtime issues.
export async function POST() {
  return NextResponse.json({ ok: false, message: 'Server-side conversions removed. Use client-side gtag events.' }, { status: 410 });
}
