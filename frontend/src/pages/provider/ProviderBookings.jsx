import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import {
  CalendarCheck,
  Check,
  X,
  CheckCircle2,
  Clock,
  MapPin,
  Calendar,
  Loader2,
  AlertCircle,
  ShieldCheck,
  KeyRound,
  Navigation,
  Radio
} from 'lucide-react';

const ProviderBookings = () => {
  const { token, isVerifiedProvider } = useAuth();
  const location = useLocation();

  // Determine initial filter based on route
  const resolveRouteFilter = (pathname) => {
    if (pathname.includes('active-jobs')) return 'active';
    if (pathname.includes('completed-jobs')) return 'completed';
    return 'all';
  };

  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState(() => resolveRouteFilter(location.pathname));
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState('');
  const [gpsStatus, setGpsStatus] = useState(''); // '', 'active', 'denied', 'unsupported'

  // Inline OTP inputs per booking ID
  const [inlineOtps, setInlineOtps] = useState({});
  const [inlineOtpErrors, setInlineOtpErrors] = useState({});
  const [inlineOtpLoading, setInlineOtpLoading] = useState({});

  // OTP Verification Modal
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [otpType, setOtpType] = useState('arrival'); // 'arrival' or 'completion'
  const [selectedBookingForOtp, setSelectedBookingForOtp] = useState(null);
  const [otpInput, setOtpInput] = useState('');
  const [otpSubmitting, setOtpSubmitting] = useState(false);
  const [otpError, setOtpError] = useState('');

  const lastGpsSentRef = useRef(0);

  useEffect(() => {
    setFilter(resolveRouteFilter(location.pathname));
  }, [location.pathname]);

  const fetchBookings = (silent = false) => {
    if (!silent) setLoading(true);
    const url = `/api/provider/bookings${filter !== 'all' ? `?status=${filter}` : ''}`;
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setBookings(data.bookings || []);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (!silent) setLoading(false);
      });
  };

  useEffect(() => {
    fetchBookings();
  }, [filter]);

  // Real-time Browser GPS Broadcaster while provider has active PROVIDER_ON_THE_WAY booking(s)
  useEffect(() => {
    const onTheWayBookings = bookings.filter((b) => b.status === 'PROVIDER_ON_THE_WAY');
    if (onTheWayBookings.length === 0) {
      setGpsStatus('');
      return;
    }

    if (!navigator.geolocation) {
      setGpsStatus('unsupported');
      return;
    }

    const sendCoords = (pos) => {
      const now = Date.now();
      if (now - lastGpsSentRef.current < 4500) return;
      lastGpsSentRef.current = now;
      setGpsStatus('active');

      const { latitude, longitude, heading } = pos.coords;
      onTheWayBookings.forEach((b) => {
        fetch(`/api/provider/bookings/${b._id}/location`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            latitude,
            longitude,
            heading: heading || 0
          })
        }).catch(() => {});
      });
    };

    const watchId = navigator.geolocation.watchPosition(
      sendCoords,
      () => setGpsStatus('denied'),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [bookings.map((b) => `${b._id}:${b.status}`).join(','), token]);

  const openOtpModal = (booking, type = 'arrival') => {
    setSelectedBookingForOtp(booking);
    setOtpType(type);
    setOtpInput('');
    setOtpError('');
    setOtpModalOpen(true);
  };

  const handleInlineVerifyOtp = async (bookingId) => {
    const code = (inlineOtps[bookingId] || '').trim();
    if (code.length !== 6) {
      setInlineOtpErrors((prev) => ({
        ...prev,
        [bookingId]: 'Enter the 6-digit OTP code shown on the customer\'s screen.'
      }));
      return;
    }

    setInlineOtpLoading((prev) => ({ ...prev, [bookingId]: true }));
    setInlineOtpErrors((prev) => ({ ...prev, [bookingId]: '' }));
    setActionMessage('');

    try {
      const res = await fetch(`/api/provider/bookings/${bookingId}/verify-service-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ otp: code, serviceOtp: code })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'OTP verification failed');

      setInlineOtps((prev) => ({ ...prev, [bookingId]: '' }));
      setActionMessage(data.message || 'Customer OTP verified! Work has started.');
      fetchBookings(true);
    } catch (err) {
      setInlineOtpErrors((prev) => ({ ...prev, [bookingId]: err.message }));
    } finally {
      setInlineOtpLoading((prev) => ({ ...prev, [bookingId]: false }));
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otpInput || otpInput.trim().length !== 6) {
      setOtpError('Please enter the 6-digit OTP code provided by the customer.');
      return;
    }
    setOtpSubmitting(true);
    setOtpError('');

    try {
      const endpoint = otpType === 'arrival'
        ? `/api/provider/bookings/${selectedBookingForOtp._id}/verify-service-otp`
        : `/api/provider/bookings/${selectedBookingForOtp._id}/complete-with-otp`;

      const payload = {
        otp: otpInput.trim(),
        serviceOtp: otpInput.trim(),
        completionOtp: otpInput.trim()
      };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'OTP verification failed');

      setOtpModalOpen(false);
      setActionMessage(data.message || 'OTP verified successfully!');
      fetchBookings(true);
    } catch (err) {
      setOtpError(err.message);
    } finally {
      setOtpSubmitting(false);
    }
  };

  const getCurrentGpsOnce = () =>
    new Promise((resolve) => {
      if (!navigator.geolocation) return resolve(null);
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 3500 }
      );
    });

  const handleUpdateStatus = async (bookingId, status) => {
    setActionMessage('');
    try {
      const bodyPayload = { status };
      if (status === 'PROVIDER_ON_THE_WAY') {
        const coords = await getCurrentGpsOnce();
        if (coords) {
          bodyPayload.latitude = coords.latitude;
          bodyPayload.longitude = coords.longitude;
        }
      }

      const res = await fetch(`/api/provider/bookings/${bookingId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(bodyPayload)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Action failed');
      }
      setActionMessage(`Booking updated to ${status.replace(/_/g, ' ')}.`);
      fetchBookings(true);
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
                        Total Amount: ₹{b.totalAmount}
                      </span>
                      {b.isServiceOtpVerified && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-950/60 text-blue-400 border border-blue-800">
                          <ShieldCheck className="w-3 h-3" /> Arrival Verified
                        </span>
                      )}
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

                    {/* Dedicated Inline OTP Verification Box for Accepted / On-The-Way / Arrived Bookings */}
                    {['ACCEPTED', 'PROVIDER_ON_THE_WAY', 'ARRIVED', 'accepted'].includes(b.status) && !b.isServiceOtpVerified && (
                      <div className="mt-4 p-4 rounded-2xl bg-blue-950/35 border border-blue-500/40 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-blue-300 flex items-center gap-1.5">
                            <KeyRound className="w-4 h-4 text-blue-400" />
                            Customer Arrival OTP Verification
                          </span>
                          {b.status === 'PROVIDER_ON_THE_WAY' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                              <Radio className="w-3 h-3 animate-pulse" />
                              {gpsStatus === 'active'
                                ? 'Live GPS Sharing Active'
                                : gpsStatus === 'denied'
                                ? 'Enable Browser GPS'
                                : 'En Route'}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-300">
                          Ask the customer for the 6-digit arrival OTP shown on their booking screen, enter it below, and verify to begin work.
                        </p>
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                          <input
                            type="text"
                            maxLength={6}
                            value={inlineOtps[b._id] || ''}
                            onChange={(e) => {
                              const val = e.target.value.replace(/\D/g, '');
                              setInlineOtps((prev) => ({ ...prev, [b._id]: val }));
                            }}
                            placeholder="Enter 6-digit OTP"
                            className="px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-900 text-white text-sm font-mono tracking-widest text-center sm:w-44 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <button
                            type="button"
                            disabled={inlineOtpLoading[b._id] || (inlineOtps[b._id] || '').length !== 6}
                            onClick={() => handleInlineVerifyOtp(b._id)}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow"
                          >
                            {inlineOtpLoading[b._id] ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <>
                                <ShieldCheck className="w-3.5 h-3.5" />
                                Verify OTP & Start Service
                              </>
                            )}
                          </button>
                        </div>
                        {inlineOtpErrors[b._id] && (
                          <div className="text-xs text-rose-300 flex items-center gap-1.5 pt-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{inlineOtpErrors[b._id]}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 13-State Uber Workflow Actions */}
                  <div className="flex flex-col sm:flex-row items-end gap-2 flex-shrink-0">
                    {(b.status === 'REQUESTED' || b.status === 'pending') && (
                      <>
                        <button
                          onClick={() => handleUpdateStatus(b._id, 'ACCEPTED')}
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
                          onClick={() => handleUpdateStatus(b._id, 'REJECTED')}
                          className="px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 transition flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" />
                          Decline
                        </button>
                      </>
                    )}

                    {b.status === 'ACCEPTED' && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => handleUpdateStatus(b._id, 'PROVIDER_ON_THE_WAY')}
                          className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          Start Journey (On The Way)
                        </button>
                        <button
                          onClick={() => openOtpModal(b, 'arrival')}
                          className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-blue-400 border border-blue-500/30 rounded-xl text-xs font-semibold transition flex items-center gap-1.5"
                          title="Verify arrival code directly"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          Enter OTP
                        </button>
                      </div>
                    )}

                    {b.status === 'PROVIDER_ON_THE_WAY' && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => handleUpdateStatus(b._id, 'ARRIVED')}
                          className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          I Have Arrived at Location
                        </button>
                        <button
                          onClick={() => openOtpModal(b, 'arrival')}
                          className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-blue-400 border border-blue-500/30 rounded-xl text-xs font-semibold transition flex items-center gap-1.5"
                          title="Verify arrival code directly"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          Enter OTP
                        </button>
                      </div>
                    )}

                    {b.status === 'ARRIVED' && (
                      <button
                        onClick={() => openOtpModal(b, 'arrival')}
                        className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-lg shadow-blue-500/30 animate-pulse"
                      >
                        <KeyRound className="w-4 h-4" />
                        Enter Customer's 6-Digit OTP
                      </button>
                    )}

                    {(b.status === 'OTP_VERIFIED' || b.status === 'WORK_STARTED' || b.status === 'in_progress') && (
                      <button
                        onClick={() => handleUpdateStatus(b._id, 'WORK_COMPLETED')}
                        className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark Work as Completed
                      </button>
                    )}

                    {b.status === 'WORK_COMPLETED' && (
                      <span className="text-xs font-semibold text-amber-400 bg-amber-950/40 px-3 py-1.5 rounded-xl border border-amber-800 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        Awaiting Customer Confirmation & Payment (₹{b.providerAmount || 500})
                      </span>
                    )}

                    {(b.status === 'CUSTOMER_CONFIRMED' || b.status === 'PAYMENT_PENDING') && (
                      <span className="text-xs font-semibold text-blue-400 bg-blue-950/40 px-3 py-1.5 rounded-xl border border-blue-800 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        Customer Confirmed • Settling ₹{b.providerAmount || 500}
                      </span>
                    )}

                    {(b.status === 'COMPLETED' || b.status === 'completed' || b.status === 'PAYMENT_SUCCESSFUL') && (
                      <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> Fulfilled & Settled (₹{b.providerAmount || 500})
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* OTP Verification Modal */}
      <Modal
        isOpen={otpModalOpen}
        onClose={() => setOtpModalOpen(false)}
        title={otpType === 'arrival' ? 'Verify Customer Arrival Code' : 'Verify Completion Code'}
      >
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <p className="text-xs text-slate-400">
            {otpType === 'arrival'
              ? 'Ask the customer for their 6-digit Arrival Verification Code displayed on their booking screen to confirm you have arrived at the location.'
              : 'Enter the customer Completion OTP or confirm job completion to safely record the payment.'}
          </p>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              6-Digit Security Code
            </label>
            <input
              type="text"
              maxLength={6}
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
              placeholder="123456"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-900 text-white text-lg font-mono tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
              required
            />
          </div>

          {otpError && (
            <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-900 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{otpError}</span>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setOtpModalOpen(false)}
              className="px-4 py-2 border border-slate-700 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={otpSubmitting || otpInput.length !== 6}
              className="px-5 py-2 bg-[#0071E3] hover:bg-[#0077ED] disabled:opacity-50 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            >
              {otpSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Validate Code'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ProviderBookings;

