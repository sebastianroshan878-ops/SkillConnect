import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import StatusBadge from '../../components/StatusBadge';
import { CalendarCheck, Search, Filter, Loader2, Calendar, MapPin } from 'lucide-react';

const AdminBookings = () => {
  const { token } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchBookings = () => {
    setLoading(true);
    let url = `/api/admin/bookings?`;
    if (statusFilter !== 'all') url += `status=${statusFilter}&`;
    if (search) url += `search=${encodeURIComponent(search)}&`;

    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setBookings(data.bookings || []);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchBookings();
  }, [statusFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchBookings();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      <Sidebar role="admin" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        <div className="bg-slate-900 border-b border-slate-800 px-6 py-6 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-white">Platform Booking Management</h1>
              <p className="text-xs text-slate-400 mt-1">
                Monitor system-wide service appointments, fulfillment statuses, and dispute tracking
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <form onSubmit={handleSearch} className="flex-1 relative">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
              <input
                type="text"
                placeholder="Search booking number, customer, or provider..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </form>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="accepted">Accepted / Active</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-8">
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
            </div>
          ) : bookings.length === 0 ? (
            <div className="text-center py-16 bg-slate-900 rounded-3xl border border-slate-800 p-8">
              <CalendarCheck className="w-12 h-12 text-slate-700 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-300">No Bookings Found</h3>
              <p className="text-xs text-slate-500 mt-1">
                No booking records match the specified query.
              </p>
            </div>
          ) : (
            <div className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
                    <tr>
                      <th className="py-3.5 px-4">Booking Ref</th>
                      <th className="py-3.5 px-4">Service & Trade</th>
                      <th className="py-3.5 px-4">Customer</th>
                      <th className="py-3.5 px-4">Assigned Provider</th>
                      <th className="py-3.5 px-4">Appointment Time</th>
                      <th className="py-3.5 px-4">Billing</th>
                      <th className="py-3.5 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {bookings.map((b) => (
                      <tr key={b._id} className="hover:bg-slate-950/40">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-400">
                          #{b.bookingNumber}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-white">{b.serviceTitle || 'General Service'}</p>
                          <p className="text-[11px] text-slate-500">{b.categoryName || 'Trade'}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-slate-200">{b.customer?.name}</p>
                          <p className="text-[11px] text-slate-500">{b.customer?.email}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-emerald-400">{b.provider?.name}</p>
                          <p className="text-[11px] text-slate-500">{b.provider?.email}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="text-slate-300">
                            {new Date(b.bookingDate).toLocaleDateString()}
                          </p>
                          <p className="text-[11px] text-slate-500">{b.timeSlot}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-white">${b.totalAmount}</p>
                          <p className="text-[11px] text-slate-500 uppercase">{b.paymentStatus}</p>
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={b.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default AdminBookings;
