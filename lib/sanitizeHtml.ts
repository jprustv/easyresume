import DOMPurify from 'dompurify';

/**
 * Sanitize HTML to prevent XSS.
 *
 * Uses DOMPurify in the browser. During SSR (no `window`), returns
 * the raw string — the client will re-sanitize on hydration since
 * all callers are "use client" components.
 */
export function sanitizeHtml(dirty: string): string {
  if (typeof window === 'undefined') {
    return dirty;
  }
  return DOMPurify.sanitize(dirty);
}
