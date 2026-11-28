import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import {
  CreditCard,
  ArrowDownRight,
  Loader2,
  Calendar,
  Building,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  ShieldCheck,
  TrendingUp,
  Receipt
} from 'lucide-react';

const ProviderEarnings = () => {
  const { token, user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Payout Configuration State
  const [payoutForm, setPayoutForm] = useState({
    accountHolderName: '',
    accountNumber: '',
    ifsc: '',
    bankName: '',
    upiId: '',
    settlementMode: 'upi'
  });
  const [savingPayout, setSavingPayout] = useState(false);
  const [payoutFeedback, setPayoutFeedback] = useState('');

  const fetchEarnings = () => {
    fetch('/api/provider/earnings', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((json) => {
        if (json.success) {
          setData(json);
          if (json.payoutDetails) {
            setPayoutForm({
              accountHolderName: json.payoutDetails.accountHolderName || user?.name || '',
              accountNumber: json.payoutDetails.accountNumber || '',
              ifsc: json.payoutDetails.ifsc || '',
              bankName: json.payoutDetails.bankName || '',
              upiId: json.payoutDetails.upiId || '',
              settlementMode: json.payoutDetails.settlementMode || 'upi'
            });
          }
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchEarnings();
  }, [token]);

  const handleSavePayout = async (e) => {
    e.preventDefault();
    setSavingPayout(true);
    setPayoutFeedback('');

    try {
      const res = await fetch('/api/provider/payout-details', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payoutForm)
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.message || 'Failed to save payout settings');

      setPayoutFeedback('Payout details saved! Configured for Cashfree Easy Split payouts.');
      setTimeout(() => setPayoutFeedback(''), 4000);
      fetchEarnings();
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingPayout(false);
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

  const transactions = data?.transactions || [];
  const vendorId = data?.payoutDetails?.vendorId || `CF_VND_${user?._id?.toString().slice(-8) || '001'}`;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex">
      <Sidebar role="provider" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        {/* Top Header */}
        <div className="bg-slate-950 border-b border-slate-800 px-6 py-6 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs text-slate-400">Finance & Payouts</span>
                <span className="text-xs text-slate-600">•</span>
                <span className="text-xs font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-800/60">
                  Easy Split Ready
                </span>
              </div>
              <h1 className="text-2xl font-bold text-white tracking-tight">Earnings & Settlements</h1>
              <p className="text-xs text-slate-400 mt-1">
                Review your net earnings from completed jobs, platform fee deductions, and configure bank/UPI transfers
              </p>
            </div>

            {/* Vendor Tag */}
            <div className="p-3 bg-slate-900 border border-slate-800 rounded-2xl flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-indigo-950/80 border border-indigo-700/60 text-indigo-400 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Cashfree Vendor ID</p>
                <p className="text-xs font-mono font-bold text-indigo-300">{vendorId}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-8 space-y-8">
          {/* Top 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <StatCard
              title="Net Service Earnings"
              value={`₹${data?.totalNetEarnings || 0}`}
              subtitle="Withdrawable / Settled to you"
              icon={TrendingUp}
              color="emerald"
            />
            <StatCard
              title="Gross Service Revenue"
              value={`₹${data?.totalGross || 0}`}
              subtitle="Total client checkout amount"
              icon={CreditCard}
              color="indigo"
            />
            <StatCard
              title="Platform Fees Deducted"
              value={`₹${data?.totalPlatformFee || 0}`}
              subtitle="Marketplace commission"
              icon={ArrowDownRight}
              color="amber"
            />
            <StatCard
              title="Pending Settlements"
              value={`₹${data?.pendingSettlementAmount || 0}`}
              subtitle={`${data?.completedJobsCount || 0} completed jobs`}
              icon={Clock}
              color="blue"
            />
          </div>

          {/* Cashfree Easy Split Payout Bank/UPI Settings */}
          <div className="bg-slate-950 rounded-3xl p-6 sm:p-7 border border-slate-800 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 pb-4 border-b border-slate-800/80">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Building className="w-4 h-4 text-indigo-400" />
                  Bank & UPI Settlement Details
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Your earnings are automatically allocated and settled directly to your registered bank account or UPI ID.
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setPayoutForm({ ...payoutForm, settlementMode: 'upi' })}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                    payoutForm.settlementMode === 'upi'
                      ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  UPI Payout (Instant)
                </button>
                <button
                  type="button"
                  onClick={() => setPayoutForm({ ...payoutForm, settlementMode: 'bank_account' })}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                    payoutForm.settlementMode === 'bank_account'
                      ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <Building className="w-3.5 h-3.5" />
                  Bank Transfer (NEFT/IMPS)
                </button>
              </div>
            </div>

            <form onSubmit={handleSavePayout} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Account Holder Name
                  </label>
                  <input
                    type="text"
                    value={payoutForm.accountHolderName}
                    onChange={(e) => setPayoutForm({ ...payoutForm, accountHolderName: e.target.value })}
                    placeholder="Full name as in bank passbook"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    UPI ID (Virtual Payment Address)
                  </label>
                  <input
                    type="text"
                    value={payoutForm.upiId}
                    onChange={(e) => setPayoutForm({ ...payoutForm, upiId: e.target.value })}
                    placeholder="e.g. yourname@okhdfcbank"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Bank Account Number
                  </label>
                  <input
                    type="password"
                    value={payoutForm.accountNumber}
                    onChange={(e) => setPayoutForm({ ...payoutForm, accountNumber: e.target.value })}
                    placeholder={data?.payoutDetails?.accountNumberMasked || 'Enter account number'}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Bank IFSC Code
                  </label>
                  <input
                    type="text"
                    value={payoutForm.ifsc}
                    onChange={(e) => setPayoutForm({ ...payoutForm, ifsc: e.target.value.toUpperCase() })}
                    placeholder="e.g. HDFC0001234"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white uppercase focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Bank Name
                  </label>
                  <input
                    type="text"
                    value={payoutForm.bankName}
                    onChange={(e) => setPayoutForm({ ...payoutForm, bankName: e.target.value })}
                    placeholder="e.g. HDFC Bank, State Bank of India"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={savingPayout}
                    className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm active:scale-95 disabled:opacity-50"
                  >
                    {savingPayout ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Save Settlement Details
                      </>
                    )}
                  </button>
                </div>
              </div>

              {payoutFeedback && (
                <div className="p-3 bg-emerald-950/60 border border-emerald-800/80 text-emerald-300 rounded-xl text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>{payoutFeedback}</span>
                </div>
              )}
            </form>
          </div>

          {/* Transactions Table */}
          <div className="bg-slate-950 rounded-3xl p-6 sm:p-7 border border-slate-800 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-white">Payout Transaction Ledger</h3>
                <p className="text-xs text-slate-400">
                  Individual customer checkout breakdowns and net allocations
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 bg-slate-900 rounded-xl border border-slate-800 text-slate-400">
                {transactions.length} Records
              </span>
            </div>

            {transactions.length === 0 ? (
              <div className="text-center py-12 px-4">
                <Receipt className="w-10 h-10 text-slate-600 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-300">No completed job payouts recorded yet.</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  When customers complete and pay for your services, payouts will appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3 px-4">Transaction ID</th>
                      <th className="py-3 px-4">Job Booking</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Gross Total</th>
                      <th className="py-3 px-4">Platform Fee</th>
                      <th className="py-3 px-4">Net Payout</th>
                      <th className="py-3 px-4">Method</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {transactions.map((tx) => (
                      <tr key={tx._id} className="hover:bg-slate-900/50 transition">
                        <td className="py-3.5 px-4 font-mono text-slate-400">
                          <div className="flex items-center gap-1.5">
                            <span>{tx.transactionId || tx._id.slice(-8)}</span>
                            {tx.isDemo && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-950/80 text-amber-300 border border-amber-800/60">
                                DEMO
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-white">
                          <div>
                            <span>{tx.booking?.serviceTitle || 'Service Call'}</span>
                            <span className="block text-[10px] text-slate-500 font-mono">
                              #{tx.booking?.bookingNumber}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-300">{tx.customer?.name}</td>
                        <td className="py-3.5 px-4 font-semibold text-white">₹{tx.amount}</td>
                        <td className="py-3.5 px-4 text-amber-400">-₹{tx.platformFee || 30}</td>
                        <td className="py-3.5 px-4 font-bold text-emerald-400 text-sm">
                          ₹{tx.providerPayout || tx.amount - (tx.platformFee || 30)}
                        </td>
                        <td className="py-3.5 px-4 uppercase text-[10px] text-slate-400 font-mono">
                          {tx.paymentMethod || 'UPI'}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950/80 text-emerald-300 border border-emerald-800/60 uppercase">
                            {tx.status || 'SUCCESS'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProviderEarnings;
