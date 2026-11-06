import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import {
  Users,
  User,
  Briefcase,
  ShieldCheck,
  Clock,
  CalendarCheck,
  CreditCard,
  DollarSign,
  TrendingUp,
  AlertCircle,
  Loader2,
  ArrowRight,
  ShieldAlert,
  Check,
  X
} from 'lucide-react';

const AdminDashboard = () => {
  const { user, token } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionFeedback, setActionFeedback] = useState('');

  const fetchDashboardData = () => {
    fetch('/api/admin/dashboard-stats', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setData(json);
        else setError(json.message);
      })
      .catch((err) => setError('Failed to retrieve administrator metrics'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDashboardData();
  }, [token]);

  const handleQuickVerify = async (providerId, status) => {
    try {
      const res = await fetch(`/api/admin/providers/${providerId}/verify`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.message || 'Verification update failed');
      setActionFeedback(`Provider marked as ${status}`);
      fetchDashboardData();
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex">
        <Sidebar role="admin" />
        <div className="flex-1 lg:pl-64 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
        </div>
      </div>
    );
  }

  const stats = data?.stats || {};
  const monthlyRegistrations = data?.monthlyRegistrations || [];
  const categoryStats = data?.categoryStats || [];
  const recentRegistrations = data?.recentRegistrations || [];
  const recentBookings = data?.recentBookings || [];
  const pendingVerifications = data?.pendingVerifications || [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      <Sidebar role="admin" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        {/* Top Header */}
        <div className="bg-slate-900 border-b border-slate-800 px-6 py-6 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold text-white">Administrator Suite</h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-brand-500/20 text-brand-400 border border-brand-500/30">
                  Full Authority
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Real-Time Platform Governance, Analytics & Verification Queue
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Link
                to="/admin/verifications"
                className="px-4 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
              >
                <Clock className="w-4 h-4" />
                {stats.pendingProviderApprovals || 0} Approvals Pending
              </Link>
              <Link
                to="/admin/reports"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow transition flex items-center gap-1.5"
              >
                <TrendingUp className="w-4 h-4" />
                Export Reports
              </Link>
            </div>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-8 space-y-8">
          {actionFeedback && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
              {actionFeedback}
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              <span>{error}</span>
            </div>
          )}

          {/* 12 DATABASE KPI CARDS */}
          <div>
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
              Real-Time Platform Metrics
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              <StatCard
                title="Total Users"
                value={stats.totalRegisteredUsers || 0}
                subtitle="All accounts"
                icon={Users}
                color="indigo"
              />
              <StatCard
                title="Total Customers"
                value={stats.totalCustomers || 0}
                subtitle="Verified clients"
                icon={User}
                color="blue"
              />
              <StatCard
                title="Service Providers"
                value={stats.totalServiceProviders || 0}
                subtitle="All applicant trades"
                icon={Briefcase}
                color="purple"
              />
              <StatCard
                title="Verified Providers"
                value={stats.verifiedProviders || 0}
                subtitle="Active on marketplace"
                icon={ShieldCheck}
                color="emerald"
              />

              <StatCard
                title="Pending Approvals"
                value={stats.pendingProviderApprovals || 0}
                subtitle="Requires admin action"
                icon={Clock}
                color="amber"
              />
              <StatCard
                title="Rejected Providers"
                value={stats.rejectedProviders || 0}
                subtitle="Denied applications"
                icon={ShieldAlert}
                color="rose"
              />
              <StatCard
                title="Total Bookings"
                value={stats.totalBookings || 0}
                subtitle="System-wide volume"
                icon={CalendarCheck}
                color="indigo"
              />
              <StatCard
                title="Completed Jobs"
                value={stats.completedBookings || 0}
                subtitle="Successfully closed"
                icon={CalendarCheck}
                color="emerald"
              />

              <StatCard
                title="Pending Bookings"
                value={stats.pendingBookings || 0}
                subtitle="In scheduling queue"
                icon={Clock}
                color="amber"
              />
              <StatCard
                title="Cancelled Bookings"
                value={stats.cancelledBookings || 0}
                subtitle="Discontinued requests"
                icon={X}
                color="rose"
              />
              <StatCard
                title="Payment Volume"
                value={`$${stats.totalVolume || 0}`}
                subtitle={`${stats.paymentTransactions || 0} transactions`}
                icon={CreditCard}
                color="blue"
              />
              <StatCard
                title="Platform Revenue"
                value={`$${stats.platformRevenue || 0}`}
                subtitle="Net commission (10%)"
                icon={DollarSign}
                color="emerald"
              />
            </div>
          </div>

          {/* Analytics Visualizations: Monthly Growth & Category Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Monthly Registration & Bookings Trend */}
            <div className="bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-800 shadow-sm">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
                <div>
                  <h3 className="text-base font-bold text-white">Monthly Growth Trends</h3>
                  <p className="text-xs text-slate-400">User signups vs booking volume</p>
                </div>
                <TrendingUp className="w-5 h-5 text-indigo-400" />
              </div>

              <div className="space-y-4">
                {monthlyRegistrations.map((m, idx) => (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-300">{m.month}</span>
                      <span className="text-slate-400">
                        {m.users} users • {m.bookings} bookings
                      </span>
                    </div>
                    {/* Visual Bar Graph */}
                    <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden flex">
                      <div
                        style={{ width: `${Math.min(100, m.users * 2)}%` }}
                        className="bg-indigo-500 h-full"
                        title="Users"
                      ></div>
                      <div
                        style={{ width: `${Math.min(100, m.bookings * 1.5)}%` }}
                        className="bg-emerald-500 h-full"
                        title="Bookings"
                      ></div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-6 mt-6 pt-4 border-t border-slate-800 text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-indigo-500 rounded"></div>
                  <span className="text-slate-400">User Registrations</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-emerald-500 rounded"></div>
                  <span className="text-slate-400">Service Bookings</span>
                </div>
              </div>
            </div>

            {/* Category Analytics */}
            <div className="bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-800 shadow-sm">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
                <div>
                  <h3 className="text-base font-bold text-white">Service Category Distribution</h3>
                  <p className="text-xs text-slate-400">Bookings and registered providers by trade</p>
                </div>
                <Link
                  to="/admin/categories"
                  className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                >
                  Manage <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="space-y-4">
                {categoryStats.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">No categories defined yet.</p>
                ) : (
                  categoryStats.map((cat) => (
                    <div
                      key={cat.id}
                      className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between"
                    >
                      <div>
                        <h4 className="text-xs font-bold text-white">{cat.name}</h4>
                        <p className="text-[11px] text-slate-500">
                          {cat.providerCount} Active Providers
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-extrabold text-indigo-400">
                          {cat.bookingsCount} Bookings
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Pending Verifications Queue Card */}
          <div className="bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-800 shadow-sm">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
              <div>
                <h3 className="text-base font-bold text-white">
                  Pending Provider Verification Queue ({pendingVerifications.length})
                </h3>
                <p className="text-xs text-slate-400">
                  Inspect credentials and grant platform booking privileges
                </p>
              </div>
              <Link
                to="/admin/verifications"
                className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1"
              >
                View Full Queue &rarr;
              </Link>
            </div>

            {pendingVerifications.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2 opacity-80" />
                <p className="text-xs font-semibold text-slate-400">No pending verification requests</p>
                <p className="text-[11px] text-slate-600 mt-0.5">All provider applicants are reviewed.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingVerifications.map((p) => (
                  <div
                    key={p._id}
                    className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-amber-500/10 text-amber-400 font-bold flex items-center justify-center text-xs">
                        {p.user?.name?.charAt(0) || 'P'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-white">{p.user?.name}</h4>
                          <StatusBadge status="pending" />
                        </div>
                        <p className="text-[11px] text-slate-400">
                          {p.user?.email} • Category: {p.serviceCategoryName} • Applied:{' '}
                          {new Date(p.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleQuickVerify(p._id, 'verified')}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => handleQuickVerify(p._id, 'rejected')}
                        className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-xl text-xs font-semibold transition flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Registrations & Recent Bookings (2 Cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Recent Registrations */}
            <div className="bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-800 shadow-sm">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
                <div>
                  <h3 className="text-base font-bold text-white">Recent Registrations</h3>
                  <p className="text-xs text-slate-400">New user signups across all roles</p>
                </div>
                <Link
                  to="/admin/users"
                  className="text-xs font-bold text-indigo-400 hover:text-indigo-300"
                >
                  All Users &rarr;
                </Link>
              </div>

              <div className="space-y-3">
                {recentRegistrations.map((u) => (
                  <div
                    key={u._id}
                    className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-xs font-bold text-white">{u.name}</p>
                      <p className="text-[11px] text-slate-400">{u.email}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={u.role} />
                      <StatusBadge status={u.status} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Bookings */}
            <div className="bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-800 shadow-sm">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
                <div>
                  <h3 className="text-base font-bold text-white">Recent Service Bookings</h3>
                  <p className="text-xs text-slate-400">Live booking activity on the platform</p>
                </div>
                <Link
                  to="/admin/bookings"
                  className="text-xs font-bold text-indigo-400 hover:text-indigo-300"
                >
                  All Bookings &rarr;
                </Link>
              </div>

              <div className="space-y-3">
                {recentBookings.map((b) => (
                  <div
                    key={b._id}
                    className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-slate-500">#{b.bookingNumber}</span>
                        <StatusBadge status={b.status} />
                      </div>
                      <p className="text-xs font-bold text-white mt-0.5">{b.serviceTitle}</p>
                      <p className="text-[11px] text-slate-400">
                        {b.customer?.name} &rarr; {b.provider?.name}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-emerald-400">${b.totalAmount}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;
