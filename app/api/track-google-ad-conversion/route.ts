import { NextResponse } from 'next/server';

// Server-side endpoint to trigger Google Ads conversion via image GET endpoint.
// IMPORTANT: This uses server-side pixel endpoint for Google Ads conversions.
// You need to set the following env vars in production:
// - GOOGLE_ADS_CONVERSION_ID (e.g., the AW- ID number)
// - GOOGLE_ADS_CONVERSION_LABEL (e.g., 'label_here')

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const value = body?.value ?? null;
    const currency = body?.currency ?? 'BRL';
    const conversionId = process.env.GOOGLE_ADS_CONVERSION_ID || process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
    const conversionLabel = process.env.GOOGLE_ADS_CONVERSION_LABEL || 'CONVERSION_LABEL_PLACEHOLDER';
    const gclid = body?.gclid ?? null;

    if (!conversionId || !conversionLabel) {
      // Return success but do not attempt a conversion if config missing.
      return NextResponse.json({ ok: false, message: 'Google Ads conversion id/label not configured' }, { status: 200 });
    }

    const url = new URL(`https://www.googleadservices.com/pagead/conversion/${conversionId}/`);
    url.searchParams.set('label', conversionLabel);
    url.searchParams.set('guid', 'ON');
    url.searchParams.set('script', '0');
    if (value) url.searchParams.set('value', String(value));
    if (currency) url.searchParams.set('currency', currency);
    if (gclid) url.searchParams.set('gclid', String(gclid));

    // Fire and forget - we don't care about the response body, but we await to ensure the call is attempted.
    await fetch(url.toString(), { method: 'GET' });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('track-google-ad-conversion error', err);
    return NextResponse.json({ ok: false, message: 'server error' }, { status: 500 });
  }
}
