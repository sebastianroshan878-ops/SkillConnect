import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import Modal from '../../components/Modal';
import {
  Briefcase,
  Search,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Eye,
  Check,
  X,
  Loader2,
  MapPin,
  Star,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  FileText,
  Image as ImageIcon,
  Play,
  Mail,
  Phone,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Plus
} from 'lucide-react';

const AdminProviders = () => {
  const { token } = useAuth();
  const [providers, setProviders] = useState([]);
  const [verificationFilter, setVerificationFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Decision Modal
  const [decisionModalOpen, setDecisionModalOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [decisionStatus, setDecisionStatus] = useState('verified');
  const [rejectionReason, setRejectionReason] = useState('');
  const [submittingDecision, setSubmittingDecision] = useState(false);
  const [actionFeedback, setActionFeedback] = useState('');

  // Inspect Drawer
  const [inspectProvider, setInspectProvider] = useState(null);

  const fetchProviders = () => {
    setLoading(true);
    let url = `/api/admin/providers?`;
    if (verificationFilter !== 'all') url += `verificationStatus=${verificationFilter}&`;
    if (search) url += `search=${encodeURIComponent(search)}&`;

    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setProviders(data.providers || []);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchProviders();
    setCurrentPage(1);
  }, [verificationFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchProviders();
  };

  const openDecisionModal = (provider, status) => {
    setSelectedProvider(provider);
    setDecisionStatus(status);
    setRejectionReason('');
    setDecisionModalOpen(true);
  };

  const handleDecisionSubmit = async (e) => {
    e.preventDefault();
    setSubmittingDecision(true);

    try {
      const res = await fetch(`/api/admin/providers/${selectedProvider._id}/verify`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          status: decisionStatus,
          rejectionReason
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Decision update failed');

      setDecisionModalOpen(false);
      setActionFeedback(`Provider ${selectedProvider.user?.name} status updated to ${decisionStatus}`);
      setTimeout(() => setActionFeedback(''), 4000);
      fetchProviders();
      if (inspectProvider && inspectProvider._id === selectedProvider._id) {
        setInspectProvider({ ...inspectProvider, verificationStatus: decisionStatus });
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmittingDecision(false);
    }
  };

  // KPI Calculations
  const stats = useMemo(() => {
    const total = providers.length;
    const verified = providers.filter((p) => p.verificationStatus === 'verified').length;
    const pending = providers.filter((p) => p.verificationStatus === 'pending' || !p.verificationStatus).length;
    const rejected = providers.filter((p) => p.verificationStatus === 'rejected').length;
    const completedJobs = providers.reduce((acc, p) => acc + (p.completedJobs || p.completedJobsCount || 0), 0);
    const totalEarnings = providers.reduce((acc, p) => acc + (p.totalEarnings || p.earnings || 0), 0);

    return { total, verified, pending, rejected, completedJobs, totalEarnings };
  }, [providers]);

  // Paginated Rows
  const totalPages = Math.ceil(providers.length / itemsPerPage) || 1;
  const paginatedProviders = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return providers.slice(start, start + itemsPerPage);
  }, [providers, currentPage]);

  return (
    <div className="min-h-screen bg-[#F4F6FB] dark:bg-[#0B1120] text-slate-800 dark:text-slate-100 flex transition-colors duration-200">
      <Sidebar role="admin" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        {/* Devze Mart Top Bar & Breadcrumbs */}
        <div className="bg-white dark:bg-[#111C2E] border-b border-slate-200/80 dark:border-[#1F2E45] px-6 py-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-400 dark:text-slate-400 mb-1">
                <span>Members</span>
                <span>/</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">Service Providers</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                Service Provider Governance
              </h1>
            </div>

            <div className="flex items-center gap-3">
              {actionFeedback && (
                <div className="px-3.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-300 text-xs font-semibold animate-pulse">
                  {actionFeedback}
                </div>
              )}
              <button
                type="button"
                onClick={() => alert('Service providers register directly via /register/provider.')}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold text-xs shadow-md shadow-indigo-500/20 flex items-center gap-1.5 transition active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Provider</span>
              </button>
            </div>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-6 space-y-6">
          {/* Devze Mart 6 KPI Gradient Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {/* Card 1: Total Providers */}
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-4 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm relative overflow-hidden group hover:border-indigo-400/50 transition">
              <div className="h-1.5 w-full bg-gradient-to-r from-purple-400 to-indigo-500 absolute top-0 left-0" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Total Registered</span>
                <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Briefcase className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">{stats.total}</p>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Applicant pool</p>
            </div>

            {/* Card 2: KYC Verified */}
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-4 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm relative overflow-hidden group hover:border-emerald-400/50 transition">
              <div className="h-1.5 w-full bg-gradient-to-r from-emerald-400 to-teal-500 absolute top-0 left-0" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">KYC Verified</span>
                <div className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <ShieldCheck className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">{stats.verified}</p>
              <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">Active in search</p>
            </div>

            {/* Card 3: Pending Approval */}
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-4 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm relative overflow-hidden group hover:border-amber-400/50 transition">
              <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 to-orange-500 absolute top-0 left-0" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Pending Review</span>
                <div className="w-6 h-6 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Clock className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">{stats.pending}</p>
              <p className="text-[10px] text-amber-600 font-semibold mt-0.5">Awaiting KYC check</p>
            </div>

            {/* Card 4: Rejected Applicants */}
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-4 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm relative overflow-hidden group hover:border-rose-400/50 transition">
              <div className="h-1.5 w-full bg-gradient-to-r from-rose-400 to-red-500 absolute top-0 left-0" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Rejected / Barred</span>
                <div className="w-6 h-6 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                  <ShieldAlert className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">{stats.rejected}</p>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Declined verification</p>
            </div>

            {/* Card 5: Completed Jobs */}
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-4 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm relative overflow-hidden group hover:border-cyan-400/50 transition">
              <div className="h-1.5 w-full bg-gradient-to-r from-cyan-400 to-blue-500 absolute top-0 left-0" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Completed Jobs</span>
                <div className="w-6 h-6 rounded-lg bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">{stats.completedJobs}</p>
              <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">Fulfilled bookings</p>
            </div>

            {/* Card 6: Provider Payouts */}
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-4 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm relative overflow-hidden group hover:border-indigo-400/50 transition">
              <div className="h-1.5 w-full bg-gradient-to-r from-indigo-500 to-violet-600 absolute top-0 left-0" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Total Disbursed</span>
                <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Star className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">₹{stats.totalEarnings}</p>
              <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">Net provider take</p>
            </div>
          </div>

          {/* Devze Mart Search & Filter Bar */}
          <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-4 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
            <form onSubmit={handleSearch} className="w-full sm:w-80 relative">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search provider, category, trade..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition"
              />
            </form>

            <div className="w-full sm:w-auto flex items-center gap-2.5 justify-end">
              <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#0B1120] text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-[#1F2E45]">
                {providers.length} Providers
              </span>

              <select
                value={verificationFilter}
                onChange={(e) => setVerificationFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending Approvals</option>
                <option value="verified">Verified Only</option>
                <option value="rejected">Rejected Only</option>
              </select>
            </div>
          </div>

          {/* Devze Mart Modern Data Table */}
          <div className="bg-white dark:bg-[#111C2E] rounded-2xl border border-slate-200/80 dark:border-[#1F2E45] shadow-sm overflow-hidden">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-24">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mb-2" />
                <p className="text-xs text-slate-400">Loading verified service providers...</p>
              </div>
            ) : paginatedProviders.length === 0 ? (
              <div className="text-center py-20 px-6">
                <Briefcase className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">No Providers Found</h3>
                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                  No service providers match the current filter in the MongoDB database.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAFBFD] dark:bg-[#0E1726] text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[11px] font-semibold border-b border-slate-200/80 dark:border-[#1F2E45]">
                    <tr>
                      <th className="py-3.5 px-4 w-12 text-center">#</th>
                      <th className="py-3.5 px-4">Provider Details</th>
                      <th className="py-3.5 px-4">Category & Trade</th>
                      <th className="py-3.5 px-4">Location</th>
                      <th className="py-3.5 px-4">KYC Status</th>
                      <th className="py-3.5 px-4">Rating</th>
                      <th className="py-3.5 px-4">Completed Jobs</th>
                      <th className="py-3.5 px-4">Earnings</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#1F2E45]/80 text-slate-700 dark:text-slate-300">
                    {paginatedProviders.map((p, idx) => {
                      const userObj = p.user || {};
                      const displayId = p.providerId || `#${p._id.toString().slice(-4).toUpperCase()}`;
                      const isVerified = p.verificationStatus === 'verified';
                      const isRejected = p.verificationStatus === 'rejected';
                      const isPending = !isVerified && !isRejected;

                      return (
                        <tr
                          key={p._id}
                          className="hover:bg-slate-50/80 dark:hover:bg-[#15233D]/60 transition cursor-pointer"
                          onClick={() => setInspectProvider(p)}
                        >
                          {/* Column 1: ID */}
                          <td className="py-3 px-4 text-center text-slate-400 font-mono text-[11px]">
                            {displayId}
                          </td>

                          {/* Column 2: Provider Details */}
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-600 text-white font-bold flex items-center justify-center text-xs flex-shrink-0 shadow-sm overflow-hidden">
                                {userObj.avatar ? (
                                  <img src={userObj.avatar} alt={userObj.name} className="w-full h-full object-cover" />
                                ) : (
                                  userObj.name?.charAt(0).toUpperCase() || 'P'
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 dark:text-white truncate">
                                  {userObj.name || 'Unnamed Provider'}
                                </p>
                                <p className="text-[11px] text-slate-400 truncate">{userObj.email}</p>
                              </div>
                            </div>
                          </td>

                          {/* Column 3: Category */}
                          <td className="py-3 px-4">
                            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border border-purple-200/60 dark:border-purple-900/40">
                              {p.primaryCategory?.name || 'General Trade'}
                            </span>
                          </td>

                          {/* Column 4: Location */}
                          <td className="py-3 px-4 text-slate-500 dark:text-slate-400 text-[11px]">
                            <div className="flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-400" />
                              <span>{p.serviceLocation?.city || userObj.address?.city || 'Kannur'}</span>
                            </div>
                          </td>

                          {/* Column 5: KYC Status */}
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                                isVerified
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/60'
                                  : isRejected
                                  ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/60'
                                  : 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200/60'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isVerified ? 'bg-emerald-500' : isRejected ? 'bg-rose-500' : 'bg-amber-500'
                                }`}
                              />
                              {isVerified ? 'Verified' : isRejected ? 'Rejected' : 'Pending'}
                            </span>
                          </td>

                          {/* Column 6: Rating */}
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1 font-semibold text-slate-900 dark:text-white">
                              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                              <span>{p.ratings?.average ? p.ratings.average.toFixed(1) : '5.0'}</span>
                              <span className="text-[10px] text-slate-400">({p.ratings?.count || 1})</span>
                            </div>
                          </td>

                          {/* Column 7: Completed Jobs */}
                          <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                            {p.completedJobs || p.completedJobsCount || 0} jobs
                          </td>

                          {/* Column 8: Earnings */}
                          <td className="py-3 px-4 font-semibold text-indigo-600 dark:text-indigo-400">
                            ₹{p.totalEarnings || p.earnings || 0}
                          </td>

                          {/* Column 9: Actions */}
                          <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setInspectProvider(p)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-[#0B1120] transition"
                                title="Inspect Complete Portfolio & Documents"
                              >
                                <ArrowRight className="w-4 h-4" />
                              </button>

                              {!isVerified && (
                                <button
                                  type="button"
                                  onClick={() => openDecisionModal(p, 'verified')}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] transition flex items-center gap-1 shadow-sm"
                                  title="Approve Provider"
                                >
                                  <Check className="w-3 h-3" /> Approve
                                </button>
                              )}

                              {!isRejected && (
                                <button
                                  type="button"
                                  onClick={() => openDecisionModal(p, 'rejected')}
                                  className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 font-semibold text-[11px] transition flex items-center gap-1"
                                  title="Reject Application"
                                >
                                  <X className="w-3 h-3" /> Reject
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Bar */}
            {totalPages > 1 && (
              <div className="p-4 border-t border-slate-200/80 dark:border-[#1F2E45] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[#1F2E45] hover:bg-slate-100 dark:hover:bg-[#0B1120] disabled:opacity-40 transition flex items-center gap-1 font-semibold"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Previous
                </button>

                <div className="flex items-center gap-1.5">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setCurrentPage(num)}
                      className={`w-7 h-7 rounded-lg text-xs font-bold transition ${
                        currentPage === num
                          ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-sm'
                          : 'hover:bg-slate-100 dark:hover:bg-[#0B1120] text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-[#1F2E45] hover:bg-slate-100 dark:hover:bg-[#0B1120] disabled:opacity-40 transition flex items-center gap-1 font-semibold"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Slide-Over Drawer for Provider Profile Inspection */}
        {inspectProvider && (
          <div className="fixed inset-0 z-50 overflow-hidden flex justify-end bg-black/40 backdrop-blur-sm transition-opacity">
            <div className="w-full max-w-lg bg-white dark:bg-[#111C2E] shadow-2xl h-full flex flex-col p-6 overflow-y-auto border-l border-slate-200 dark:border-[#1F2E45]">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-[#1F2E45]">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                    Provider Dossier & KYC
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    {inspectProvider.providerId || `#${inspectProvider._id.slice(-4)}`}
                  </span>
                </div>
                <button
                  onClick={() => setInspectProvider(null)}
                  className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-[#0B1120] text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Header */}
              <div className="pt-6 pb-4 text-center">
                <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-600 text-white font-bold text-xl flex items-center justify-center mx-auto mb-3 shadow-md">
                  {inspectProvider.user?.name?.charAt(0).toUpperCase() || 'P'}
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {inspectProvider.user?.name}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {inspectProvider.primaryCategory?.name || 'General Trade Specialist'}
                </p>
                <div className="mt-2 flex items-center justify-center gap-2">
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-600">
                    {inspectProvider.verificationStatus?.toUpperCase() || 'PENDING'}
                  </span>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    ₹{inspectProvider.serviceCharges?.amount || 500} / {inspectProvider.serviceCharges?.unit || 'visit'}
                  </span>
                </div>
              </div>

              {/* Bio & Description */}
              <div className="mt-4 p-4 rounded-2xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200/60 dark:border-[#1F2E45] text-xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Professional Bio
                </span>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {inspectProvider.bio || inspectProvider.description || 'Verified local trade professional offering certified on-site service.'}
                </p>
              </div>

              {/* Skills Tags */}
              {Array.isArray(inspectProvider.skills) && inspectProvider.skills.length > 0 && (
                <div className="mt-4">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                    Verified Competencies & Skills
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {inspectProvider.skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-semibold"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Portfolio Showcase (Work Photos & Videos) */}
              <div className="mt-5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  Portfolio Gallery ({inspectProvider.portfolio?.length || 0} items)
                </span>
                {Array.isArray(inspectProvider.portfolio) && inspectProvider.portfolio.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    {inspectProvider.portfolio.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl overflow-hidden border border-slate-200 dark:border-[#1F2E45] bg-slate-100 dark:bg-[#0B1120] group relative"
                      >
                        {item.type === 'video' ? (
                          <div className="h-28 w-full bg-slate-900 flex items-center justify-center relative">
                            <video src={item.url} className="h-full w-full object-cover" />
                            <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                              <Play className="w-6 h-6 text-white" />
                            </div>
                          </div>
                        ) : (
                          <img
                            src={item.url || item.imageUrl}
                            alt={item.title || 'Work'}
                            className="h-28 w-full object-cover"
                          />
                        )}
                        <div className="p-2 text-[11px] font-semibold text-slate-700 dark:text-slate-300 truncate">
                          {item.title || `Work Sample #${idx + 1}`}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">No portfolio media uploaded yet.</p>
                )}
              </div>

              {/* Administrative Verification Actions */}
              <div className="mt-auto pt-6 border-t border-slate-100 dark:border-[#1F2E45] flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => openDecisionModal(inspectProvider, 'verified')}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20"
                >
                  <Check className="w-4 h-4" /> Approve & Verify
                </button>

                <button
                  type="button"
                  onClick={() => openDecisionModal(inspectProvider, 'rejected')}
                  className="flex-1 py-2.5 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 font-semibold text-xs transition flex items-center justify-center gap-1.5"
                >
                  <X className="w-4 h-4" /> Reject Applicant
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Verification Decision Modal */}
        <Modal
          isOpen={decisionModalOpen}
          onClose={() => setDecisionModalOpen(false)}
          title={decisionStatus === 'verified' ? 'Approve Service Provider' : 'Reject Application'}
        >
          <form onSubmit={handleDecisionSubmit} className="space-y-4 text-xs">
            <p className="text-slate-600 dark:text-slate-300">
              You are updating <strong>{selectedProvider?.user?.name}</strong>'s verification status to{' '}
              <strong className="uppercase text-indigo-600">{decisionStatus}</strong>.
            </p>

            {decisionStatus === 'rejected' && (
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Rejection Reason (Visible to Provider) *
                </label>
                <textarea
                  required
                  rows="3"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Explain why the credentials or documents did not pass verification..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-slate-900 dark:text-white"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDecisionModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-[#1F2E45] font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingDecision}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold flex items-center gap-1.5"
              >
                {submittingDecision ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm Decision'}
              </button>
            </div>
          </form>
        </Modal>
      </main>
    </div>
  );
};

export default AdminProviders;
