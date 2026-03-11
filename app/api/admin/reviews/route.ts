import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { getServerUser } from '@/lib/getServerUser';
import { verifyAdmin } from '@/lib/adminAuth';

export async function GET() {
  const { user, error } = await getServerUser();
  if (!user) return NextResponse.json({ error: error || 'Unauthorized' }, { status: 401 });

  const isAdmin = await verifyAdmin(user.id);
  if (!isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  // Fetch reviews with user email via auth admin API
  const [reviewsResult, usersResult] = await Promise.all([
    supabaseAdmin.from('reviews').select('id, resume_id, user_id, rating, comment, source, created_at').order('created_at', { ascending: false }),
    supabaseAdmin.auth.admin.listUsers({ perPage: 1000 }),
  ]);

  const emailMap = new Map<string, string>();
  for (const u of usersResult.data?.users ?? []) {
    emailMap.set(u.id, u.email ?? '');
  }

  const reviews = (reviewsResult.data ?? []).map(r => ({
    ...r,
    email: emailMap.get(r.user_id) || '—',
  }));

  // Stats
  const totalReviews = reviews.length;
  const avgRating = totalReviews > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews : 0;
  const distribution = [1, 2, 3, 4, 5].map(star => ({
    star,
    count: reviews.filter(r => r.rating === star).length,
  }));

  return NextResponse.json({ reviews, stats: { totalReviews, avgRating, distribution } });
}
