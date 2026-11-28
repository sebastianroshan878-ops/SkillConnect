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
  const [demoStats, setDemoStats] = useState(null);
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

    fetch('/api/admin/demo-data', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setDemoStats(json.summary || json.stats);
      })
      .catch(() => {});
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
      <div className="min-h-screen bg-[#F4F6FB] dark:bg-[#0B1120] flex">
        <Sidebar role="admin" />
        <div className="flex-1 lg:pl-64 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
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
    <div className="min-h-screen bg-[#F4F6FB] dark:bg-[#0B1120] text-slate-800 dark:text-slate-100 flex transition-colors duration-200">
      <Sidebar role="admin" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        {/* Top Header */}
        <div className="bg-white dark:bg-[#111C2E] border-b border-slate-200/80 dark:border-[#1F2E45] px-6 py-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <span>Overview</span>
                <span>/</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">System Dashboard</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                SkillConnect Executive Control Panel
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <Link
                to="/admin/verifications"
                className="px-3.5 py-2 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/50 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 shadow-sm"
              >
                <Clock className="w-3.5 h-3.5" />
                {stats.pendingProviderApprovals || 0} Pending Approvals
              </Link>
              <Link
                to="/admin/reports"
                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-indigo-500/20 transition flex items-center gap-1.5"
              >
                <TrendingUp className="w-3.5 h-3.5" />
                Revenue Analytics
              </Link>
            </div>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-8 space-y-8">
          {actionFeedback && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-200 text-xs">
              {actionFeedback}
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Demo Data Separation Strip */}
          {demoStats && (
            <div className="p-4 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-[#1F2E45] shadow-apple-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-500 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white">Demo Data Separation Protocol</h3>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                      Isolated
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Demo accounts and records are tagged with <code className="text-blue-500 font-mono">isDemo: true</code> to keep live production analytics clean.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <div className="text-right">
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Demo Users</span>
                  <strong className="text-slate-800 dark:text-slate-200">
                    {demoStats.users?.demo ?? demoStats.demoUsers ?? 0} / {demoStats.users?.total ?? demoStats.totalUsers ?? 0}
                  </strong>
                </div>
                <div className="text-right">
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Demo Bookings</span>
                  <strong className="text-slate-800 dark:text-slate-200">
                    {demoStats.bookings?.demo ?? demoStats.demoBookings ?? 0} / {demoStats.bookings?.total ?? demoStats.totalBookings ?? 0}
                  </strong>
                </div>
                <div className="text-right">
                  <span className="text-slate-400 text-[10px] uppercase font-bold block">Demo Services</span>
                  <strong className="text-slate-800 dark:text-slate-200">
                    {demoStats.services?.demo ?? demoStats.demoServices ?? 0} / {demoStats.services?.total ?? demoStats.totalServices ?? 0}
                  </strong>
                </div>
              </div>
            </div>
          )}

          {/* 12 DATABASE KPI CARDS */}
          <div>
            <h2 className="text-xs font-semibold text-slate-500 dark:text-neutral-400 uppercase tracking-wider mb-4">
              Real-Time Platform Key Performance Indicators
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
            <div className="bg-white dark:bg-neutral-900 rounded-3xl p-6 sm:p-7 border border-slate-200/80 dark:border-neutral-800 shadow-apple-sm">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-neutral-800 mb-6">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">Monthly Growth Trends</h3>
                  <p className="text-xs text-slate-500 dark:text-neutral-400">User signups vs booking volume</p>
                </div>
                <TrendingUp className="w-5 h-5 text-[#0071E3]" />
              </div>

              <div className="space-y-4">
                {monthlyRegistrations.length === 0 ? (
                  <p className="text-xs text-slate-400 dark:text-neutral-500 text-center py-4">No monthly trends recorded yet.</p>
                ) : (
                  monthlyRegistrations.map((m, idx) => {
                    const users = Number(m?.users) || 0;
                    const bookings = Number(m?.bookings) || 0;
                    return (
                      <div key={idx} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700 dark:text-neutral-300">{m?.month || 'Month'}</span>
                          <span className="text-slate-400 dark:text-neutral-500">
                            {users} users • {bookings} bookings
                          </span>
                        </div>
                        {/* Visual Bar Graph */}
                        <div className="w-full h-2.5 bg-slate-100 dark:bg-neutral-800 rounded-full overflow-hidden flex">
                          <div
                            style={{ width: `${Math.min(100, Math.max(users * 2, 4))}%` }}
                            className="bg-[#0071E3] h-full"
                            title="Users"
                          ></div>
                          <div
                            style={{ width: `${Math.min(100, Math.max(bookings * 1.5, 4))}%` }}
                            className="bg-emerald-500 h-full"
                            title="Bookings"
                          ></div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="flex items-center gap-6 mt-6 pt-4 border-t border-slate-100 dark:border-neutral-800 text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 bg-[#0071E3] rounded-full"></div>
                  <span className="text-slate-500 dark:text-neutral-400">User Registrations</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full"></div>
                  <span className="text-slate-500 dark:text-neutral-400">Service Bookings</span>
                </div>
              </div>
            </div>

            {/* Category Analytics */}
            <div className="bg-white dark:bg-neutral-900 rounded-3xl p-6 sm:p-7 border border-slate-200/80 dark:border-neutral-800 shadow-apple-sm">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-neutral-800 mb-6">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">Service Category Distribution</h3>
                  <p className="text-xs text-slate-500 dark:text-neutral-400">Bookings and registered providers by trade</p>
                </div>
                <Link
                  to="/admin/categories"
                  className="text-xs font-semibold text-[#0071E3] hover:text-[#0077ED] flex items-center gap-1"
                >
                  Manage <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="space-y-3">
                {categoryStats.length === 0 ? (
                  <p className="text-xs text-slate-400 dark:text-neutral-500 text-center py-6">No categories defined yet.</p>
                ) : (
                  categoryStats.map((cat, idx) => (
                    <div
                      key={cat.id || cat._id || idx}
                      className="p-3.5 bg-slate-50/60 dark:bg-neutral-800/60 rounded-2xl border border-slate-200/60 dark:border-neutral-750 flex items-center justify-between"
                    >
                      <div>
                        <h4 className="text-xs font-semibold text-slate-900 dark:text-white">{cat.name || 'Category'}</h4>
                        <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                          {cat.providerCount || 0} Active Providers
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-bold text-[#0071E3] dark:text-blue-400">
                          {cat.bookingsCount || 0} Bookings
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Pending Verifications Queue Card */}
          <div className="bg-white dark:bg-neutral-900 rounded-3xl p-6 sm:p-7 border border-slate-200/80 dark:border-neutral-800 shadow-apple-sm">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-neutral-800 mb-6">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Pending Provider Verification Queue ({pendingVerifications.length})
                </h3>
                <p className="text-xs text-slate-500 dark:text-neutral-400">
                  Inspect credentials and grant platform booking privileges
                </p>
              </div>
              <Link
                to="/admin/verifications"
                className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1"
              >
                View Full Queue &rarr;
              </Link>
            </div>

            {pendingVerifications.length === 0 ? (
              <div className="text-center py-8 text-slate-400 dark:text-neutral-500">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2 opacity-80" />
                <p className="text-xs font-semibold text-slate-700 dark:text-neutral-300">No pending verification requests</p>
                <p className="text-[11px] text-slate-400 dark:text-neutral-500 mt-0.5">All provider applicants are reviewed.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingVerifications.map((p) => (
                  <div
                    key={p._id}
                    className="p-4 rounded-2xl bg-slate-50/60 dark:bg-neutral-800/60 border border-slate-200/60 dark:border-neutral-750 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold flex items-center justify-center text-xs">
                        {p.user?.name?.charAt(0) || 'P'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-semibold text-slate-900 dark:text-white">{p.user?.name}</h4>
                          <StatusBadge status="pending" />
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                          {p.user?.email} • Category: {p.serviceCategoryName} • Applied:{' '}
                          {new Date(p.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleQuickVerify(p._id, 'verified')}
                        className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-semibold transition flex items-center gap-1 shadow-apple-sm"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => handleQuickVerify(p._id, 'rejected')}
                        className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50 rounded-full text-xs font-medium transition flex items-center gap-1"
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
            <div className="bg-white dark:bg-neutral-900 rounded-3xl p-6 sm:p-7 border border-slate-200/80 dark:border-neutral-800 shadow-apple-sm">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-neutral-800 mb-6">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">Recent Registrations</h3>
                  <p className="text-xs text-slate-500 dark:text-neutral-400">New user signups across all roles</p>
                </div>
                <Link
                  to="/admin/users"
                  className="text-xs font-semibold text-[#0071E3] hover:text-[#0077ED]"
                >
                  All Users &rarr;
                </Link>
              </div>

              <div className="space-y-3">
                {recentRegistrations.length === 0 ? (
                  <p className="text-xs text-slate-400 dark:text-neutral-500 text-center py-6">No recent registrations found.</p>
                ) : (
                  recentRegistrations.map((u, idx) => (
                    <div
                      key={u._id || idx}
                      className="p-3 bg-slate-50/60 dark:bg-neutral-800/60 rounded-2xl border border-slate-200/60 dark:border-neutral-750 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">{u.name || 'User'}</p>
                        <p className="text-[11px] text-slate-500 dark:text-neutral-400">{u.email}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={u.role || 'customer'} />
                        <StatusBadge status={u.status || 'active'} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Recent Bookings */}
            <div className="bg-white dark:bg-neutral-900 rounded-3xl p-6 sm:p-7 border border-slate-200/80 dark:border-neutral-800 shadow-apple-sm">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-neutral-800 mb-6">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">Recent Service Bookings</h3>
                  <p className="text-xs text-slate-500 dark:text-neutral-400">Live booking activity on the platform</p>
                </div>
                <Link
                  to="/admin/bookings"
                  className="text-xs font-semibold text-[#0071E3] hover:text-[#0077ED]"
                >
                  All Bookings &rarr;
                </Link>
              </div>

              <div className="space-y-3">
                {recentBookings.length === 0 ? (
                  <p className="text-xs text-slate-400 dark:text-neutral-500 text-center py-6">No recent service bookings recorded.</p>
                ) : (
                  recentBookings.map((b, idx) => (
                    <div
                      key={b._id || idx}
                      className="p-3 bg-slate-50/60 dark:bg-neutral-800/60 rounded-2xl border border-slate-200/60 dark:border-neutral-750 flex items-center justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] text-slate-400 dark:text-neutral-500">#{b.bookingNumber || String(b._id || '').slice(-6)}</span>
                          <StatusBadge status={b.status || 'pending'} />
                        </div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white mt-0.5">{b.serviceTitle || 'Service'}</p>
                        <p className="text-[11px] text-slate-500 dark:text-neutral-400">
                          {b.customer?.name || 'Customer'} &rarr; {b.provider?.name || 'Provider'}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">₹{b.totalAmount || 0}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;
