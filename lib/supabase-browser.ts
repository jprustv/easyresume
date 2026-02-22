import { createBrowserClient } from '@supabase/ssr';

/**
 * Creates a Supabase client for use in browser/client components.
 * Uses the public anon key (safe to expose) for auth operations.
 * Falls back gracefully when env vars are missing (e.g. in tests).
 */
export function createSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    // Return null when env vars missing — auth features will be unavailable
    return null;
  }

  return createBrowserClient(url, anonKey);
}
