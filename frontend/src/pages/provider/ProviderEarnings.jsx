import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { DollarSign, CreditCard, ArrowDownRight, Loader2, Calendar } from 'lucide-react';

const ProviderEarnings = () => {
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/provider/earnings', {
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
      <div className="min-h-screen bg-slate-900 flex">
        <Sidebar role="provider" />
        <div className="flex-1 lg:pl-64 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
        </div>
      </div>
    );
  }

  const transactions = data?.transactions || [];

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex">
      <Sidebar role="provider" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        <div className="bg-slate-950 border-b border-slate-800 px-6 py-6 sm:px-8">
          <h1 className="text-2xl font-bold text-white">Earnings & Payment Settlements</h1>
          <p className="text-xs text-slate-400 mt-1">
            Track revenue from completed jobs, platform commission deductions, and payouts
          </p>
        </div>

        <div className="px-6 sm:px-8 pt-8 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <StatCard
              title="Net Earnings"
              value={`$${data?.totalNetEarnings || 0}`}
              subtitle="Received / withdrawable"
              icon={DollarSign}
              color="emerald"
            />
            <StatCard
              title="Gross Service Revenue"
              value={`$${data?.totalGross || 0}`}
              subtitle="Total client billings"
              icon={CreditCard}
              color="indigo"
            />
            <StatCard
              title="Platform Fees (10%)"
              value={`$${data?.totalPlatformFee || 0}`}
              subtitle="Safety & escrow fee"
              icon={ArrowDownRight}
              color="amber"
            />
          </div>

          {/* Transactions Table */}
          <div className="bg-slate-950 rounded-3xl p-6 sm:p-7 border border-slate-800 shadow-sm">
            <h3 className="text-base font-bold text-white mb-4">Payout Transaction History</h3>

            {transactions.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-10">
                No completed job payouts recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3 px-4">Transaction ID</th>
                      <th className="py-3 px-4">Job Booking</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Gross Billing</th>
                      <th className="py-3 px-4">Platform Fee</th>
                      <th className="py-3 px-4">Net Payout</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {transactions.map((tx) => (
                      <tr key={tx._id} className="hover:bg-slate-900/50">
                        <td className="py-3.5 px-4 font-mono text-slate-400">
                          {tx.transactionId || tx._id.slice(-8)}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-white">
                          {tx.booking?.serviceTitle || 'Service Call'}
                        </td>
                        <td className="py-3.5 px-4 text-slate-300">{tx.customer?.name}</td>
                        <td className="py-3.5 px-4 font-semibold text-white">${tx.amount}</td>
                        <td className="py-3.5 px-4 text-amber-400">-${tx.platformFee || 0}</td>
                        <td className="py-3.5 px-4 font-bold text-emerald-400">
                          ${tx.providerPayout || tx.amount}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={tx.status} />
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
