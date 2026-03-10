'use client';

import { Tooltip, ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, ZAxis, Cell } from 'recharts';

interface HeatmapEntry {
  hour: number;
  day: number;
  count: number;
}

interface Props {
  data: HeatmapEntry[];
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getColor(count: number, max: number) {
  if (count === 0) return '#f1f5f9';
  const ratio = count / (max || 1);
  if (ratio > 0.66) return '#1d4ed8';
  if (ratio > 0.33) return '#60a5fa';
  return '#bfdbfe';
}

export default function ActivityHeatmap({ data }: Props) {
  const maxCount = Math.max(1, ...data.map((d) => d.count));

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">Activity Heatmap</h3>
      <ResponsiveContainer width="100%" height={260}>
        <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: 40 }}>
          <XAxis
            type="number"
            dataKey="hour"
            domain={[0, 23]}
            tickCount={12}
            tick={{ fontSize: 10 }}
            name="Hour"
          />
          <YAxis
            type="number"
            dataKey="day"
            domain={[0, 6]}
            tickCount={7}
            tick={{ fontSize: 10 }}
            tickFormatter={(v) => DAYS[v] || ''}
            name="Day"
          />
          <ZAxis type="number" dataKey="count" range={[40, 400]} name="Count" />
          <Tooltip
            formatter={(value) => [String(value), 'Resumes']}
            labelFormatter={(_, payload) => {
              if (payload?.[0]) {
                const d = payload[0].payload as HeatmapEntry;
                return `${DAYS[d.day]} ${d.hour}:00`;
              }
              return '';
            }}
          />
          <Scatter data={data}>
            {data.map((entry, idx) => (
              <Cell key={idx} fill={getColor(entry.count, maxCount)} />
            ))}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
