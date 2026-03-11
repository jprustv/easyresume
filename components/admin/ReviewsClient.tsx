'use client';

import { useEffect, useState } from 'react';

interface Review {
  id: string;
  resume_id: string;
  user_id: string;
  email: string;
  rating: number;
  comment: string | null;
  source: string | null;
  created_at: string;
}

interface Stats {
  totalReviews: number;
  avgRating: number;
  distribution: { star: number; count: number }[];
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map(s => (
        <span key={s} className={s <= rating ? 'text-yellow-400' : 'text-gray-200'}>★</span>
      ))}
    </span>
  );
}

export default function ReviewsClient() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/admin/reviews')
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => {
        setReviews(data.reviews);
        setStats(data.stats);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (error) return <p className="text-red-600">Failed to load reviews: {error}</p>;

  return (
    <>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Reviews</h1>

      {/* Stats cards */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p className="text-sm text-gray-500 font-medium">Total Reviews</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{stats.totalReviews}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p className="text-sm text-gray-500 font-medium">Average Rating</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              {stats.avgRating.toFixed(1)} <span className="text-yellow-400 text-lg">★</span>
            </p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
            <p className="text-sm text-gray-500 font-medium">Distribution</p>
            <div className="mt-1 space-y-1">
              {[...stats.distribution].reverse().map(d => (
                <div key={d.star} className="flex items-center gap-2 text-xs">
                  <span className="w-3 text-gray-500">{d.star}</span>
                  <div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-yellow-400 h-full rounded-full"
                      style={{ width: stats.totalReviews ? `${(d.count / stats.totalReviews) * 100}%` : '0%' }}
                    />
                  </div>
                  <span className="w-5 text-right text-gray-400">{d.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Reviews list */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="animate-pulse space-y-2">
                <div className="h-4 w-48 bg-gray-200 rounded" />
                <div className="h-3 w-full bg-gray-100 rounded" />
              </div>
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <p className="p-6 text-gray-400 text-center">No reviews yet.</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {reviews.map(r => (
              <div key={r.id} className="p-4 hover:bg-gray-50">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-3">
                    <Stars rating={r.rating} />
                    <span className="text-sm text-gray-600">{r.email}</span>
                  </div>
                  <span className="text-xs text-gray-400">
                    {new Date(r.created_at).toLocaleDateString()}
                  </span>
                </div>
                {r.comment && (
                  <p className="text-sm text-gray-700 mt-1">{r.comment}</p>
                )}
                {r.source && (
                  <span className="text-xs text-gray-400 mt-1 inline-block">Source: {r.source}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
