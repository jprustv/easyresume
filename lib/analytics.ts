/*
 * Analytics helper
 * Centralize client-side tracking via gtag or dataLayer. Falls back to no-op in server or test env.
 */

export type AnalyticsParams = Record<string, any> | undefined;

export function trackEvent(eventName: string, params?: AnalyticsParams) {
  try {
    if (typeof window === 'undefined') return;
    // Prefer gtag (gtag may be shimmed by dataLayer snippet)
    if ((window as any).gtag) {
      (window as any).gtag('event', eventName, params || {});
      return;
    }
    // Fallback to dataLayer push
    if ((window as any).dataLayer && typeof (window as any).dataLayer.push === 'function') {
      (window as any).dataLayer.push({ event: eventName, ...(params || {}) });
      return;
    }
    // Otherwise, no-op (optionally log during development)
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.debug('[analytics] trackEvent (no gtag/dataLayer):', eventName, params || {});
    }
  } catch (err) {
    // If tracking system throws, don't break the app
    // eslint-disable-next-line no-console
    console.warn('[analytics] trackEvent error', err);
  }
}

export interface ConversionPayload {
  send_to: string;
  value?: number;
  currency?: string;
  transaction_id?: string;
  [key: string]: any;
}

export function trackConversion(payload: ConversionPayload) {
  try {
    if (typeof window === 'undefined') return;
    if ((window as any).gtag) {
      (window as any).gtag('event', 'conversion', payload);
      return;
    }
    if ((window as any).dataLayer && typeof (window as any).dataLayer.push === 'function') {
      (window as any).dataLayer.push({ event: 'conversion', ...payload });
      return;
    }
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.debug('[analytics] trackConversion (no gtag/dataLayer):', payload);
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[analytics] trackConversion error', err);
  }
}

export default {
  trackEvent,
  trackConversion,
};
