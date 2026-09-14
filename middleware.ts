import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Names of the cookies @supabase/ssr may write for a session: the base name
 * plus any numbered chunks (`.0`, `.1`, …) it splits large sessions into.
 */
function authCookieNames(request: NextRequest): string[] {
  const ref = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').match(/^https:\/\/([^.]+)\./)?.[1];
  const base = ref ? `sb-${ref}-auth-token` : null;
  return request.cookies
    .getAll()
    .map((c) => c.name)
    .filter((name) =>
      base
        ? name === base || name.startsWith(`${base}.`)
        : name.startsWith('sb-') && name.includes('auth-token'),
    );
}

/**
 * Middleware that refreshes the Supabase Auth session on every request.
 * This keeps the session cookie alive so users stay logged in.
 * When auth env vars are missing, it passes through without modification.
 */
export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Skip auth refresh when env vars are not configured
  if (!url || !anonKey) {
    return NextResponse.next();
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
      },
    },
  });

  // Refresh session — this is the core purpose of the middleware.
  //
  // A stale or truncated auth cookie (e.g. an orphaned chunk left behind by an
  // older session) cannot be decoded by @supabase/ssr. It either throws while
  // decoding base64 or is silently treated as "no session at all", which leaves
  // the browser holding a cookie that every API route then rejects as 401 —
  // permanently, because signing in again never clears the unreadable cookie.
  // Detect both cases and drop the cookies so the next request starts clean.
  let unreadableSession = false;
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    unreadableSession =
      !user &&
      error?.name === 'AuthSessionMissingError' &&
      authCookieNames(request).length > 0;
  } catch (err) {
    console.warn(`[auth] middleware: auth cookie could not be decoded: ${(err as Error)?.message}`);
    unreadableSession = true;
  }

  if (unreadableSession) {
    const stale = authCookieNames(request);
    console.warn(`[auth] middleware: clearing ${stale.length} unreadable auth cookie(s)`);
    for (const name of stale) {
      supabaseResponse.cookies.set(name, '', { maxAge: 0, path: '/' });
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    // Match all routes except static assets, images, and favicon
    '/((?!_next/static|_next/image|favicon.ico|images/).*)',
  ],
};
