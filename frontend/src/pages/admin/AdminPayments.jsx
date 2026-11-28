import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import {
  CreditCard,
  DollarSign,
  ArrowDownRight,
  Loader2,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Settings,
  Sliders,
  Send,
  Building,
  AlertCircle,
  TrendingUp,
  Receipt,
  FileSpreadsheet
} from 'lucide-react';

const AdminPayments = () => {
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('transactions'); // 'transactions' | 'settlements' | 'commission'

  // Commission Settings State
  const [commissionType, setCommissionType] = useState('fixed');
  const [fixedAmount, setFixedAmount] = useState(30);
  const [percentageRate, setPercentageRate] = useState(10);
  const [savingCommission, setSavingCommission] = useState(false);
  const [commissionFeedback, setCommissionFeedback] = useState('');

  // Settlements State
  const [settlements, setSettlements] = useState([]);
  const [loadingSettlements, setLoadingSettlements] = useState(false);
  const [processingSettlementId, setProcessingSettlementId] = useState(null);

  const fetchPayments = () => {
    fetch('/api/admin/payments', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setData(json);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  const fetchCommissionSettings = () => {
    fetch('/api/admin/commission', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((json) => {
        const s = json.settings || json.setting;
        if (json.success && s) {
          setCommissionType(s.type || 'fixed');
          setFixedAmount(s.fixedAmount !== undefined ? s.fixedAmount : (s.defaultRate !== undefined ? s.defaultRate : 30));
          setPercentageRate(s.percentageRate !== undefined ? s.percentageRate : 6);
        }
      })
      .catch((err) => console.error(err));
  };

  const fetchSettlements = () => {
    setLoadingSettlements(true);
    fetch('/api/admin/settlements', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setSettlements(json.settlements || []);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoadingSettlements(false));
  };

  useEffect(() => {
    fetchPayments();
    fetchCommissionSettings();
    fetchSettlements();
  }, [token]);

  const handleSaveCommission = async (e) => {
    e.preventDefault();
    setSavingCommission(true);
    setCommissionFeedback('');

    try {
      const res = await fetch('/api/admin/commission', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          type: commissionType,
          fixedAmount: Number(fixedAmount),
          percentageRate: Number(percentageRate)
        })
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.message || 'Failed to update commission');

      setCommissionFeedback('Platform commission updated successfully.');
      setTimeout(() => setCommissionFeedback(''), 4000);
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingCommission(false);
    }
  };

  const handleProcessSettlement = async (settlementId) => {
    if (!window.confirm('Confirm that this settlement payout has been transferred to the provider bank account?')) {
      return;
    }

    setProcessingSettlementId(settlementId);
    try {
      const res = await fetch(`/api/admin/settlements/${settlementId}/process`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          utrNumber: `UTR${Date.now().toString().slice(-8)}`,
          remarks: 'Disbursed via automated admin payout'
        })
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.message || 'Settlement update failed');

      fetchSettlements();
      fetchPayments();
    } catch (err) {
      alert(err.message);
    } finally {
      setProcessingSettlementId(null);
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

  const payments = data?.payments || [];
  const totalVolume = data?.totalVolume || 0;
  const totalRevenue = data?.totalRevenue || 0;
  const providerDisbursed = totalVolume - totalRevenue;
  const pendingSettlementTotal = settlements
    .filter((s) => s.status === 'pending')
    .reduce((acc, s) => acc + (s.netAmount || 0), 0);

  return (
    <div className="min-h-screen bg-[#F4F6FB] dark:bg-[#0B1120] text-slate-800 dark:text-slate-100 flex transition-colors duration-200">
      <Sidebar role="admin" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        {/* Devze Mart Top Bar */}
        <div className="bg-white dark:bg-[#111C2E] border-b border-slate-200/80 dark:border-[#1F2E45] px-6 py-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <span>Finance & Commissions</span>
                <span>/</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">Payments & Settlements</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                Marketplace Revenue & Disbursals
              </h1>
            </div>

            {/* Nav Tabs */}
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-[#0B1120] p-1 rounded-xl border border-slate-200/60 dark:border-[#1F2E45]">
              <button
                type="button"
                onClick={() => setActiveTab('transactions')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeTab === 'transactions'
                    ? 'bg-white dark:bg-[#111C2E] text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                Transactions
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('settlements')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeTab === 'settlements'
                    ? 'bg-white dark:bg-[#111C2E] text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                Provider Settlements
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('commission')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeTab === 'commission'
                    ? 'bg-white dark:bg-[#111C2E] text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                Commission Rules
              </button>
            </div>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-6 space-y-6">
          {/* Devze Mart 4 Top KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Gross Processed */}
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-5 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm relative overflow-hidden">
              <div className="h-1.5 w-full bg-gradient-to-r from-blue-400 to-indigo-500 absolute top-0 left-0" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Gross Processed GMV</span>
                <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white">₹{totalVolume}</p>
              <p className="text-[11px] text-slate-400 mt-1">Total customer checkout value</p>
            </div>

            {/* Card 2: Platform Revenue */}
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-5 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm relative overflow-hidden">
              <div className="h-1.5 w-full bg-gradient-to-r from-emerald-400 to-teal-500 absolute top-0 left-0" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Platform Commission</span>
                <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">₹{totalRevenue}</p>
              <p className="text-[11px] text-emerald-600 font-semibold mt-1">Platform retained fee</p>
            </div>

            {/* Card 3: Provider Net Disbursed */}
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-5 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm relative overflow-hidden">
              <div className="h-1.5 w-full bg-gradient-to-r from-purple-400 to-indigo-500 absolute top-0 left-0" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Provider Earnings</span>
                <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                  <ArrowDownRight className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white">₹{providerDisbursed}</p>
              <p className="text-[11px] text-slate-400 mt-1">Transferred to service pros</p>
            </div>

            {/* Card 4: Pending Settlements */}
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-5 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm relative overflow-hidden">
              <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 to-rose-500 absolute top-0 left-0" />
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Pending Settlements</span>
                <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">₹{pendingSettlementTotal}</p>
              <p className="text-[11px] text-amber-600 font-semibold mt-1">Awaiting provider transfer</p>
            </div>
          </div>

          {/* TAB 1: COMMISSION RULES & UBER-STYLE SPLIT */}
          {activeTab === 'commission' && (
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl p-6 border border-slate-200/80 dark:border-[#1F2E45] shadow-sm max-w-2xl">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Marketplace Commission Configuration
                  </h3>
                  <p className="text-xs text-slate-400">
                    Control the Uber-style payment split between service providers and SkillConnect
                  </p>
                </div>
              </div>

              {/* Uber-style fee explainer callout */}
              <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/60 dark:border-indigo-800/40 text-xs mb-6">
                <p className="font-bold text-indigo-950 dark:text-indigo-200 mb-1">
                  Uber-Style Marketplace Pricing Flow:
                </p>
                <div className="flex flex-wrap items-center gap-2 text-slate-700 dark:text-slate-300 font-mono text-[11px] mt-2">
                  <span className="px-2 py-1 rounded bg-white dark:bg-[#0B1120] border">Provider Rate (₹500)</span>
                  <span>+</span>
                  <span className="px-2 py-1 rounded bg-indigo-100 dark:bg-indigo-900/60 border border-indigo-300 text-indigo-700 dark:text-indigo-300 font-bold">
                    Platform Fee (₹{fixedAmount})
                  </span>
                  <span>=</span>
                  <span className="px-2 py-1 rounded bg-emerald-100 dark:bg-emerald-900/60 border border-emerald-300 text-emerald-800 dark:text-emerald-300 font-bold">
                    Customer Total Payment (₹{500 + Number(fixedAmount)})
                  </span>
                </div>
              </div>

              <form onSubmit={handleSaveCommission} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Commission Model Type
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label
                      className={`p-3 rounded-xl border cursor-pointer transition flex items-center gap-2.5 ${
                        commissionType === 'fixed'
                          ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30 text-indigo-900 dark:text-white font-bold'
                          : 'border-slate-200 dark:border-[#1F2E45] text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <input
                        type="radio"
                        name="commissionType"
                        value="fixed"
                        checked={commissionType === 'fixed'}
                        onChange={(e) => setCommissionType(e.target.value)}
                        className="text-indigo-600"
                      />
                      <span>Fixed Platform Fee (Per Booking)</span>
                    </label>

                    <label
                      className={`p-3 rounded-xl border cursor-pointer transition flex items-center gap-2.5 ${
                        commissionType === 'percentage'
                          ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30 text-indigo-900 dark:text-white font-bold'
                          : 'border-slate-200 dark:border-[#1F2E45] text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <input
                        type="radio"
                        name="commissionType"
                        value="percentage"
                        checked={commissionType === 'percentage'}
                        onChange={(e) => setCommissionType(e.target.value)}
                        className="text-indigo-600"
                      />
                      <span>Percentage Commission Rate (%)</span>
                    </label>
                  </div>
                </div>

                {commissionType === 'fixed' ? (
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Fixed Platform Fee Amount (₹)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-400 font-bold">₹</span>
                      <input
                        type="number"
                        min="0"
                        max="1000"
                        value={fixedAmount}
                        onChange={(e) => setFixedAmount(e.target.value)}
                        required
                        className="w-full pl-8 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-slate-900 dark:text-white font-bold"
                      />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Default standard: ₹30 fixed platform maintenance fee on all customer service orders.
                    </p>
                  </div>
                ) : (
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Percentage Commission Rate (%)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={percentageRate}
                        onChange={(e) => setPercentageRate(e.target.value)}
                        required
                        className="w-full pl-4 pr-8 py-2 rounded-xl bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-[#1F2E45] text-slate-900 dark:text-white font-bold"
                      />
                      <span className="absolute right-3 top-2.5 text-slate-400 font-bold">%</span>
                    </div>
                  </div>
                )}

                {commissionFeedback && (
                  <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-xs">
                    {commissionFeedback}
                  </div>
                )}

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingCommission}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md transition flex items-center gap-1.5"
                  >
                    {savingCommission ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Commission Rules'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 2: PROVIDER SETTLEMENTS */}
          {activeTab === 'settlements' && (
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl border border-slate-200/80 dark:border-[#1F2E45] shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-100 dark:border-[#1F2E45] flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Provider Payout Settlements</h3>
                  <p className="text-xs text-slate-400">
                    Disburse completed service earnings to verified provider bank accounts
                  </p>
                </div>
                <span className="text-xs font-semibold px-3 py-1 rounded-xl bg-slate-100 dark:bg-[#0B1120] text-slate-600">
                  {settlements.length} Settlements
                </span>
              </div>

              {loadingSettlements ? (
                <div className="flex justify-center py-20">
                  <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                </div>
              ) : settlements.length === 0 ? (
                <div className="text-center py-16 px-6">
                  <Building className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                  <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">No Settlements Pending</h4>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                    Provider payouts will appear here automatically as bookings are completed and payments clear.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAFBFD] dark:bg-[#0E1726] text-slate-500 uppercase tracking-wider text-[11px] font-semibold border-b border-slate-200/80 dark:border-[#1F2E45]">
                      <tr>
                        <th className="py-3 px-4">Settlement Ref</th>
                        <th className="py-3 px-4">Provider</th>
                        <th className="py-3 px-4">Bank & IFSC</th>
                        <th className="py-3 px-4">Net Payout</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">UTR Reference</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#1F2E45]/80 text-slate-700 dark:text-slate-300">
                      {settlements.map((s) => {
                        const isPending = s.status === 'pending';
                        return (
                          <tr key={s._id} className="hover:bg-slate-50/80 dark:hover:bg-[#15233D]/60 transition">
                            <td className="py-3.5 px-4 font-mono text-[11px] text-slate-400">
                              #{s._id.slice(-6).toUpperCase()}
                            </td>
                            <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                              {s.provider?.name || 'Service Provider'}
                            </td>
                            <td className="py-3.5 px-4">
                              <span className="font-mono text-slate-500">
                                {s.bankAccount ? `•••• ${s.bankAccount.slice(-4)}` : 'SBIN0001234'}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-bold text-indigo-600 dark:text-indigo-400 text-sm">
                              ₹{s.netAmount}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                                  isPending
                                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                }`}
                              >
                                {isPending ? 'Pending Payout' : 'Settled'}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px]">
                              {s.utrNumber || '—'}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              {isPending ? (
                                <button
                                  type="button"
                                  disabled={processingSettlementId === s._id}
                                  onClick={() => handleProcessSettlement(s._id)}
                                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition flex items-center gap-1 shadow-sm ml-auto"
                                >
                                  {processingSettlementId === s._id ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <>
                                      <Send className="w-3.5 h-3.5" /> Mark Settled
                                    </>
                                  )}
                                </button>
                              ) : (
                                <span className="text-emerald-600 font-semibold text-xs flex items-center justify-end gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Disbursed
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: SYSTEM TRANSACTION LEDGER */}
          {activeTab === 'transactions' && (
            <div className="bg-white dark:bg-[#111C2E] rounded-2xl border border-slate-200/80 dark:border-[#1F2E45] shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-100 dark:border-[#1F2E45] flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Transaction Ledger</h3>
                  <p className="text-xs text-slate-400">
                    Real-time payment logs, Uber-style customer fee breakdowns, and payment statuses
                  </p>
                </div>
                <span className="text-xs font-semibold px-3 py-1 rounded-xl bg-slate-100 dark:bg-[#0B1120] text-slate-600">
                  {payments.length} Transactions
                </span>
              </div>

              {payments.length === 0 ? (
                <div className="text-center py-16 px-6">
                  <Receipt className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                  <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">No Transactions Yet</h4>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                    When customers book and complete payments, transactions will automatically be logged here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAFBFD] dark:bg-[#0E1726] text-slate-500 uppercase tracking-wider text-[11px] font-semibold border-b border-slate-200/80 dark:border-[#1F2E45]">
                      <tr>
                        <th className="py-3.5 px-4">Txn Ref</th>
                        <th className="py-3.5 px-4">Booking</th>
                        <th className="py-3.5 px-4">Customer</th>
                        <th className="py-3.5 px-4">Provider</th>
                        <th className="py-3.5 px-4">Total Paid</th>
                        <th className="py-3.5 px-4">Platform Fee</th>
                        <th className="py-3.5 px-4">Provider Take</th>
                        <th className="py-3.5 px-4">Method</th>
                        <th className="py-3.5 px-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-[#1F2E45]/80 text-slate-700 dark:text-slate-300">
                      {payments.map((p) => (
                        <tr key={p._id} className="hover:bg-slate-50/80 dark:hover:bg-[#15233D]/60 transition">
                          <td className="py-3.5 px-4 font-mono text-slate-400 text-[11px]">
                            <div className="flex items-center gap-1.5">
                              <span>{p.transactionId || `#${p._id.slice(-8).toUpperCase()}`}</span>
                              {(p.isDemo || p.gateway === 'DEMO') && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                                  DEMO
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-slate-400">
                            #{p.booking?.bookingNumber || 'BK-101'}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                            {p.customer?.name || 'Customer'}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-purple-600 dark:text-purple-400">
                            {p.provider?.name || 'Provider'}
                          </td>
                          <td className="py-3.5 px-4 font-extrabold text-slate-900 dark:text-white">
                            ₹{p.amount}
                          </td>
                          <td className="py-3.5 px-4 text-emerald-600 font-semibold">
                            +₹{p.platformFee || 30}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                            ₹{p.providerPayout || p.amount - (p.platformFee || 30)}
                          </td>
                          <td className="py-3.5 px-4 uppercase text-[10px] font-semibold text-slate-400 font-mono">
                            {p.paymentMethod || 'DEMO_UPI'}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                                p.status === 'completed' || p.status === 'paid' || p.status === 'successful'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              {p.status ? p.status.toUpperCase() : 'PAID'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default AdminPayments;
