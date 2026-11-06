import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { CreditCard, DollarSign, ArrowDownRight, Loader2, CheckCircle2 } from 'lucide-react';

const AdminPayments = () => {
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/admin/payments', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setData(json);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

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

  const payments = data?.payments || [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      <Sidebar role="admin" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        <div className="bg-slate-900 border-b border-slate-800 px-6 py-6 sm:px-8">
          <h1 className="text-2xl font-bold text-white">Payment Transactions & Revenue</h1>
          <p className="text-xs text-slate-400 mt-1">
            Complete transaction ledger, settlement statuses, and commission yields
          </p>
        </div>

        <div className="px-6 sm:px-8 pt-8 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <StatCard
              title="Total Processed Volume"
              value={`$${data?.totalVolume || 0}`}
              subtitle="All platform billing"
              icon={CreditCard}
              color="indigo"
            />
            <StatCard
              title="Platform Gross Revenue"
              value={`$${data?.totalRevenue || 0}`}
              subtitle="10% Commission retained"
              icon={DollarSign}
              color="emerald"
            />
            <StatCard
              title="Provider Net Disbursed"
              value={`$${(data?.totalVolume || 0) - (data?.totalRevenue || 0)}`}
              subtitle="Disbursed to tradespeople"
              icon={ArrowDownRight}
              color="blue"
            />
          </div>

          <div className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden shadow-sm">
            <div className="p-6 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">System Transaction Ledger</h3>
            </div>

            {payments.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-10">
                No payment transactions recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Transaction Ref</th>
                      <th className="py-3 px-4">Booking Ref</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Provider</th>
                      <th className="py-3 px-4">Gross Billing</th>
                      <th className="py-3 px-4">Platform Fee</th>
                      <th className="py-3 px-4">Provider Payout</th>
                      <th className="py-3 px-4">Method</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {payments.map((p) => (
                      <tr key={p._id} className="hover:bg-slate-950/40">
                        <td className="py-3.5 px-4 font-mono text-slate-400">
                          {p.transactionId || p._id.slice(-8)}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-400">
                          #{p.booking?.bookingNumber}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-white">{p.customer?.name}</td>
                        <td className="py-3.5 px-4 font-semibold text-emerald-400">
                          {p.provider?.name}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-white">${p.amount}</td>
                        <td className="py-3.5 px-4 text-emerald-400">+${p.platformFee || 0}</td>
                        <td className="py-3.5 px-4 text-slate-300">
                          ${p.providerPayout || p.amount}
                        </td>
                        <td className="py-3.5 px-4 uppercase text-[11px] font-semibold text-slate-400">
                          {p.paymentMethod}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={p.status} />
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

export default AdminPayments;
