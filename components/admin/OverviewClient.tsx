'use client';

import { useEffect, useState } from 'react';
import KPICard from './KPICard';

interface OverviewData {
  totalUsers: number;
  activeUsers7d: number;
  activeUsers30d: number;
  totalResumes: number;
  resumes7d: number;
  resumes30d: number;
  activeSubscriptions: number;
  mrr: number;
  churnCount: number;
}

export default function OverviewClient() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/overview')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return <p className="text-red-600">Failed to load overview: {error}</p>;
  }

  if (!data) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 animate-pulse">
            <div className="h-4 w-24 bg-gray-200 rounded mb-2" />
            <div className="h-7 w-16 bg-gray-200 rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Overview</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard label="Total Users" value={data.totalUsers} />
        <KPICard label="Active Users (7d)" value={data.activeUsers7d} />
        <KPICard label="Active Users (30d)" value={data.activeUsers30d} />
        <KPICard label="Total Resumes" value={data.totalResumes} />
        <KPICard label="Resumes (7d)" value={data.resumes7d} />
        <KPICard label="Resumes (30d)" value={data.resumes30d} />
        <KPICard label="Active Subscriptions" value={data.activeSubscriptions} />
        <KPICard label="Monthly Recurring Revenue" value={data.mrr} format="currency" />
        <KPICard label="Churned Subscriptions" value={data.churnCount} />
      </div>
    </>
  );
}
