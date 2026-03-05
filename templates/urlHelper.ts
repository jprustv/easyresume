/**
 * Ensure a URL has an https:// protocol prefix.
 * Users often enter "linkedin.com/in/foo" without a protocol,
 * which causes PDF viewers to treat links as relative file paths.
 */
export function ensureHttps(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return `https://${url}`;
}
