import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import {
  Briefcase,
  Clock,
  CheckCircle2,
  DollarSign,
  Star,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  AlertCircle,
  Loader2,
  Check,
  X
} from 'lucide-react';

const ProviderDashboard = () => {
  const { user, token } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const fetchStats = () => {
    fetch('/api/provider/dashboard-stats', {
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
      .catch((err) => setError('Failed to load provider metrics'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStats();
  }, [token]);

  const handleBookingAction = async (bookingId, status) => {
    setActionMessage('');
    try {
      const res = await fetch(`/api/provider/bookings/${bookingId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      const resData = await res.json();
      if (!res.ok) {
        throw new Error(resData.message || 'Action failed');
      }
      setActionMessage(`Booking #${bookingId.slice(-4)} marked as ${status}`);
      fetchStats();
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex">
        <Sidebar role="provider" />
        <div className="flex-1 lg:pl-64 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
        </div>
      </div>
    );
  }

  const verificationStatus = data?.verificationStatus || 'pending';
  const isVerified = verificationStatus === 'verified';
  const stats = data?.stats || {
    totalJobs: 0,
    pendingRequests: 0,
    acceptedJobs: 0,
    completedJobs: 0,
    totalEarnings: 0,
    averageRating: 0
  };
  const recentRequests = data?.recentRequests || [];

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex">
      <Sidebar role="provider" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        {/* Top Header */}
        <div className="bg-slate-950 border-b border-slate-800 px-6 py-6 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold text-white">
                  Welcome, {user?.name}!
                </h1>
                <StatusBadge status={verificationStatus} />
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Category: <strong className="text-emerald-400">{data?.profile?.serviceCategoryName || 'Tradesperson'}</strong> • Professional Provider Workspace
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Link
                to="/provider/verification-status"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 transition"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Verification Status
              </Link>
              <Link
                to="/provider/services"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-sm transition"
              >
                Manage Services
              </Link>
            </div>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-8 space-y-8">
          {actionMessage && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
              {actionMessage}
            </div>
          )}

          {/* VERIFICATION BANNER & GATE */}
          {!isVerified && (
            <div
              className={`p-6 rounded-3xl border flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                verificationStatus === 'pending'
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
              }`}
            >
              <div className="flex items-start gap-4">
                <div
                  className={`p-3 rounded-2xl flex-shrink-0 ${
                    verificationStatus === 'pending'
                      ? 'bg-amber-500/20 text-amber-400'
                      : 'bg-rose-500/20 text-rose-400'
                  }`}
                >
                  <ShieldAlert className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {verificationStatus === 'pending'
                      ? 'Application Pending Administrative Verification'
                      : 'Application Verification Rejected'}
                  </h3>
                  <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                    {verificationStatus === 'pending'
                      ? 'Your service provider credentials are under review by SkillConnect administrators. While pending, you may configure your profile and services, but you CANNOT accept incoming customer bookings until approved.'
                      : `Your application did not pass verification: "${data?.rejectionReason || 'Please upload updated trade credentials.'}". Please update your verification documents.`}
                  </p>
                </div>
              </div>

              <Link
                to="/provider/verification-status"
                className="px-5 py-2.5 bg-white text-slate-900 rounded-xl text-xs font-bold hover:bg-slate-100 transition whitespace-nowrap shadow-sm text-center"
              >
                View Status & Documents &rarr;
              </Link>
            </div>
          )}

          {/* 6 Metric Statistics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <StatCard
              title="Total Jobs"
              value={stats.totalJobs}
              subtitle="All assigned tasks"
              icon={Briefcase}
              color="indigo"
            />
            <StatCard
              title="Pending Requests"
              value={stats.pendingRequests}
              subtitle="Awaiting your response"
              icon={Clock}
              color="amber"
            />
            <StatCard
              title="Accepted / Active"
              value={stats.acceptedJobs}
              subtitle="Current working jobs"
              icon={CheckCircle2}
              color="blue"
            />
            <StatCard
              title="Completed Jobs"
              value={stats.completedJobs}
              subtitle="Fulfilled appointments"
              icon={CheckCircle2}
              color="emerald"
            />
            <StatCard
              title="Total Earnings"
              value={`$${stats.totalEarnings}`}
              subtitle="Net payout total"
              icon={DollarSign}
              color="emerald"
            />
            <StatCard
              title="Average Rating"
              value={`${stats.averageRating} ★`}
              subtitle={`${stats.reviewCount || 0} customer reviews`}
              icon={Star}
              color="purple"
            />
          </div>

          {/* Incoming Job Requests */}
          <div className="bg-slate-950 rounded-3xl p-6 sm:p-7 border border-slate-800 shadow-sm">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800/80 mb-6">
              <div>
                <h3 className="text-base font-bold text-white">Recent Booking Requests</h3>
                <p className="text-xs text-slate-400">Review client requests and manage appointment schedules</p>
              </div>
              <Link
                to="/provider/bookings"
                className="text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
              >
                All Bookings <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentRequests.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <Briefcase className="w-12 h-12 mx-auto mb-3 text-slate-700" />
                <p className="text-sm font-semibold text-slate-400">No booking requests pending</p>
                <p className="text-xs text-slate-600 mt-1">New requests from customers will appear here automatically.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {recentRequests.map((req) => (
                  <div
                    key={req._id}
                    className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 hover:bg-slate-900 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="font-mono text-xs text-slate-500">#{req.bookingNumber}</span>
                        <StatusBadge status={req.status} />
                        <span className="text-xs text-slate-500">•</span>
                        <span className="text-xs font-semibold text-emerald-400">
                          Fee: ${req.totalAmount}
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-white">{req.serviceTitle}</h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Customer: <strong className="text-slate-200">{req.customer?.name}</strong> • Date:{' '}
                        {new Date(req.bookingDate).toLocaleDateString()} at {req.timeSlot}
                      </p>

                      {req.notes && (
                        <p className="text-xs text-slate-400 italic mt-2 bg-slate-950 p-2 rounded-lg border border-slate-800">
                          "{req.notes}"
                        </p>
                      )}
                    </div>

                    {/* Booking Response Action Buttons */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {req.status === 'pending' ? (
                        <>
                          <button
                            onClick={() => handleBookingAction(req._id, 'accepted')}
                            disabled={!isVerified}
                            title={!isVerified ? 'Verification required to accept bookings' : 'Accept Request'}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                              isVerified
                                ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            Accept Job
                          </button>

                          <button
                            onClick={() => handleBookingAction(req._id, 'rejected')}
                            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 transition flex items-center gap-1"
                          >
                            <X className="w-3.5 h-3.5" />
                            Decline
                          </button>
                        </>
                      ) : req.status === 'accepted' ? (
                        <button
                          onClick={() => handleBookingAction(req._id, 'completed')}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Mark Completed
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-slate-400">Archived</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProviderDashboard;
