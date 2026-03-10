'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';

interface Props {
  data: { bucket: string; count: number }[];
  average: number;
}

export default function AtsScoreChart({ data, average }: Props) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">
        ATS Score Distribution
        <span className="ml-2 text-xs font-normal text-gray-400">avg: {average.toFixed(0)}</span>
      </h3>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="bucket" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
          <Tooltip />
          <ReferenceLine x={`${Math.floor(average / 20) * 20}-${Math.floor(average / 20) * 20 + 20}`} stroke="#ef4444" strokeDasharray="3 3" label={{ value: 'Avg', position: 'top', fontSize: 10 }} />
          <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
