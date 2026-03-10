import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { getServerUser } from '@/lib/getServerUser';
import { verifyAdmin } from '@/lib/adminAuth';
import { getCachedPrices } from '@/lib/adminPrices';

export async function GET() {
  const { user, error } = await getServerUser();
  if (!user) return NextResponse.json({ error: error || 'Unauthorized' }, { status: 401 });

  const isAdmin = await verifyAdmin(user.id);
  if (!isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  // Fetch all data in parallel
  const now = new Date();
  const d7 = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const d30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const [usersResult, allResumes, resumes7d, resumes30d, activeSubs, churnSubs] = await Promise.all([
    supabaseAdmin.auth.admin.listUsers({ perPage: 1000 }),
    supabaseAdmin.from('resumes').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('resumes').select('id', { count: 'exact', head: true }).gte('created_at', d7),
    supabaseAdmin.from('resumes').select('id', { count: 'exact', head: true }).gte('created_at', d30),
    supabaseAdmin.from('subscriptions').select('plan_interval, price_currency').eq('status', 'active'),
    supabaseAdmin.from('subscriptions').select('id', { count: 'exact', head: true }).eq('cancel_at_period_end', true),
  ]);

  const totalUsers = usersResult.data?.users?.length ?? 0;

  // Active users: users who have a resume updated in the time window
  const [active7dResult, active30dResult] = await Promise.all([
    supabaseAdmin.from('resumes').select('user_id').gte('updated_at', d7),
    supabaseAdmin.from('resumes').select('user_id').gte('updated_at', d30),
  ]);
  const activeUsers7d = new Set(active7dResult.data?.map(r => r.user_id)).size;
  const activeUsers30d = new Set(active30dResult.data?.map(r => r.user_id)).size;

  // MRR calculation
  let mrr = 0;
  try {
    const prices = await getCachedPrices();
    for (const sub of activeSubs.data ?? []) {
      const key = `${sub.price_currency}_${sub.plan_interval}`;
      const amount = prices[key] ?? 0;
      // Normalize yearly to monthly
      const monthly = sub.plan_interval === 'yearly' ? Math.round(amount / 12) : amount;
      mrr += monthly;
    }
  } catch {
    // Stripe unavailable — return 0 MRR
  }

  return NextResponse.json({
    totalUsers,
    activeUsers7d,
    activeUsers30d,
    totalResumes: allResumes.count ?? 0,
    resumes7d: resumes7d.count ?? 0,
    resumes30d: resumes30d.count ?? 0,
    activeSubscriptions: activeSubs.data?.length ?? 0,
    mrr,
    churnCount: churnSubs.count ?? 0,
  });
}
