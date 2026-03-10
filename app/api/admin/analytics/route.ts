import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { getServerUser } from '@/lib/getServerUser';
import { verifyAdmin } from '@/lib/adminAuth';
import { TEMPLATES } from '@/templates';

export async function GET(req: NextRequest) {
  const { user, error } = await getServerUser();
  if (!user) return NextResponse.json({ error: error || 'Unauthorized' }, { status: 401 });

  const isAdmin = await verifyAdmin(user.id);
  if (!isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const url = new URL(req.url);
  const range = url.searchParams.get('range') ?? '30d';

  const now = new Date();
  let since: Date;
  switch (range) {
    case '7d': since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); break;
    case '90d': since = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000); break;
    case 'all': since = new Date('2020-01-01'); break;
    default: since = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  }

  const { data: resumes } = await supabaseAdmin
    .from('resumes')
    .select('created_at, template_id, ats_score')
    .gte('created_at', since.toISOString())
    .order('created_at', { ascending: true });

  const rows = resumes ?? [];

  // Time series: resumes per day
  const timeSeriesMap = new Map<string, number>();
  for (const r of rows) {
    const day = r.created_at.slice(0, 10); // YYYY-MM-DD
    timeSeriesMap.set(day, (timeSeriesMap.get(day) ?? 0) + 1);
  }
  const resumesTimeSeries = Array.from(timeSeriesMap.entries())
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date));

  // Template usage
  const templateMap = new Map<string, number>();
  for (const r of rows) {
    const tid = r.template_id ?? 'unknown';
    templateMap.set(tid, (templateMap.get(tid) ?? 0) + 1);
  }

  const templateTierMap = new Map(TEMPLATES.map(t => [t.id, t.tier]));
  const templateUsage = Array.from(templateMap.entries())
    .map(([templateId, count]) => ({
      templateId,
      count,
      tier: templateTierMap.get(templateId) ?? 'unknown',
    }))
    .sort((a, b) => b.count - a.count);

  // ATS score distribution
  const atsBuckets = [0, 0, 0, 0, 0]; // 0-20, 20-40, 40-60, 60-80, 80-100
  let atsTotal = 0;
  let atsCount = 0;
  for (const r of rows) {
    const score = (r.ats_score as Record<string, unknown>)?.score;
    if (typeof score === 'number') {
      atsTotal += score;
      atsCount++;
      const bucket = Math.min(Math.floor(score / 20), 4);
      atsBuckets[bucket]++;
    }
  }
  const atsScores = {
    average: atsCount > 0 ? Math.round(atsTotal / atsCount) : 0,
    distribution: [
      { range: '0-20', count: atsBuckets[0] },
      { range: '20-40', count: atsBuckets[1] },
      { range: '40-60', count: atsBuckets[2] },
      { range: '60-80', count: atsBuckets[3] },
      { range: '80-100', count: atsBuckets[4] },
    ],
  };

  // Activity heatmap: hour of day × day of week
  const heatmap: { hour: number; day: number; count: number }[] = [];
  const heatmapGrid = Array.from({ length: 7 }, () => Array(24).fill(0));
  for (const r of rows) {
    const d = new Date(r.created_at);
    const dow = d.getUTCDay(); // 0=Sun
    const hour = d.getUTCHours();
    heatmapGrid[dow][hour]++;
  }
  for (let day = 0; day < 7; day++) {
    for (let hour = 0; hour < 24; hour++) {
      if (heatmapGrid[day][hour] > 0) {
        heatmap.push({ hour, day, count: heatmapGrid[day][hour] });
      }
    }
  }

  return NextResponse.json({
    resumesTimeSeries,
    templateUsage,
    atsScores,
    activityHeatmap: heatmap,
  });
}
