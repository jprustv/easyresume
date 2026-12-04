import { supabaseAdmin } from './supabase';
import type { UserTier } from '../types';

/**
 * Local (self-hosted) mode: set `LOCAL_MODE=true` to run the app on your own
 * machine without Stripe. Every signed-in user is treated as Pro, and the local
 * PDF renderer at /api/pdf is enabled. Never enable this on a public deployment.
 */
export function isLocalMode(): boolean {
  return process.env.LOCAL_MODE === 'true';
}

/** Returns 'pro' if the user has an active subscription (or in local mode), else 'free'. */
export async function getUserTier(userId: string): Promise<UserTier> {
  if (isLocalMode()) return 'pro';

  const { data: sub } = await supabaseAdmin
    .from('subscriptions')
    .select('status, current_period_end')
    .eq('user_id', userId)
    .single();
  if (sub?.status === 'active' && new Date(sub.current_period_end) > new Date()) {
    return 'pro';
  }
  return 'free';
}
