import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import StatusBadge from '../../components/StatusBadge';
import { Star, Trash2, EyeOff, Check, Loader2, AlertCircle } from 'lucide-react';

const AdminReviews = () => {
  const { token } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReviews = () => {
    setLoading(true);
    fetch('/api/admin/reviews', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setReviews(data.reviews || []);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const handleModerate = async (reviewId, moderationStatus) => {
    try {
      const res = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ moderationStatus })
      });
      if (res.ok) fetchReviews();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDelete = async (reviewId) => {
    if (!window.confirm('Permanently remove this inappropriate review?')) return;
    try {
      const res = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) fetchReviews();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      <Sidebar role="admin" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        <div className="bg-slate-900 border-b border-slate-800 px-6 py-6 sm:px-8">
          <h1 className="text-2xl font-bold text-white">Review Moderation & Content Safety</h1>
          <p className="text-xs text-slate-400 mt-1">
            Maintain community policy standards and moderate unfair or abusive ratings
          </p>
        </div>

        <div className="px-6 sm:px-8 pt-8">
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
            </div>
          ) : reviews.length === 0 ? (
            <div className="text-center py-16 bg-slate-900 rounded-3xl border border-slate-800 p-8">
              <Star className="w-12 h-12 text-slate-700 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-300">No Reviews Logged</h3>
              <p className="text-xs text-slate-500 mt-1">
                Reviews left by customers on completed bookings will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((r) => (
                <div
                  key={r._id}
                  className="bg-slate-900 rounded-2xl p-6 border border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6"
                >
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <div className="flex text-amber-400">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < r.rating ? 'fill-current' : 'text-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-xs font-bold text-white">{r.rating} / 5</span>
                      <span className="text-slate-600">•</span>
                      <StatusBadge status={r.moderationStatus} />
                    </div>

                    <p className="text-xs text-slate-300 bg-slate-950 p-3 rounded-xl border border-slate-800 leading-relaxed mb-2">
                      "{r.comment}"
                    </p>

                    <p className="text-[11px] text-slate-400">
                      Author: <strong className="text-slate-200">{r.customer?.name}</strong> &rarr; Provider:{' '}
                      <strong className="text-emerald-400">{r.provider?.name}</strong> •{' '}
                      {new Date(r.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {r.moderationStatus !== 'approved' && (
                      <button
                        onClick={() => handleModerate(r._id, 'approved')}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition flex items-center gap-1"
                        title="Approve Review"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve
                      </button>
                    )}

                    {r.moderationStatus !== 'hidden' && (
                      <button
                        onClick={() => handleModerate(r._id, 'hidden')}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold transition flex items-center gap-1"
                        title="Hide from Public View"
                      >
                        <EyeOff className="w-3.5 h-3.5" /> Hide
                      </button>
                    )}

                    <button
                      onClick={() => handleDelete(r._id)}
                      className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-lg transition"
                      title="Permanently Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default AdminReviews;

