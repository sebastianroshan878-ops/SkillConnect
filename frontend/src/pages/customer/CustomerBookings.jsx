import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import TrustBadges from '../../components/TrustBadges';
import EmergencyAssistanceModal from '../../components/EmergencyAssistanceModal';
import LiveTrackingMap from '../../components/LiveTrackingMap';
import {
  CalendarCheck,
  Clock,
  CheckCircle2,
  XCircle,
  Star,
  AlertCircle,
  Loader2,
  Calendar,
  MessageSquare,
  ShieldCheck,
  ShieldAlert,
  CreditCard,
  QrCode,
  Receipt,
  Printer,
  Sparkles,
  Smartphone,
  Landmark,
  Copy,
  MapPin,
  Navigation
} from 'lucide-react';

const CustomerBookings = () => {
  const { token } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  // Safety Modal
  const [safetyModalOpen, setSafetyModalOpen] = useState(false);
  const [safetyBooking, setSafetyBooking] = useState(null);

  // Live Tracking Map Modal
  const [trackingModalOpen, setTrackingModalOpen] = useState(false);
  const [trackingBooking, setTrackingBooking] = useState(null);

  // Cancel Modal
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  // Review Modal
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState('');

  // Demo Payment Modal State
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [payingBooking, setPayingBooking] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('DEMO_UPI');
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState('');

  // Receipt Modal State
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [loadingReceipt, setLoadingReceipt] = useState(false);

  const openPaymentModal = (booking) => {
    setPayingBooking(booking);
    setPaymentError('');
    setSimulateFailure(false);
    setPaymentMethod('DEMO_UPI');
    setPaymentModalOpen(true);
  };

  const handleProcessDemoPayment = async (e) => {
    if (e) e.preventDefault();
    if (!payingBooking) return;
    setProcessingPayment(true);
    setPaymentError('');

    try {
      const res = await fetch('/api/payments/process-demo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          bookingId: payingBooking._id,
          paymentMethod,
          simulateFailure
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Payment simulation failed');
      }

      // Success
      setPaymentModalOpen(false);
      setActiveReceipt(data.receipt);
      setReceiptModalOpen(true);
      fetchBookings();
    } catch (err) {
      setPaymentError(err.message);
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleViewReceipt = async (booking) => {
    setLoadingReceipt(true);
    try {
      const res = await fetch(`/api/payments/booking/${booking._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok || !data.payment) {
        throw new Error('Receipt not available yet.');
      }
      const p = data.payment;
      setActiveReceipt({
        receiptNumber: p.receiptNumber || `REC-2026-${p._id.slice(-6)}`,
        transactionId: p.transactionId,
        paidAt: p.createdAt,
        isDemo: p.isDemo,
        status: p.status.toUpperCase(),
        customer: {
          name: p.customer?.name || 'Customer',
          email: p.customer?.email,
          phone: p.customer?.phone
        },
        provider: {
          name: p.provider?.name || 'Verified Provider',
          email: p.provider?.email,
          vendorId: p.easySplitDetails?.vendorId || `CF_VND_${p.provider?._id?.slice(-8)}`
        },
        booking: {
          bookingId: booking._id,
          bookingNumber: booking.bookingNumber,
          serviceTitle: booking.serviceTitle,
          bookingDate: booking.bookingDate,
          timeSlot: booking.timeSlot
        },
        breakdown: {
          serviceCharge: p.providerPayout || (p.amount - (p.platformFee || 30)),
          platformFee: p.platformFee || 30,
          totalAmount: p.amount,
          currency: 'INR'
        },
        paymentMethod: p.paymentMethod
      });
      setReceiptModalOpen(true);
    } catch (err) {
      alert(err.message);
    } finally {
      setLoadingReceipt(false);
    }
  };

  const fetchBookings = (silent = false) => {
    if (!silent) setLoading(true);
    const url = `/api/customer/bookings${statusFilter !== 'all' ? `?status=${statusFilter}` : ''}`;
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
  }, [statusFilter]);

  // Real-time background booking status sync when active bookings exist & tab is visible
  useEffect(() => {
    const hasActive = bookings.some((b) =>
      ['REQUESTED', 'ACCEPTED', 'PROVIDER_ON_THE_WAY', 'ARRIVED', 'OTP_VERIFIED', 'WORK_STARTED', 'WORK_COMPLETED', 'CUSTOMER_CONFIRMED', 'PAYMENT_PENDING', 'pending', 'accepted', 'in_progress'].includes(b.status)
    );
    if (!hasActive) return;

    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchBookings(true);
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [bookings.length, statusFilter, token]);

  const handleCancelSubmit = async (e) => {
    e.preventDefault();
    setCancelling(true);

    try {
      const res = await fetch(`/api/customer/bookings/${selectedBooking._id}/cancel`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ reason: cancelReason })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to cancel booking');

      setCancelModalOpen(false);
      fetchBookings();
    } catch (err) {
      alert(err.message);
    } finally {
      setCancelling(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    setReviewFeedback('');

    try {
      const res = await fetch('/api/customer/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          bookingId: selectedBooking._id,
          providerId: selectedBooking.provider?._id,
          rating: reviewRating,
          comment: reviewComment
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to submit review');

      setReviewFeedback('Review submitted successfully! Thank you.');
      setTimeout(() => {
        setReviewModalOpen(false);
        setReviewComment('');
      }, 1500);
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleConfirmCompletion = async (bookingId) => {
    if (!window.confirm('Are you sure you want to confirm that this service has been completed to your satisfaction?')) return;
    try {
      const res = await fetch(`/api/customer/bookings/${bookingId}/confirm-completion`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to confirm completion');
      fetchBookings();
      if (data.booking) {
        openPaymentModal(data.booking);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-white flex transition-colors duration-200">
      <Sidebar role="customer" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        {/* Top Header */}
        <div className="bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-[#1F2E45] px-6 py-6 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">My Service Bookings</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Track appointments, view statuses, arrival verification codes, and rate completed work
              </p>
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap gap-2">
              {['all', 'pending', 'accepted', 'completed', 'cancelled'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition ${
                    statusFilter === st
                      ? 'bg-[#0071E3] text-white shadow-apple-sm'
                      : 'bg-slate-100 dark:bg-[#151F32] text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bookings List */}
        <div className="px-6 sm:px-8 pt-8">
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 text-[#0071E3] animate-spin" />
            </div>
          ) : bookings.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-[#111827] rounded-3xl border border-slate-200/80 dark:border-[#1F2E45] p-8 shadow-apple-sm">
              <CalendarCheck className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800 dark:text-white">No Bookings Found</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                You have no bookings matching the selected status filter.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map((b) => (
                <div
                  key={b._id}
                  className="bg-white dark:bg-[#111827] rounded-3xl p-6 border border-slate-200/80 dark:border-[#1F2E45] shadow-apple-sm hover:shadow-apple-md transition flex flex-col md:flex-row md:items-center justify-between gap-6"
                >
                  <div className="flex items-start gap-4 flex-1">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#0071E3] to-[#2997FF] text-white flex items-center justify-center font-bold text-base flex-shrink-0 shadow-apple-sm">
                      {b.provider?.name?.charAt(0) || 'P'}
                    </div>

                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-mono text-xs text-slate-400 dark:text-slate-500">#{b.bookingNumber}</span>
                        <StatusBadge status={b.status} />
                        <span className="text-xs text-slate-400">•</span>
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Payment: <strong className="uppercase text-emerald-600 dark:text-emerald-400">{b.paymentStatus}</strong>
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-slate-900 dark:text-white">{b.serviceTitle}</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        Provider: <span className="font-semibold text-slate-800 dark:text-white">{b.provider?.name}</span> ({b.provider?.phone || 'Contact available upon booking'})
                      </p>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 mt-2">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          {new Date(b.bookingDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {b.timeSlot}
                        </span>
                        <span>Amount: <strong className="text-slate-900 dark:text-white">₹{b.totalAmount}</strong></span>
                      </div>

                      {/* Arrival OTP Display for Customer */}
                      {(b.serviceOtp || b.startOtp?.plainCode) &&
                        ['ACCEPTED', 'PROVIDER_ON_THE_WAY', 'ARRIVED', 'accepted'].includes(b.status) && (
                        <div className="mt-3 p-4 rounded-2xl bg-blue-50/95 dark:bg-blue-950/50 border-2 border-blue-400 dark:border-blue-600 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
                          <div>
                            <div className="flex items-center gap-1.5 text-xs font-bold text-[#0071E3] dark:text-[#2997FF]">
                              <ShieldCheck className="w-4 h-4" />
                              <span>Share this OTP with your provider upon arrival</span>
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                              Keep this private. Give this 6-digit code to your service provider ONLY when they arrive at your door to start work.
                            </p>
                          </div>
                          <div className="flex items-center gap-2 self-start sm:self-auto">
                            <div className="px-4 py-2 bg-white dark:bg-[#151F32] rounded-xl border border-blue-400 dark:border-blue-500 font-mono text-2xl font-black tracking-widest text-[#0071E3] dark:text-[#2997FF] shadow-apple-sm text-center">
                              {b.startOtp?.plainCode || b.serviceOtp}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(b.startOtp?.plainCode || b.serviceOtp);
                                alert('Verification OTP copied to clipboard!');
                              }}
                              className="px-3 py-2 bg-blue-100 hover:bg-blue-200 dark:bg-blue-900/60 dark:hover:bg-blue-800 text-blue-700 dark:text-blue-200 rounded-xl text-xs font-bold transition flex items-center gap-1"
                              title="Copy OTP"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              Copy
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Live Tracking / Arrival Indicator */}
                      {b.status === 'PROVIDER_ON_THE_WAY' && (
                        <div className="mt-2.5 p-3 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 flex items-center justify-between text-xs text-purple-900 dark:text-purple-200 animate-pulse">
                          <span className="font-bold flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-purple-600 animate-ping"></span>
                            Provider is On The Way (Live Tracking Active)
                          </span>
                          <span className="font-extrabold text-purple-700 dark:text-purple-300">
                            ETA: ~{b.providerLocation?.etaMinutes || 12} mins
                          </span>
                        </div>
                      )}

                      {b.status === 'ARRIVED' && (
                        <div className="mt-2.5 p-3 rounded-2xl bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800 flex items-center gap-2 text-xs text-cyan-900 dark:text-cyan-200 font-bold">
                          <CheckCircle2 className="w-4 h-4 text-cyan-600" />
                          <span>Provider has arrived at your address! Share your 6-digit code above to begin.</span>
                        </div>
                      )}

                      {(b.status === 'OTP_VERIFIED' || b.status === 'WORK_STARTED' || b.status === 'in_progress') && (
                        <div className="mt-2.5 p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 flex items-center gap-2 text-xs text-indigo-900 dark:text-indigo-200 font-bold">
                          <Clock className="w-4 h-4 text-indigo-600 animate-spin" />
                          <span>Code verified! Service work is currently in progress.</span>
                        </div>
                      )}

                      {b.status === 'WORK_COMPLETED' && (
                        <div className="mt-2.5 p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-between text-xs text-amber-900 dark:text-amber-200">
                          <span className="font-bold">Provider finished work! Please inspect and confirm completion.</span>
                        </div>
                      )}

                      {b.notes && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 italic mt-2 bg-slate-50 dark:bg-[#151F32] p-2.5 rounded-xl border border-slate-100 dark:border-[#1F2E45]">
                          Note: "{b.notes}"
                        </p>
                      )}

                      {b.cancellationReason && (
                        <p className="text-xs text-rose-600 dark:text-rose-400 mt-2">
                          Cancellation reason: {b.cancellationReason}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions for 13-State Lifecycle */}
                  <div className="flex md:flex-col items-end gap-2.5 flex-shrink-0">
                    {['ACCEPTED', 'PROVIDER_ON_THE_WAY', 'ARRIVED', 'WORK_STARTED', 'accepted'].includes(b.status) && (
                      <button
                        type="button"
                        onClick={() => {
                          setTrackingBooking(b);
                          setTrackingModalOpen(true);
                        }}
                        className="px-3.5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-md"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        Track Provider Live
                      </button>
                    )}

                    {['ACCEPTED', 'PROVIDER_ON_THE_WAY', 'ARRIVED', 'OTP_VERIFIED', 'WORK_STARTED', 'in_progress'].includes(b.status) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSafetyBooking(b);
                          setSafetyModalOpen(true);
                        }}
                        className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-apple-sm"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Safety & SOS
                      </button>
                    )}

                    {b.status === 'WORK_COMPLETED' && (
                      <button
                        type="button"
                        onClick={() => handleConfirmCompletion(b._id)}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-apple-sm active:scale-95 animate-pulse"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Confirm Work Completed
                      </button>
                    )}

                    {['CUSTOMER_CONFIRMED', 'PAYMENT_PENDING'].includes(b.status) && (
                      <button
                        type="button"
                        onClick={() => openPaymentModal(b)}
                        className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-md active:scale-95 animate-pulse"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        Pay via Demo QR (₹{b.totalAmount || 530})
                      </button>
                    )}

                    {(b.status === 'COMPLETED' || b.status === 'completed' || b.status === 'PAYMENT_SUCCESSFUL') && (
                      <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2">
                        {b.paymentStatus !== 'paid' ? (
                          <button
                            type="button"
                            onClick={() => openPaymentModal(b)}
                            className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-md active:scale-95 animate-pulse"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            Pay Now (₹{b.totalAmount || 530})
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleViewReceipt(b)}
                            disabled={loadingReceipt}
                            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 border border-emerald-200 dark:border-emerald-800"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            View Receipt
                          </button>
                        )}

                        <button
                          onClick={() => {
                            setSelectedBooking(b);
                            setReviewFeedback('');
                            setReviewModalOpen(true);
                          }}
                          className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-apple-sm"
                        >
                          <Star className="w-3.5 h-3.5 fill-current" />
                          Review
                        </button>
                      </div>
                    )}

                    {['REQUESTED', 'pending', 'accepted', 'ACCEPTED'].includes(b.status) && (
                      <button
                        onClick={() => {
                          setSelectedBooking(b);
                          setCancelReason('');
                          setCancelModalOpen(true);
                        }}
                        className="px-3.5 py-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 rounded-xl text-xs font-semibold transition"
                      >
                        Cancel Booking
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Cancel Modal */}
      <Modal
        isOpen={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        title="Cancel Service Booking"
      >
        <form onSubmit={handleCancelSubmit} className="space-y-4">
          <p className="text-xs text-slate-600">
            Are you sure you want to cancel booking #{selectedBooking?.bookingNumber}? Please state a reason:
          </p>
          <textarea
            required
            rows="3"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Reason for cancellation..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-600"
          ></textarea>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCancelModalOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Keep Booking
            </button>
            <button
              type="submit"
              disabled={cancelling}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            >
              {cancelling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Confirm Cancellation'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Review Modal */}
      <Modal
        isOpen={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        title="Review & Rate Provider"
      >
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          <div>
            <p className="text-xs text-slate-600 mb-2">
              How was your service experience with <strong>{selectedBooking?.provider?.name}</strong>?
            </p>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setReviewRating(star)}
                  className="p-1 focus:outline-none"
                >
                  <Star
                    className={`w-7 h-7 ${
                      star <= reviewRating
                        ? 'text-amber-500 fill-amber-500'
                        : 'text-slate-200 hover:text-amber-300'
                    }`}
                  />
                </button>
              ))}
              <span className="text-sm font-bold text-slate-700 ml-2">{reviewRating} / 5 Stars</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Feedback Comment *</label>
            <textarea
              required
              rows="3"
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Tell us about the quality, timeliness, and professionalism..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
            ></textarea>
          </div>

          {reviewFeedback && (
            <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs">
              {reviewFeedback}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setReviewModalOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingReview}
              className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            >
              {submittingReview ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Submit Review'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Uber-style Emergency Assistance & Safety Modal */}
      <EmergencyAssistanceModal
        isOpen={safetyModalOpen}
        onClose={() => setSafetyModalOpen(false)}
        booking={safetyBooking}
      />

      {/* Uber-style Live GPS Location Tracking Map Modal */}
      <Modal
        isOpen={trackingModalOpen}
        onClose={() => setTrackingModalOpen(false)}
        title={`Live Provider Tracking • #${trackingBooking?.bookingNumber || ''}`}
        maxWidth="max-w-2xl"
      >
        {trackingBooking && (
          <LiveTrackingMap
            bookingId={trackingBooking._id}
            token={token}
            initialBooking={trackingBooking}
          />
        )}
      </Modal>

      {/* DEMO PAYMENT CHECKOUT MODAL (Cashfree / Easy Split Simulation) */}
      <Modal
        isOpen={paymentModalOpen}
        onClose={() => !processingPayment && setPaymentModalOpen(false)}
        title="Complete Booking Payment (Demo Gateway)"
        maxWidth="max-w-xl"
      >
        {payingBooking && (
          <form onSubmit={handleProcessDemoPayment} className="space-y-4">
            {/* Demo Notice Banner */}
            <div className="p-3 bg-amber-500/10 border border-amber-500/25 rounded-2xl flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
              <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">DEMO PAYMENT MODE (No Live Gateway Required)</p>
                <p className="text-[11px] mt-0.5 text-amber-700/90 dark:text-amber-300/80">
                  Simulates Cashfree Easy Split marketplace checkout. No real money or bank account is debited.
                </p>
              </div>
            </div>

            {/* Split Price Breakdown (Uber-Style) */}
            <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
                <span>Service: <strong className="text-slate-900 dark:text-white">{payingBooking.serviceTitle}</strong></span>
                <span className="font-mono text-slate-400">#{payingBooking.bookingNumber}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Service Provider Share ({payingBooking.provider?.name || 'Provider'})</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  ₹{payingBooking.providerAmount || (payingBooking.totalAmount > 30 ? payingBooking.totalAmount - 30 : 500)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>SkillConnect Platform Fee (Escrow, Safety & Verification)</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  ₹{payingBooking.platformFee || 30}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-between text-sm font-extrabold text-slate-900 dark:text-white">
                <span>Total Amount to Pay</span>
                <span className="text-emerald-600 dark:text-emerald-400 text-base font-black">
                  ₹{payingBooking.totalAmount || 530}
                </span>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                Select Demo Payment Method
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { id: 'DEMO_UPI', label: 'Demo UPI / QR', icon: QrCode },
                  { id: 'DEMO_GPAY', label: 'Google Pay', icon: Smartphone },
                  { id: 'DEMO_CARD', label: 'Test Card', icon: CreditCard },
                  { id: 'DEMO_NETBANKING', label: 'Netbanking', icon: Landmark }
                ].map((m) => {
                  const Icon = m.icon;
                  const active = paymentMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center gap-1.5 transition ${
                        active
                          ? 'bg-indigo-50 border-indigo-500 text-indigo-700 dark:bg-indigo-950/60 dark:border-indigo-400 dark:text-indigo-300 shadow-sm'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Simulated Payment Method Visual */}
            {paymentMethod === 'DEMO_UPI' && (
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center gap-3">
                <div className="w-14 h-14 bg-white dark:bg-slate-900 p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 flex items-center justify-center">
                  <QrCode className="w-10 h-10 text-slate-800 dark:text-slate-200" />
                </div>
                <div className="text-xs">
                  <p className="font-semibold text-slate-800 dark:text-slate-200">Scan & Pay (Simulated)</p>
                  <p className="font-mono text-slate-500 text-[11px]">VPA: skillconnect@demo</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Supports simulated GPay, PhonePe, Paytm intent</p>
                </div>
              </div>
            )}

            {paymentMethod === 'DEMO_GPAY' && (
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                <p className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-emerald-500" /> Google Pay Fast Demo Checkout
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  1-click UPI authorization using simulated Google Pay account.
                </p>
              </div>
            )}

            {paymentMethod === 'DEMO_CARD' && (
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 text-xs space-y-1 font-mono">
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Card: 4111 •••• •••• 1111</span>
                  <span>EXP: 12/28</span>
                </div>
                <p className="text-[10px] text-slate-400 font-sans">Simulated Visa Test Card for SkillConnect</p>
              </div>
            )}

            {paymentMethod === 'DEMO_NETBANKING' && (
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                <p className="font-semibold text-slate-800 dark:text-slate-200">Simulated Banks:</p>
                <p className="text-[11px] text-slate-500 mt-0.5">SBI • HDFC Bank • ICICI Bank • Axis Bank</p>
              </div>
            )}

            {/* Test Simulation Scenario Toggle */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Testing Scenario Controls
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label
                  className={`p-2.5 rounded-xl border cursor-pointer flex items-center gap-2 transition ${
                    !simulateFailure
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-600 dark:text-emerald-300 font-bold'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <input
                    type="radio"
                    name="simScenario"
                    checked={!simulateFailure}
                    onChange={() => setSimulateFailure(false)}
                    className="accent-emerald-600"
                  />
                  <span>Simulate Success</span>
                </label>

                <label
                  className={`p-2.5 rounded-xl border cursor-pointer flex items-center gap-2 transition ${
                    simulateFailure
                      ? 'bg-rose-50 border-rose-400 text-rose-800 dark:bg-rose-950/40 dark:border-rose-600 dark:text-rose-300 font-bold'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <input
                    type="radio"
                    name="simScenario"
                    checked={simulateFailure}
                    onChange={() => setSimulateFailure(true)}
                    className="accent-rose-600"
                  />
                  <span>Simulate Bank Decline</span>
                </label>
              </div>
            </div>

            {paymentError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Transaction Failed</p>
                  <p className="mt-0.5">{paymentError}</p>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button"
                disabled={processingPayment}
                onClick={() => setPaymentModalOpen(false)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={processingPayment}
                className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-md active:scale-95 disabled:opacity-50"
              >
                {processingPayment ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Processing Demo Split...</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4" />
                    <span>Pay ₹{payingBooking.totalAmount || 530} (Demo)</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* DOWNLOADABLE / PRINTABLE DEMO RECEIPT MODAL */}
      <Modal
        isOpen={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        title="Payment Receipt (SkillConnect Marketplace)"
        maxWidth="max-w-2xl"
      >
        {activeReceipt && (
          <div className="space-y-4">
            {/* Printable Receipt Paper Container */}
            <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm text-slate-800 dark:text-slate-200 text-xs space-y-4 font-sans">
              {/* Header */}
              <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="text-base font-black tracking-tight text-slate-900 dark:text-white">
                    SkillConnect Marketplace
                  </h3>
                  <p className="text-[11px] text-slate-400">Official Service Transaction Receipt</p>
                </div>
                <div className="text-right">
                  <span className="inline-block px-2.5 py-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-extrabold text-[10px] rounded-md tracking-wider">
                    {activeReceipt.status || 'PAID (DEMO)'}
                  </span>
                  <p className="font-mono text-[10px] text-slate-400 mt-1">
                    {activeReceipt.receiptNumber}
                  </p>
                </div>
              </div>

              {/* Watermark Notice */}
              <div className="py-1 px-3 bg-slate-100 dark:bg-slate-800/80 rounded-lg text-center font-mono text-[10px] text-slate-500 uppercase tracking-widest">
                DEMO TRANSACTION • CASHFREE EASY SPLIT SIMULATION
              </div>

              {/* Transaction & Parties Meta */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold">Billed To (Customer):</span>
                  <p className="font-bold text-slate-900 dark:text-white">{activeReceipt.customer?.name}</p>
                  <p className="text-slate-500 text-[11px]">{activeReceipt.customer?.email}</p>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold">Service Provider:</span>
                  <p className="font-bold text-slate-900 dark:text-white">{activeReceipt.provider?.name}</p>
                  <p className="font-mono text-[10px] text-indigo-600 dark:text-indigo-400">
                    Vendor ID: {activeReceipt.provider?.vendorId}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs pt-1 border-t border-slate-100 dark:border-slate-800/60">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold">Transaction Reference:</span>
                  <p className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                    {activeReceipt.transactionId}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-bold">Payment Method:</span>
                  <p className="font-semibold text-slate-700 dark:text-slate-300 uppercase text-[11px]">
                    {activeReceipt.paymentMethod}
                  </p>
                </div>
              </div>

              {/* Itemized Split Table */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-400 text-[10px] font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2 px-3">Description</th>
                      <th className="py-2 px-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                    <tr>
                      <td className="py-2.5 px-3">
                        <span className="font-semibold">{activeReceipt.booking?.serviceTitle || 'Professional Service'}</span>
                        <span className="block text-[10px] text-slate-400 font-mono">
                          Booking #{activeReceipt.booking?.bookingNumber}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold">
                        ₹{activeReceipt.breakdown?.serviceCharge || 500}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3">
                        <span>SkillConnect Platform & Safety Fee</span>
                        <span className="block text-[10px] text-slate-400">Retained platform commission</span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold">
                        ₹{activeReceipt.breakdown?.platformFee || 30}
                      </td>
                    </tr>
                    <tr className="bg-slate-50/50 dark:bg-slate-800/20 font-bold text-slate-900 dark:text-white">
                      <td className="py-2.5 px-3 text-sm">Total Paid</td>
                      <td className="py-2.5 px-3 text-right text-sm text-emerald-600 dark:text-emerald-400 font-black">
                        ₹{activeReceipt.breakdown?.totalAmount || 530}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <p className="text-[10px] text-slate-400 text-center">
                Payment verified electronically • Auto-settled via SkillConnect Easy Split Engine
              </p>
            </div>

            {/* Receipt Modal Footer Actions */}
            <div className="flex justify-between items-center pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                Print / Download PDF
              </button>

              <button
                type="button"
                onClick={() => setReceiptModalOpen(false)}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default CustomerBookings;

