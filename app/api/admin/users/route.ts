import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { getServerUser } from '@/lib/getServerUser';
import { verifyAdmin } from '@/lib/adminAuth';

const PAGE_SIZE = 50;

export async function GET(req: NextRequest) {
  const { user, error } = await getServerUser();
  if (!user) return NextResponse.json({ error: error || 'Unauthorized' }, { status: 401 });

  const isAdmin = await verifyAdmin(user.id);
  if (!isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const url = new URL(req.url);
  const page = Math.max(1, parseInt(url.searchParams.get('page') ?? '1', 10));
  const search = url.searchParams.get('search')?.toLowerCase() ?? '';
  const filter = url.searchParams.get('filter') ?? 'all'; // all | free | pro | expired
  const sort = url.searchParams.get('sort') ?? 'created_at';
  const order = url.searchParams.get('order') === 'asc' ? 'asc' : 'desc';

  // Fetch all data sources in parallel
  const [usersResult, subsResult, resumeCountsResult] = await Promise.all([
    supabaseAdmin.auth.admin.listUsers({ perPage: 1000 }),
    supabaseAdmin.from('subscriptions').select('user_id, status, plan_interval, current_period_end, cancel_at_period_end'),
    supabaseAdmin.from('resumes').select('user_id, updated_at'),
  ]);

  const subsMap = new Map<string, { status: string; plan_interval: string; current_period_end: string; cancel_at_period_end: boolean }>();
  for (const sub of subsResult.data ?? []) {
    subsMap.set(sub.user_id, sub);
  }

  // Count resumes and find last active per user
  const resumeStats = new Map<string, { count: number; lastActive: string }>();
  for (const r of resumeCountsResult.data ?? []) {
    const existing = resumeStats.get(r.user_id);
    if (existing) {
      existing.count++;
      if (r.updated_at > existing.lastActive) existing.lastActive = r.updated_at;
    } else {
      resumeStats.set(r.user_id, { count: 1, lastActive: r.updated_at });
    }
  }

  // Build enriched user list
  type AdminUser = {
    id: string;
    email: string;
    name: string | null;
    createdAt: string;
    subscriptionStatus: string;
    planInterval: string | null;
    subscriptionEnd: string | null;
    resumeCount: number;
    lastActive: string | null;
  };

  let users: AdminUser[] = (usersResult.data?.users ?? []).map(u => {
    const sub = subsMap.get(u.id);
    const stats = resumeStats.get(u.id);
    const isExpired = sub && sub.status === 'active' && new Date(sub.current_period_end) < new Date();
    return {
      id: u.id,
      email: u.email ?? '',
      name: (u.user_metadata?.full_name as string) ?? (u.user_metadata?.name as string) ?? null,
      createdAt: u.created_at,
      subscriptionStatus: isExpired ? 'expired' : (sub?.status === 'active' ? 'pro' : 'free'),
      planInterval: sub?.plan_interval ?? null,
      subscriptionEnd: sub?.current_period_end ?? null,
      resumeCount: stats?.count ?? 0,
      lastActive: stats?.lastActive ?? null,
    };
  });

  // Search
  if (search) {
    users = users.filter(u =>
      u.email.toLowerCase().includes(search) ||
      (u.name?.toLowerCase().includes(search) ?? false)
    );
  }

  // Filter
  if (filter !== 'all') {
    users = users.filter(u => u.subscriptionStatus === filter);
  }

  // Sort
  users.sort((a, b) => {
    let aVal: string | number = '';
    let bVal: string | number = '';
    switch (sort) {
      case 'email': aVal = a.email; bVal = b.email; break;
      case 'name': aVal = a.name ?? ''; bVal = b.name ?? ''; break;
      case 'resumeCount': aVal = a.resumeCount; bVal = b.resumeCount; break;
      case 'lastActive': aVal = a.lastActive ?? ''; bVal = b.lastActive ?? ''; break;
      default: aVal = a.createdAt; bVal = b.createdAt;
    }
    if (typeof aVal === 'number' && typeof bVal === 'number') {
      return order === 'asc' ? aVal - bVal : bVal - aVal;
    }
    return order === 'asc'
      ? String(aVal).localeCompare(String(bVal))
      : String(bVal).localeCompare(String(aVal));
  });

  const total = users.length;
  const paginated = users.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return NextResponse.json({ users: paginated, total, page });
}
