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
      <div className="min-h-screen bg-gradient-to-b from-[#EEF5FF] via-[#F4F8FC] to-[#FFFFFF] dark:from-[#0B0F19] dark:via-[#0F172A] dark:to-[#0B0F19] flex">
        <Sidebar role="provider" />
        <div className="flex-1 lg:pl-64 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-purple-600 animate-spin" />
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
    <div className="min-h-screen bg-gradient-to-b from-[#EEF5FF] via-[#F4F8FC] to-[#FFFFFF] dark:from-[#0B0F19] dark:via-[#0F172A] dark:to-[#0B0F19] text-slate-900 dark:text-white flex transition-colors duration-200">
      <Sidebar role="provider" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        {/* Top Header */}
        <div className="bg-white/80 dark:bg-[#111827]/80 backdrop-blur-xl border-b border-slate-200/80 dark:border-[#1F2E45] px-6 py-6 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                  Welcome, {user?.name}!
                </h1>
                <StatusBadge status={verificationStatus} />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Category: <strong className="text-purple-600 dark:text-purple-400">{data?.profile?.serviceCategoryName || 'Tradesperson'}</strong> • Professional Provider Workspace
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Link
                to="/provider/verification-status"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 dark:bg-[#151F32] hover:bg-slate-200 dark:hover:bg-[#1e2d48] text-slate-700 dark:text-slate-200 rounded-full text-xs font-semibold border border-slate-200/80 dark:border-[#1F2E45] transition"
              >
                <ShieldCheck className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                Verification Status
              </Link>
              <Link
                to="/provider/services"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-full text-xs font-semibold shadow-apple-sm transition"
              >
                Manage Services
              </Link>
            </div>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-8 space-y-8">
          {actionMessage && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-200 text-xs">
              {actionMessage}
            </div>
          )}

          {/* VERIFICATION BANNER & GATE */}
          {!isVerified && (
            <div
              className={`p-6 rounded-3xl border flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                verificationStatus === 'pending'
                  ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200/80 dark:border-amber-800/40 text-amber-900 dark:text-amber-200'
                  : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200/80 dark:border-rose-900/40 text-rose-900 dark:text-rose-200'
              }`}
            >
              <div className="flex items-start gap-4">
                <div
                  className={`p-3 rounded-2xl flex-shrink-0 ${
                    verificationStatus === 'pending'
                      ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300'
                      : 'bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  <ShieldAlert className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {verificationStatus === 'pending'
                      ? 'Application Pending Administrative Verification'
                      : 'Application Verification Rejected'}
                  </h3>
                  <p className="text-xs opacity-90 mt-1 max-w-2xl leading-relaxed">
                    {verificationStatus === 'pending'
                      ? 'Your service provider credentials are under review by SkillConnect administrators. While pending, you may configure your profile and services, but you CANNOT accept incoming customer bookings until approved.'
                      : `Your application did not pass verification: "${data?.rejectionReason || 'Please upload updated trade credentials.'}". Please update your verification documents.`}
                  </p>
                </div>
              </div>

              <Link
                to="/provider/verification-status"
                className="px-5 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-full text-xs font-semibold hover:opacity-90 transition whitespace-nowrap shadow-apple-sm text-center"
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
              value={`₹${stats.totalEarnings || 0}`}
              subtitle="Net payout total"
              icon={DollarSign}
              color="emerald"
            />
            <StatCard
              title="Average Rating"
              value={`${stats.averageRating} ★`}
              subtitle={`${stats.reviewCount || 0} reviews`}
              icon={Star}
              color="purple"
            />
          </div>

          {/* Incoming Job Requests */}
          <div className="bg-white dark:bg-[#111827] rounded-3xl p-6 sm:p-7 border border-slate-200/80 dark:border-[#1F2E45] shadow-apple-sm">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-[#1F2E45] mb-6">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Recent Booking Requests</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Review client requests and manage appointment schedules</p>
              </div>
              <Link
                to="/provider/bookings"
                className="text-xs font-semibold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1"
              >
                All Bookings <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentRequests.length === 0 ? (
              <div className="text-center py-12 text-slate-400 dark:text-neutral-500">
                <Briefcase className="w-12 h-12 mx-auto mb-3 opacity-40" />
                <p className="text-sm font-semibold text-slate-700 dark:text-neutral-300">No booking requests pending</p>
                <p className="text-xs text-slate-400 dark:text-neutral-500 mt-1">New requests from customers will appear here automatically.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentRequests.map((req) => (
                  <div
                    key={req._id}
                    className="p-5 rounded-2xl border border-slate-200/60 dark:border-neutral-750 bg-slate-50/60 dark:bg-neutral-800/60 hover:bg-slate-100/60 dark:hover:bg-neutral-800 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="font-mono text-xs text-slate-400 dark:text-neutral-500">#{req.bookingNumber}</span>
                        <StatusBadge status={req.status} />
                        <span className="text-xs text-slate-300 dark:text-neutral-600">•</span>
                        <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          Fee: ₹{req.providerAmount || req.totalAmount || 0}
                        </span>
                      </div>

                      <h4 className="text-sm font-semibold text-slate-900 dark:text-white">{req.serviceTitle}</h4>
                      <p className="text-xs text-slate-500 dark:text-neutral-400 mt-0.5">
                        Customer: <strong className="text-slate-700 dark:text-neutral-200">{req.customer?.name}</strong> • Date:{' '}
                        {new Date(req.bookingDate).toLocaleDateString()} at {req.timeSlot}
                      </p>

                      {req.notes && (
                        <p className="text-xs text-slate-500 dark:text-neutral-400 italic mt-2 bg-slate-100 dark:bg-neutral-850 p-2.5 rounded-xl border border-slate-200/40 dark:border-neutral-750">
                          "{req.notes}"
                        </p>
                      )}
                    </div>

                    {/* Booking Response Action Buttons (Uber Lifecycle) */}
                    <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                      {(req.status === 'REQUESTED' || req.status === 'pending') ? (
                        <>
                          <button
                            onClick={() => handleBookingAction(req._id, 'ACCEPTED')}
                            disabled={!isVerified}
                            title={!isVerified ? 'Verification required to accept bookings' : 'Accept Request'}
                            className={`px-4 py-2 rounded-full text-xs font-semibold transition flex items-center gap-1.5 ${
                              isVerified
                                ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-apple-sm'
                                : 'bg-slate-200 dark:bg-neutral-800 text-slate-400 dark:text-neutral-600 cursor-not-allowed'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            Accept Job
                          </button>

                          <button
                            onClick={() => handleBookingAction(req._id, 'REJECTED')}
                            className="px-3.5 py-2 rounded-full text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 transition flex items-center gap-1"
                          >
                            <X className="w-3.5 h-3.5" />
                            Decline
                          </button>
                        </>
                      ) : ['ACCEPTED', 'accepted', 'PROVIDER_ON_THE_WAY', 'ARRIVED'].includes(req.status) ? (
                        <div className="flex flex-wrap items-center gap-2">
                          {(req.status === 'ACCEPTED' || req.status === 'accepted') && (
                            <button
                              onClick={() => handleBookingAction(req._id, 'PROVIDER_ON_THE_WAY')}
                              className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-full text-xs font-semibold shadow-apple-sm transition"
                            >
                              Start Journey
                            </button>
                          )}
                          {req.status === 'PROVIDER_ON_THE_WAY' && (
                            <button
                              onClick={() => handleBookingAction(req._id, 'ARRIVED')}
                              className="px-3.5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-full text-xs font-semibold shadow-apple-sm transition"
                            >
                              Mark Arrived
                            </button>
                          )}
                          <Link
                            to="/provider/bookings"
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-full text-xs font-semibold shadow-apple-sm transition flex items-center gap-1.5"
                          >
                            Enter Customer OTP &rarr;
                          </Link>
                        </div>
                      ) : ['OTP_VERIFIED', 'WORK_STARTED', 'in_progress'].includes(req.status) ? (
                        <button
                          onClick={() => handleBookingAction(req._id, 'WORK_COMPLETED')}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-semibold shadow-apple-sm transition flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Mark Completed
                        </button>
                      ) : ['WORK_COMPLETED', 'CUSTOMER_CONFIRMED', 'PAYMENT_PENDING'].includes(req.status) ? (
                        <span className="text-xs font-semibold text-amber-500">Awaiting Payment</span>
                      ) : ['COMPLETED', 'PAYMENT_SUCCESSFUL', 'completed'].includes(req.status) ? (
                        <span className="text-xs font-semibold text-emerald-500">Settled & Completed</span>
                      ) : (
                        <span className="text-xs font-semibold text-slate-400 dark:text-neutral-500">Archived</span>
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
