import { NextResponse } from 'next/server';
import { getServerUser } from '@/lib/getServerUser';
import { supabaseAdmin } from '@/lib/supabase';
import { isLocalMode } from '@/lib/userTier';
import type { UserTier } from '@/types';

export async function GET() {
  const { user, error } = await getServerUser();
  if (!user) {
    return NextResponse.json({ error: error || 'Not authenticated' }, { status: 401 });
  }

  // Self-hosted: everyone is Pro, no billing involved.
  if (isLocalMode()) {
    return NextResponse.json({
      tier: 'pro' as UserTier,
      status: 'active',
      planInterval: null,
      priceCurrency: null,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
      paymentMethod: 'local',
    });
  }

  const { data: sub, error: dbError } = await supabaseAdmin
    .from('subscriptions')
    .select('status, plan_interval, price_currency, current_period_end, cancel_at_period_end, payment_method')
    .eq('user_id', user.id)
    .single();

  if (dbError || !sub) {
    return NextResponse.json({ tier: 'free' as UserTier });
  }

  const isActive = sub.status === 'active' && new Date(sub.current_period_end) > new Date();

  return NextResponse.json({
    tier: (isActive ? 'pro' : 'free') as UserTier,
    status: sub.status,
    planInterval: sub.plan_interval,
    priceCurrency: sub.price_currency,
    currentPeriodEnd: sub.current_period_end,
    cancelAtPeriodEnd: sub.cancel_at_period_end,
    paymentMethod: sub.payment_method ?? 'stripe',
  });
}
