import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import Modal from '../../components/Modal';
import {
  CalendarCheck,
  Search,
  Filter,
  Loader2,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  AlertCircle,
  XCircle,
  ArrowRight,
  Eye,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  FileText,
  Image as ImageIcon,
  User,
  Briefcase,
  X,
  CreditCard
} from 'lucide-react';

const AdminBookings = () => {
  const { token } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Inspect Drawer
  const [inspectBooking, setInspectBooking] = useState(null);

  const fetchBookings = () => {
    setLoading(true);
    let url = `/api/admin/bookings?`;
    if (statusFilter !== 'all') url += `status=${statusFilter}&`;
    if (search) url += `search=${encodeURIComponent(search)}&`;

    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setBookings(data.bookings || []);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBookings();
    setCurrentPage(1);
  }, [statusFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchBookings();
  };

  // KPIs
  const stats = useMemo(() => {
    const total = bookings.length;
    const completed = bookings.filter((b) => b.status === 'completed').length;
    const active = bookings.filter((b) => b.status === 'accepted' || b.status === 'in_progress').length;
    const pending = bookings.filter((b) => b.status === 'pending').length;
    const cancelled = bookings.filter((b) => b.status === 'cancelled' || b.status === 'rejected').length;
    const totalGMV = bookings.reduce((acc, b) => acc + (b.totalAmount || b.pricing?.finalAmount || 0), 0);

    return { total, completed, active, pending, cancelled, totalGMV };
  }, [bookings]);

  // Paginated Rows
  const totalPages = Math.ceil(bookings.length / itemsPerPage) || 1;
  const paginatedBookings = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return bookings.slice(start, start + itemsPerPage);
  }, [bookings, currentPage]);

  return (
    <div className="min-h-screen bg-[#F4F6FB] dark:bg-[#0B1120] text-slate-800 dark:text-slate-100 flex transition-colors duration-200">
      <Sidebar role="admin" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        {/* Devze Mart Top Bar */}
        <div className="bg-white dark:bg-[#111C2E] border-b border-slate-200/80 dark:border-[#1F2E45] px-6 py-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <span>Operations</span>
                <span>/</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">Bookings & Orders</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                Marketplace Booking Management
              </h1>
            </div>

            <span className="text-xs font-semibold px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-[#0B1120] text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-[#1F2E45] self-start sm:self-auto">
              {bookings.length} Total Platform Orders
            </span>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-6 space-y-6">
          {/* Devze Mart 5 KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {/* Card 1: Total */}
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-4 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm relative overflow-hidden">
              <div className="h-1.5 w-full bg-gradient-to-r from-purple-400 to-indigo-500 absolute top-0 left-0" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Total Bookings</span>
                <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <CalendarCheck className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">{stats.total}</p>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Platform volume</p>
            </div>

            {/* Card 2: Active / In Progress */}
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-4 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm relative overflow-hidden">
              <div className="h-1.5 w-full bg-gradient-to-r from-blue-400 to-cyan-500 absolute top-0 left-0" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Active Jobs</span>
                <div className="w-6 h-6 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Clock className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">{stats.active}</p>
              <p className="text-[10px] text-blue-600 font-semibold mt-0.5">Under fulfillment</p>
            </div>

            {/* Card 3: Completed */}
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-4 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm relative overflow-hidden">
              <div className="h-1.5 w-full bg-gradient-to-r from-emerald-400 to-teal-500 absolute top-0 left-0" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Completed</span>
                <div className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">{stats.completed}</p>
              <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">Successfully finished</p>
            </div>

            {/* Card 4: Cancelled */}
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-4 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm relative overflow-hidden">
              <div className="h-1.5 w-full bg-gradient-to-r from-rose-400 to-red-500 absolute top-0 left-0" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Cancelled / Denied</span>
                <div className="w-6 h-6 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                  <XCircle className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">{stats.cancelled}</p>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Dropped orders</p>
            </div>

            {/* Card 5: Total GMV */}
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-4 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm relative overflow-hidden">
              <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 to-orange-500 absolute top-0 left-0" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Total GMV</span>
                <div className="w-6 h-6 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <CreditCard className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="text-xl font-extrabold text-slate-900 dark:text-white">₹{stats.totalGMV}</p>
              <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">Gross order value</p>
            </div>
          </div>

          {/* Devze Mart Search & Filter Bar */}
          <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-4 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
            <form onSubmit={handleSearch} className="w-full sm:w-80 relative">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search booking #, customer, or provider..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition"
              />
            </form>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 w-full sm:w-auto"
            >
              <option value="all">All Order Statuses</option>
              <option value="pending">Pending</option>
              <option value="accepted">Accepted</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {/* Devze Mart Data Table */}
          <div className="bg-white dark:bg-[#111C2E] rounded-2xl border border-slate-200/80 dark:border-[#1F2E45] shadow-sm overflow-hidden">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-24">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mb-2" />
                <p className="text-xs text-slate-400">Loading booking records...</p>
              </div>
            ) : paginatedBookings.length === 0 ? (
              <div className="text-center py-20 px-6">
                <CalendarCheck className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">No Bookings Found</h3>
                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                  No booking appointments match your search criteria.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAFBFD] dark:bg-[#0E1726] text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[11px] font-semibold border-b border-slate-200/80 dark:border-[#1F2E45]">
                    <tr>
                      <th className="py-3.5 px-4">Booking Ref</th>
                      <th className="py-3.5 px-4">Customer</th>
                      <th className="py-3.5 px-4">Provider</th>
                      <th className="py-3.5 px-4">Service & Trade</th>
                      <th className="py-3.5 px-4">Schedule</th>
                      <th className="py-3.5 px-4">Uber-Style Breakdown</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4">Payment</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#1F2E45]/80 text-slate-700 dark:text-slate-300">
                    {paginatedBookings.map((b) => {
                      const customerName = b.customer?.name || 'Customer';
                      const providerName = b.provider?.user?.name || b.provider?.name || 'Provider';
                      const totalBill = b.totalAmount || b.pricing?.finalAmount || 530;
                      const platformFee = b.platformFee || 30;
                      const providerAmount = b.providerAmount || (totalBill - platformFee);

                      return (
                        <tr
                          key={b._id}
                          className="hover:bg-slate-50/80 dark:hover:bg-[#15233D]/60 transition cursor-pointer"
                          onClick={() => setInspectBooking(b)}
                        >
                          <td className="py-3.5 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400 text-[11px]">
                            #{b.bookingNumber || b._id.slice(-6).toUpperCase()}
                          </td>

                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-slate-900 dark:text-white">{customerName}</p>
                            <p className="text-[10px] text-slate-400">{b.customer?.phone || b.customer?.email}</p>
                          </td>

                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-purple-600 dark:text-purple-400">{providerName}</p>
                            <p className="text-[10px] text-slate-400">
                              {b.provider?.primaryCategory?.name || 'Trade Pro'}
                            </p>
                          </td>

                          <td className="py-3.5 px-4">
                            <p className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[140px]">
                              {b.service?.title || 'Service Booking'}
                            </p>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap text-slate-500">
                            <div className="flex items-center gap-1 text-[11px]">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              <span>{b.scheduledDate ? new Date(b.scheduledDate).toLocaleDateString() : 'Today'}</span>
                            </div>
                            <div className="text-[10px] text-slate-400">{b.timeSlot || '10:00 AM'}</div>
                          </td>

                          {/* Uber-Style Breakdown */}
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900 dark:text-white">₹{totalBill}</div>
                            <div className="text-[10px] text-slate-400">
                              ₹{providerAmount} + <span className="text-emerald-600">₹{platformFee} fee</span>
                            </div>
                          </td>

                          {/* Order Status */}
                          <td className="py-3.5 px-4">
                            <span
                              className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                                b.status === 'completed'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : b.status === 'accepted' || b.status === 'in_progress'
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                  : b.status === 'cancelled'
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {b.status ? b.status.toUpperCase() : 'PENDING'}
                            </span>
                          </td>

                          {/* Payment Status */}
                          <td className="py-3.5 px-4">
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                                b.paymentStatus === 'paid'
                                  ? 'bg-emerald-50 text-emerald-600'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {b.paymentStatus ? b.paymentStatus.toUpperCase() : 'PENDING'}
                            </span>
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => setInspectBooking(b)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-[#0B1120] transition"
                              title="Inspect Booking Details"
                            >
                              <ArrowRight className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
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

        {/* Slide-Over Drawer for Booking Details */}
        {inspectBooking && (
          <div className="fixed inset-0 z-50 overflow-hidden flex justify-end bg-black/40 backdrop-blur-sm transition-opacity">
            <div className="w-full max-w-md bg-white dark:bg-[#111C2E] shadow-2xl h-full flex flex-col p-6 overflow-y-auto border-l border-slate-200 dark:border-[#1F2E45]">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-[#1F2E45]">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                    Booking Dossier
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    #{inspectBooking.bookingNumber || inspectBooking._id.slice(-6)}
                  </span>
                </div>
                <button
                  onClick={() => setInspectBooking(null)}
                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Order Summary */}
              <div className="pt-5 space-y-4 text-xs">
                <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/60 dark:border-indigo-800/40">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-950 dark:text-indigo-200 block mb-1">
                    Uber-Style Fee Split
                  </span>
                  <div className="flex justify-between items-center py-1">
                    <span className="text-slate-600 dark:text-slate-300">Service Provider Charge:</span>
                    <span className="font-bold">₹{inspectBooking.providerAmount || 500}</span>
                  </div>
                  <div className="flex justify-between items-center py-1">
                    <span className="text-slate-600 dark:text-slate-300">SkillConnect Platform Fee:</span>
                    <span className="font-bold text-emerald-600">+₹{inspectBooking.platformFee || 30}</span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-indigo-200/60 text-sm font-extrabold text-indigo-950 dark:text-white">
                    <span>Total Customer Payment:</span>
                    <span>₹{inspectBooking.totalAmount || 530}</span>
                  </div>
                </div>

                {/* Customer Work Requirement */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200/60 dark:border-[#1F2E45]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Customer Requirement Description
                  </span>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    {inspectBooking.workRequirement || inspectBooking.notes || 'Standard on-site trade service requirement.'}
                  </p>
                </div>

                {/* Reference Images */}
                {Array.isArray(inspectBooking.referenceImages) && inspectBooking.referenceImages.length > 0 && (
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                      Reference Photos Attached ({inspectBooking.referenceImages.length})
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {inspectBooking.referenceImages.map((img, idx) => (
                        <img
                          key={idx}
                          src={img.url || img}
                          alt="Work Reference"
                          className="h-24 w-full object-cover rounded-xl border border-slate-200"
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Parties Involved */}
                <div className="space-y-2">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200/60 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Customer</span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {inspectBooking.customer?.name}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500 font-mono">
                      {inspectBooking.customer?.phone || 'No phone'}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200/60 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Provider</span>
                      <span className="font-semibold text-purple-600">
                        {inspectBooking.provider?.user?.name || inspectBooking.provider?.name}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500">
                      {inspectBooking.provider?.primaryCategory?.name || 'General Trade'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminBookings;
