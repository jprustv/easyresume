'use client';

import { useEffect, useState } from 'react';
import ResumesTimeSeriesChart from './charts/ResumesTimeSeriesChart';
import TemplateUsageChart from './charts/TemplateUsageChart';
import AtsScoreChart from './charts/AtsScoreChart';
import ActivityHeatmap from './charts/ActivityHeatmap';

interface AnalyticsData {
  resumesTimeSeries: { date: string; count: number }[];
  templateUsage: { templateId: string; count: number; tier: string }[];
  atsScores: { average: number; distribution: { range: string; count: number }[] };
  activityHeatmap: { hour: number; day: number; count: number }[];
}

const RANGES = ['7d', '30d', '90d', 'all'] as const;

export default function AnalyticsClient() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [range, setRange] = useState<string>('30d');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setData(null);
    setError(null);
    fetch(`/api/admin/analytics?range=${range}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(setData)
      .catch((e) => setError(e.message));
  }, [range]);

  if (error) {
    return <p className="text-red-600">Failed to load analytics: {error}</p>;
  }

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {RANGES.map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${
                range === r ? 'bg-white shadow text-gray-900 font-medium' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {!data ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 h-[320px] animate-pulse">
              <div className="h-4 w-32 bg-gray-200 rounded mb-4" />
              <div className="h-full bg-gray-50 rounded" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ResumesTimeSeriesChart data={data.resumesTimeSeries} />
          <TemplateUsageChart data={data.templateUsage.map(t => ({ template: t.templateId, count: t.count, tier: (t.tier === 'free' || t.tier === 'pro' ? t.tier : 'free') as 'free' | 'pro' }))} />
          <AtsScoreChart data={data.atsScores.distribution.map(d => ({ bucket: d.range, count: d.count }))} average={data.atsScores.average} />
          <ActivityHeatmap data={data.activityHeatmap} />
        </div>
      )}
    </>
  );
}
