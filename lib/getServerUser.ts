/**
 * Helper to extract the authenticated user from an API route request.
 * Uses the Supabase server client (cookie-based auth).
 */
import { createSupabaseServerClient } from './supabase-server';
import type { User } from '@supabase/supabase-js';

export interface ServerUserResult {
  user: User | null;
  error: string | null;
}

export async function getServerUser(): Promise<ServerUserResult> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return { user: null, error: error?.message || 'Not authenticated' };
    }
    return { user, error: null };
  } catch (err: any) {
    return { user: null, error: err?.message || 'Auth check failed' };
  }
}
