import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import { Star, Loader2, MessageSquare } from 'lucide-react';

const ProviderReviews = () => {
  const { token } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/provider/profile', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setProfile(data.profile);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex">
      <Sidebar role="provider" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        <div className="bg-slate-950 border-b border-slate-800 px-6 py-6 sm:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">Client Reviews & Reputation</h1>
              <p className="text-xs text-slate-400 mt-1">
                Ratings, feedback, and customer satisfaction metrics
              </p>
            </div>
            <div className="p-3 bg-slate-900 rounded-2xl border border-slate-800 text-right">
              <div className="flex items-center gap-1.5 text-amber-400 font-bold text-lg">
                <Star className="w-5 h-5 fill-current" />
                <span>{profile?.ratings?.average || 0} / 5.0</span>
              </div>
              <p className="text-[11px] text-slate-400">{profile?.ratings?.count || 0} Total Reviews</p>
            </div>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-8">
          <div className="bg-slate-950 rounded-3xl p-8 border border-slate-800 shadow-sm text-center py-12">
            <Star className="w-12 h-12 text-amber-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white">Reputation Score Active</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto leading-relaxed">
              Customer reviews left upon job completion reflect automatically here and on your public service directory card. Maintain a rating above 4.5 to receive verified top-tier recommendation badges.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProviderReviews;

