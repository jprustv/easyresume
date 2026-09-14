/**
 * Helper to extract the authenticated user from an API route request.
 * Uses the Supabase server client (cookie-based auth).
 */
import { createSupabaseServerClient } from './supabase-server';
import type { User } from '@supabase/supabase-js';
import * as Sentry from '@sentry/nextjs';

export interface ServerUserResult {
  user: User | null;
  error: string | null;
  /**
   * True when the check failed because Supabase Auth was unreachable (network
   * error, 5xx, gateway timeout) rather than because the caller is not signed
   * in. Callers should surface 503 for these — answering 401 tells the user
   * their session is bad and makes them sign in again for no reason.
   */
  retryable: boolean;
}

/** Auth-js marks transient transport failures with this error name. */
function isRetryable(err: unknown): boolean {
  const name = (err as { name?: string })?.name;
  const status = (err as { status?: number })?.status;
  return name === 'AuthRetryableFetchError' || (typeof status === 'number' && status >= 500);
}

export async function getServerUser(): Promise<ServerUserResult> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      const reason = error?.message || 'Not authenticated';
      const retryable = isRetryable(error);
      console.warn(`[auth] getServerUser failed: ${reason}${retryable ? ' (retryable)' : ''}`);
      Sentry.addBreadcrumb({ category: 'auth', message: `Auth check failed: ${reason}`, level: 'warning' });
      return { user: null, error: reason, retryable };
    }
    return { user, error: null, retryable: false };
  } catch (err: any) {
    // Thrown rather than returned: an undecodable auth cookie, or a transport
    // failure that escaped auth-js. Neither means "not signed in".
    const reason = err?.message || 'Auth check failed';
    console.warn(`[auth] getServerUser exception: ${reason}`);
    Sentry.addBreadcrumb({ category: 'auth', message: `Auth exception: ${reason}`, level: 'error' });
    return { user: null, error: reason, retryable: isRetryable(err) };
  }
}

/** Standard JSON body + status for a failed auth check. */
export function authFailureResponse(result: ServerUserResult): { body: { error: string }; status: number } {
  return result.retryable
    ? { body: { error: 'Authentication service unavailable' }, status: 503 }
    : { body: { error: 'Unauthorized' }, status: 401 };
}
