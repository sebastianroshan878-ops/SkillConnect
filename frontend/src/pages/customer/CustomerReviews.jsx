import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import { Star, Loader2, MessageSquare } from 'lucide-react';

const CustomerReviews = () => {
  const { token } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/customer/reviews', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setReviews(data.reviews || []);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar role="customer" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        <div className="bg-white border-b border-slate-200 px-6 py-6 sm:px-8">
          <h1 className="text-2xl font-bold text-slate-900">My Reviews & Ratings</h1>
          <p className="text-xs text-slate-500 mt-1">
            Feedback and ratings you've submitted for service providers
          </p>
        </div>

        <div className="px-6 sm:px-8 pt-8">
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
            </div>
          ) : reviews.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-3xl border border-slate-200/80 p-8">
              <Star className="w-12 h-12 text-amber-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800">No Reviews Submitted</h3>
              <p className="text-xs text-slate-500 mt-1">
                Reviews can be written on completed service bookings.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((r) => (
                <div
                  key={r._id}
                  className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="flex text-amber-500">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${
                              i < r.rating ? 'fill-current' : 'text-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-xs font-bold text-slate-800">{r.rating} / 5</span>
                    </div>
                    <span className="text-xs text-slate-400">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100 mb-3">
                    "{r.comment}"
                  </p>

                  <div className="text-xs text-slate-500">
                    Reviewed Provider:{' '}
                    <strong className="text-slate-900 font-semibold">{r.provider?.name}</strong>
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

export default CustomerReviews;

