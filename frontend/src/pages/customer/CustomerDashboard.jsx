import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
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
  AlertCircle
} from 'lucide-react';

const CustomerDashboard = () => {
  const { user, token } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/customer/dashboard-stats', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((json) => {
        if (json.success) {
          setData(json);
        } else {
          setError(json.message);
        }
      })
      .catch((err) => setError('Failed to load dashboard metrics'))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex">
        <Sidebar role="customer" />
        <div className="flex-1 lg:pl-64 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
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
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar role="customer" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        {/* Top Header */}
        <div className="bg-white border-b border-slate-200 px-6 py-6 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Welcome back, {user?.name}! 👋
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Customer Overview & Booking Management Console
              </p>
            </div>
            <Link
              to="/customer/services"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-sm transition"
            >
              <Search className="w-4 h-4" />
              Book a New Service
            </Link>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-8 space-y-8">
          {error && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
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
              color="indigo"
            />
            <StatCard
              title="Pending Approval"
              value={stats.pendingBookings}
              subtitle="Awaiting provider confirmation"
              icon={Clock}
              color="amber"
            />
            <StatCard
              title="Accepted / Active"
              value={stats.acceptedBookings}
              subtitle="In-progress services"
              icon={Calendar}
              color="blue"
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
            <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-sm">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Recent Booking Activity</h3>
                  <p className="text-xs text-slate-500">Track and manage your scheduled service calls</p>
                </div>
                <Link
                  to="/customer/bookings"
                  className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1"
                >
                  View All <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {recentBookings.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <CalendarCheck className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                  <p className="text-sm font-semibold text-slate-600">No bookings scheduled yet</p>
                  <p className="text-xs text-slate-400 mt-1">Explore our verified providers to place your first booking.</p>
                  <Link
                    to="/customer/services"
                    className="inline-block mt-4 px-4 py-2 bg-brand-50 text-brand-700 font-semibold rounded-xl text-xs hover:bg-brand-100 transition"
                  >
                    Find Services
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentBookings.map((b) => (
                    <div
                      key={b._id}
                      className="p-4 rounded-2xl border border-slate-100 hover:border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-700 font-bold flex items-center justify-center flex-shrink-0 text-sm">
                          {b.provider?.name?.charAt(0) || 'P'}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-slate-900">
                              {b.serviceTitle || 'General Service Request'}
                            </h4>
                            <StatusBadge status={b.status} />
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Provider: <span className="font-semibold text-slate-700">{b.provider?.name}</span> •{' '}
                            {new Date(b.bookingDate).toLocaleDateString()} at {b.timeSlot}
                          </p>
                          <p className="text-xs font-mono text-slate-400 mt-0.5">#{b.bookingNumber}</p>
                        </div>
                      </div>

                      <div className="text-right sm:flex-shrink-0">
                        <div className="text-sm font-bold text-slate-900">${b.totalAmount || 0}</div>
                        <Link
                          to="/customer/bookings"
                          className="text-xs text-brand-600 hover:text-brand-700 font-semibold mt-1 inline-block"
                        >
                          Details &rarr;
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recommended Service Providers (1 col) */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Recommended Providers</h3>
                    <p className="text-xs text-slate-500">Verified top-rated tradespeople</p>
                  </div>
                  <ShieldCheck className="w-5 h-5 text-emerald-500" />
                </div>

                {recommendedProviders.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-8">
                    No verified providers currently listed.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {recommendedProviders.map((p) => (
                      <div
                        key={p._id}
                        className="p-3.5 rounded-2xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs">
                              {p.user?.name?.charAt(0) || 'P'}
                            </div>
                            <div>
                              <p className="text-xs font-bold text-slate-900">{p.user?.name}</p>
                              <p className="text-[11px] text-slate-500">
                                {p.serviceCategoryName || 'General Trade'}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 text-xs font-bold text-amber-500">
                            <Star className="w-3.5 h-3.5 fill-current" />
                            <span>{p.ratings?.average || '5.0'}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-xs">
                          <span className="text-slate-500 font-medium">
                            Starting ${p.startingPrice || p.hourlyRate || 50}
                          </span>
                          <Link
                            to={`/customer/services?providerId=${p.user?._id}`}
                            className="font-bold text-brand-600 hover:text-brand-700 text-xs"
                          >
                            Book &rarr;
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-6 mt-6 border-t border-slate-100">
                <Link
                  to="/customer/services"
                  className="w-full py-2.5 px-4 bg-brand-50 hover:bg-brand-100 text-brand-700 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2"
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
