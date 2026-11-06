import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import StatusBadge from '../../components/StatusBadge';
import {
  CalendarCheck,
  Check,
  X,
  CheckCircle2,
  Clock,
  MapPin,
  Calendar,
  Loader2,
  AlertCircle
} from 'lucide-react';

const ProviderBookings = () => {
  const { token, isVerifiedProvider } = useAuth();
  const location = useLocation();

  // Determine initial filter based on route
  let initialFilter = 'all';
  if (location.pathname.includes('active-jobs')) initialFilter = 'active';
  if (location.pathname.includes('completed-jobs')) initialFilter = 'completed';

  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState(initialFilter);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState('');

  const fetchBookings = () => {
    setLoading(true);
    const url = `/api/provider/bookings${filter !== 'all' ? `?status=${filter}` : ''}`;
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
  }, [filter]);

  const handleUpdateStatus = async (bookingId, status) => {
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
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Action failed');
      }
      setActionMessage(`Booking updated to ${status}.`);
      fetchBookings();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex">
      <Sidebar role="provider" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        <div className="bg-slate-950 border-b border-slate-800 px-6 py-6 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-white">Booking Management</h1>
              <p className="text-xs text-slate-400 mt-1">
                Manage incoming requests, active job progress, and completion records
              </p>
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: 'All Jobs' },
                { id: 'pending', label: 'Pending Requests' },
                { id: 'active', label: 'Active Jobs' },
                { id: 'completed', label: 'Completed' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                    filter === tab.id
                      ? 'bg-emerald-600 text-white shadow'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-8 space-y-6">
          {actionMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
              {actionMessage}
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
            </div>
          ) : bookings.length === 0 ? (
            <div className="text-center py-16 bg-slate-950 rounded-3xl border border-slate-800 p-8">
              <CalendarCheck className="w-12 h-12 text-slate-700 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-300">No Bookings Found</h3>
              <p className="text-xs text-slate-500 mt-1">
                There are no service bookings matching the '{filter}' view.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map((b) => (
                <div
                  key={b._id}
                  className="bg-slate-950 rounded-2xl p-6 border border-slate-800 shadow-sm hover:border-slate-700 transition flex flex-col md:flex-row md:items-center justify-between gap-6"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="font-mono text-xs text-slate-500">#{b.bookingNumber}</span>
                      <StatusBadge status={b.status} />
                      <span className="text-xs text-slate-600">•</span>
                      <span className="text-xs font-semibold text-emerald-400">
                        Total Amount: ${b.totalAmount}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-white">{b.serviceTitle}</h3>
                    <p className="text-xs text-slate-300 mt-1">
                      Customer: <strong className="text-white">{b.customer?.name}</strong> •{' '}
                      Phone: <span className="text-slate-400">{b.customer?.phone || 'On File'}</span>
                    </p>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 mt-2">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        {new Date(b.bookingDate).toLocaleDateString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        {b.timeSlot}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-500" />
                        {b.serviceAddress?.city || 'Local Customer Address'}
                      </span>
                    </div>

                    {b.notes && (
                      <p className="text-xs text-slate-400 italic mt-3 bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                        Client instructions: "{b.notes}"
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {b.status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleUpdateStatus(b._id, 'accepted')}
                          disabled={!isVerifiedProvider}
                          title={!isVerifiedProvider ? 'Account must be verified to accept bookings' : ''}
                          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                            isVerifiedProvider
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          Accept Booking
                        </button>

                        <button
                          onClick={() => handleUpdateStatus(b._id, 'rejected')}
                          className="px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 transition flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" />
                          Decline
                        </button>
                      </>
                    )}

                    {b.status === 'accepted' && (
                      <button
                        onClick={() => handleUpdateStatus(b._id, 'completed')}
                        className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark as Completed
                      </button>
                    )}

                    {b.status === 'completed' && (
                      <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> Fulfilled & Paid
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default ProviderBookings;
