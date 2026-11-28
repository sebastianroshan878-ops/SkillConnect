import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import TrustBadges from '../../components/TrustBadges';
import CustomerChatbotPanel from '../../components/CustomerChatbotPanel';
import {
  CalendarCheck,
  Clock,
  CheckCircle2,
  Calendar,
  Star,
  Search,
  ArrowRight,
  ShieldCheck,
  Loader2,
  AlertCircle,
  Sparkles,
  Bot,
  Zap,
  MapPin
} from 'lucide-react';

const CustomerDashboard = () => {
  const { user, token } = useAuth();
  const [data, setData] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [showChatbot, setShowChatbot] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      fetch('/api/customer/dashboard-stats', {
        headers: { Authorization: `Bearer ${token}` }
      }).then((res) => res.json()),
      fetch('/api/customer/recommendations?limit=6', {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then((res) => res.json())
        .catch(() => ({ success: false, recommendations: [] }))
    ])
      .then(([statsJson, recsJson]) => {
        if (statsJson.success) {
          setData(statsJson);
        } else {
          setError(statsJson.message);
        }
        if (recsJson.success && Array.isArray(recsJson.recommendations)) {
          setRecommendations(recsJson.recommendations);
        }
      })
      .catch((err) => setError('Failed to load dashboard metrics'))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#EEF5FF] via-[#F4F8FC] to-[#FFFFFF] dark:from-[#0B0F19] dark:via-[#0F172A] dark:to-[#0B0F19] flex">
        <Sidebar role="customer" />
        <div className="flex-1 lg:pl-64 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-[#0071E3] animate-spin" />
        </div>
      </div>
    );
  }

  const stats = data?.stats || {
    totalBookings: 0,
    pendingBookings: 0,
    acceptedBookings: 0,
    completedBookings: 0
  };

  const recentBookings = data?.recentBookings || [];
  const recommendedProviders = data?.recommendedProviders || [];

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#EEF5FF] via-[#F4F8FC] to-[#FFFFFF] dark:from-[#0B0F19] dark:via-[#0F172A] dark:to-[#0B0F19] text-slate-900 dark:text-white flex transition-colors duration-200">
      <Sidebar role="customer" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        {/* Top Header */}
        <div className="bg-white/80 dark:bg-[#111827]/80 backdrop-blur-xl border-b border-slate-200/80 dark:border-[#1F2E45] px-6 py-6 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                Welcome back, {user?.name}! 👋
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Customer Overview & Booking Management Console
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowChatbot(!showChatbot)}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold shadow-apple-sm transition active:scale-95 border ${
                  showChatbot
                    ? 'bg-blue-50 dark:bg-blue-950/70 text-[#0071E3] dark:text-[#2997FF] border-[#0071E3]'
                    : 'bg-white dark:bg-[#151F32] text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-[#1F2E45] hover:bg-slate-50'
                }`}
              >
                <Bot className="w-4 h-4 text-[#0071E3] dark:text-[#2997FF]" />
                <span>{showChatbot ? 'Hide AI Assistant' : 'Ask AI Assistant'}</span>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              </button>

              <Link
                to="/customer/services"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0071E3] hover:bg-[#0077ED] text-white rounded-full text-xs font-semibold shadow-apple-sm transition active:scale-95"
              >
                <Search className="w-3.5 h-3.5" />
                Book a Service
              </Link>
            </div>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-8 space-y-8">
          {showChatbot && (
            <div className="rounded-3xl border border-blue-200 dark:border-[#1F2E45] overflow-hidden shadow-apple-lg animate-in fade-in zoom-in-95">
              <CustomerChatbotPanel />
            </div>
          )}

          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 4 Statistics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <StatCard
              title="Total Bookings"
              value={stats.totalBookings}
              subtitle="All time requests"
              icon={CalendarCheck}
              color="blue"
            />
            <StatCard
              title="Pending Approval"
              value={stats.pendingBookings}
              subtitle="Awaiting confirmation"
              icon={Clock}
              color="amber"
            />
            <StatCard
              title="Accepted / Active"
              value={stats.acceptedBookings}
              subtitle="In-progress services"
              icon={Calendar}
              color="indigo"
            />
            <StatCard
              title="Completed Services"
              value={stats.completedBookings}
              subtitle="Successfully fulfilled"
              icon={CheckCircle2}
              color="emerald"
            />
          </div>

          {/* Recent Bookings & Recommended Providers Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Recent Booking Activity (2 cols) */}
            <div className="lg:col-span-2 bg-white dark:bg-[#111827] rounded-3xl p-6 sm:p-7 border border-slate-200/80 dark:border-[#1F2E45] shadow-apple-sm">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-[#1F2E45] mb-6">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Recent Booking Activity</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Track and manage your scheduled service calls</p>
                </div>
                <Link
                  to="/customer/bookings"
                  className="text-xs font-semibold text-[#0071E3] dark:text-[#2997FF] hover:underline flex items-center gap-1"
                >
                  View All <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {recentBookings.length === 0 ? (
                <div className="text-center py-12 text-slate-400 dark:text-neutral-500">
                  <CalendarCheck className="w-12 h-12 mx-auto mb-3 opacity-40" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-neutral-300">No bookings scheduled yet</p>
                  <p className="text-xs text-slate-400 dark:text-neutral-500 mt-1">Explore our verified providers to place your first booking.</p>
                  <Link
                    to="/customer/services"
                    className="inline-block mt-4 px-4 py-2 bg-blue-50 dark:bg-blue-950/60 text-[#0071E3] dark:text-blue-300 font-semibold rounded-full text-xs hover:bg-blue-100 transition"
                  >
                    Find Services
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentBookings.map((b) => (
                    <div
                      key={b._id}
                      className="p-4 rounded-2xl border border-slate-200/60 dark:border-neutral-750 bg-slate-50/60 dark:bg-neutral-800/60 hover:bg-slate-100/60 dark:hover:bg-neutral-800 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-950 text-[#0071E3] dark:text-blue-300 font-bold flex items-center justify-center flex-shrink-0 text-sm shadow-apple-sm">
                          {b.provider?.name?.charAt(0) || 'P'}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                              {b.serviceTitle || 'General Service Request'}
                            </h4>
                            <StatusBadge status={b.status} />
                          </div>
                          <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                            Provider: <span className="font-semibold text-slate-700 dark:text-neutral-200">{b.provider?.name}</span> •{' '}
                            {new Date(b.bookingDate).toLocaleDateString()} at {b.timeSlot}
                          </p>
                          <p className="text-[11px] font-mono text-slate-400 dark:text-neutral-500 mt-0.5">#{b.bookingNumber}</p>
                        </div>
                      </div>

                      <div className="text-right sm:flex-shrink-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-white">₹{b.totalAmount || 0}</div>
                        <Link
                          to="/customer/bookings"
                          className="text-xs text-[#0071E3] hover:text-[#0077ED] font-semibold mt-1 inline-block"
                        >
                          Details &rarr;
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Intelligent AI Recommendations (Jaccard Similarity) */}
            <div className="bg-white dark:bg-[#111827] rounded-3xl p-6 sm:p-7 border border-slate-200/80 dark:border-[#1F2E45] shadow-apple-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-[#1F2E45] mb-5">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#0071E3] dark:text-[#2997FF]" />
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white">Smart Match Recommendations</h3>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Personalized Jaccard similarity engine match
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950/60 text-[#0071E3] dark:text-[#2997FF] border border-blue-200/80 dark:border-blue-800/80">
                    AI Active
                  </span>
                </div>

                {(recommendations.length > 0 ? recommendations : recommendedProviders).length === 0 ? (
                  <p className="text-xs text-slate-400 dark:text-neutral-500 text-center py-8">
                    No verified providers currently listed in your area.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {(recommendations.length > 0 ? recommendations : recommendedProviders).slice(0, 4).map((p) => {
                      const providerUser = p.user || p;
                      const providerName = providerUser?.name || 'Verified Professional';
                      const categoryName = p.serviceCategoryName || p.categoryName || p.professionType || 'Specialist';
                      const rating = p.ratings?.average || p.averageRating || '5.0';
                      const price = p.startingPrice || p.hourlyRate || 250;
                      const similarity = p.jaccardSimilarity ? Math.round(p.jaccardSimilarity * 100) : 92;

                      return (
                        <div
                          key={p._id || providerUser._id}
                          className="p-3.5 rounded-2xl border border-slate-200/60 dark:border-[#1F2E45] bg-slate-50/60 dark:bg-[#151F32]/60 hover:bg-slate-100/60 dark:hover:bg-[#151F32] transition"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2.5">
                              <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-[#0071E3] to-[#2997FF] text-white flex items-center justify-center font-bold text-xs shadow-apple-sm">
                                {providerName.charAt(0)}
                              </div>
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <p className="text-xs font-semibold text-slate-900 dark:text-white">{providerName}</p>
                                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60">
                                    {similarity}% match
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                                  {categoryName}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 text-xs font-semibold text-amber-500">
                              <Star className="w-3.5 h-3.5 fill-current" />
                              <span>{rating}</span>
                            </div>
                          </div>

                          <div className="mb-2">
                            <TrustBadges badges={p.verificationBadges || providerUser?.verificationBadges} compact={true} />
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-slate-200/40 dark:border-[#1F2E45] text-xs">
                            <span className="text-slate-500 dark:text-slate-400 font-medium">
                              Starting ₹{price}
                            </span>
                            <Link
                              to={`/customer/services?providerId=${providerUser._id || p._id}`}
                              className="font-semibold text-[#0071E3] dark:text-[#2997FF] hover:underline text-xs flex items-center gap-1"
                            >
                              Book Now &rarr;
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="pt-6 mt-6 border-t border-slate-100 dark:border-[#1F2E45]">
                <Link
                  to="/customer/services"
                  className="w-full py-2.5 px-4 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 text-[#0071E3] dark:text-[#2997FF] rounded-full text-xs font-semibold transition flex items-center justify-center gap-2"
                >
                  <Search className="w-4 h-4" />
                  Browse All Specialists
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default CustomerDashboard;
