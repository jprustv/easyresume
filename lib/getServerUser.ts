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
}

export async function getServerUser(): Promise<ServerUserResult> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      const reason = error?.message || 'Not authenticated';
      console.warn(`[auth] getServerUser failed: ${reason}`);
      Sentry.addBreadcrumb({ category: 'auth', message: `Auth check failed: ${reason}`, level: 'warning' });
      return { user: null, error: reason };
    }
    return { user, error: null };
  } catch (err: any) {
    const reason = err?.message || 'Auth check failed';
    console.warn(`[auth] getServerUser exception: ${reason}`);
    Sentry.addBreadcrumb({ category: 'auth', message: `Auth exception: ${reason}`, level: 'error' });
    return { user: null, error: reason };
  }
}
