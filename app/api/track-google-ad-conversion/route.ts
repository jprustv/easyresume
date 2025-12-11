import { NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';

// Server-side endpoint to trigger Google Ads conversion via image GET endpoint.
// IMPORTANT: This uses server-side pixel endpoint for Google Ads conversions.
// You need to set the following env vars in production:
// - GOOGLE_ADS_CONVERSION_ID (e.g., the AW- ID number)
// - GOOGLE_ADS_CONVERSION_LABEL (e.g., 'label_here')

export async function POST(req: Request) {
  let body: any = null;
  try {
    body = await req.json();
    const value = body?.value ?? null;
    const currency = body?.currency ?? 'BRL';
    const conversionId = process.env.GOOGLE_ADS_CONVERSION_ID || process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;
    const conversionLabel = process.env.GOOGLE_ADS_CONVERSION_LABEL || 'CONVERSION_LABEL_PLACEHOLDER';
    const gclid = body?.gclid ?? null;

    if (!conversionId || !conversionLabel) {
      // Log a warning to Sentry so we can triage missing conversion configuration in production.
      try {
        Sentry.withScope((scope) => {
          scope.setTag('service', 'track-google-ad-conversion');
          scope.setLevel('warning');
          scope.setExtra('conversionId', conversionId ?? null);
          scope.setExtra('conversionLabel', conversionLabel ?? null);
          scope.setExtra('currency', currency);
          scope.setExtra('value', value ?? null);
          Sentry.captureMessage('Google Ads conversion id/label not configured - conversion skipped', 'warning');
        });
      } catch (sentryErr) {
        // ignore sentry failures - we still want to return success to not break the user flow
        console.error('Sentry log failed', sentryErr);
      }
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
    const resp = await fetch(url.toString(), { method: 'GET' });
    if (!resp.ok) {
      try {
        Sentry.withScope((scope) => {
          scope.setTag('service', 'track-google-ad-conversion');
          scope.setLevel('warning');
          scope.setExtra('conversionUrl', url.toString());
          scope.setExtra('conversionId', conversionId);
          scope.setExtra('conversionLabel', conversionLabel);
          scope.setExtra('httpStatus', resp.status);
          Sentry.captureMessage('Google Ads conversion pixel returned non-OK', 'warning');
        });
      } catch (sentryErr) {
        console.error('Sentry logging failed', sentryErr);
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('track-google-ad-conversion error', err);
    try {
      const sanitizedBody = {
        value: body?.value ?? null,
        currency: body?.currency ?? null,
        // do not log gclid, userId or resumeId directly in Sentry - redact them
        gclid: body?.gclid ? 'REDACTED' : null,
        resumeId: body?.resumeId ? 'REDACTED' : null,
        userId: body?.userId ? 'REDACTED' : null,
      };
      Sentry.withScope((scope) => {
        scope.setTag('service', 'track-google-ad-conversion');
        scope.setExtra('reqBody', sanitizedBody);
        scope.setExtra('conversionId', process.env.GOOGLE_ADS_CONVERSION_ID ?? process.env.NEXT_PUBLIC_GOOGLE_ADS_ID);
        scope.setExtra('conversionLabel', process.env.GOOGLE_ADS_CONVERSION_LABEL ?? 'CONVERSION_LABEL_PLACEHOLDER');
        scope.setLevel('error');
        Sentry.captureException(err as Error);
      });
    } catch (sentryErr) {
      console.error('Sentry logging failed:', sentryErr);
    }
    return NextResponse.json({ ok: false, message: 'server error' }, { status: 500 });
  }
}
