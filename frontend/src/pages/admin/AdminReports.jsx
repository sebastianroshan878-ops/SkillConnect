import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import StatCard from '../../components/StatCard';
import { Download, FileText, TrendingUp, Calendar, Loader2 } from 'lucide-react';

const AdminReports = () => {
  const { token } = useAuth();
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/admin/reports', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setReports(data);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const exportToCSV = (filename, rows) => {
    const processRow = (row) => {
      let finalVal = '';
      for (let j = 0; j < row.length; j++) {
        let innerValue = row[j] === null || row[j] === undefined ? '' : row[j].toString();
        if (row[j] instanceof Date) {
          innerValue = row[j].toLocaleString();
        }
        let result = innerValue.replace(/"/g, '""');
        if (result.search(/("|,|\n)/g) >= 0) result = '"' + result + '"';
        if (j > 0) finalVal += ',';
        finalVal += result;
      }
      return finalVal + '\n';
    };

    let csvFile = '';
    for (let i = 0; i < rows.length; i++) {
      csvFile += processRow(rows[i]);
    }

    const blob = new Blob([csvFile], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const exportBookingReport = () => {
    const stats = reports?.bookingStatusStats || [];
    const rows = [['Booking Status', 'Total Count', 'Gross Value ($)']];
    stats.forEach((s) => {
      rows.push([s._id || 'Unassigned', s.count, s.totalValue || 0]);
    });
    exportToCSV('skillconnect_bookings_report.csv', rows);
  };

  const exportRevenueReport = () => {
    const revs = reports?.revenueByMonth || [];
    const rows = [['Month', 'Platform Revenue ($)', 'Total Processed ($)']];
    revs.forEach((r) => {
      rows.push([r._id, r.revenue, r.volume]);
    });
    exportToCSV('skillconnect_revenue_report.csv', rows);
  };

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

  const bookingStats = reports?.bookingStatusStats || [];
  const revenueStats = reports?.revenueByMonth || [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      <Sidebar role="admin" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        <div className="bg-slate-900 border-b border-slate-800 px-6 py-6 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-white">Platform Reports & Data Export</h1>
              <p className="text-xs text-slate-400 mt-1">
                Aggregated business intelligence metrics and auditable CSV export logs
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={exportBookingReport}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" /> Export Bookings CSV
              </button>
              <button
                onClick={exportRevenueReport}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow transition flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" /> Export Revenue CSV
              </button>
            </div>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-8 space-y-8">
          {/* Booking Status Aggregation */}
          <div className="bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-800 shadow-sm">
            <h3 className="text-base font-bold text-white mb-4">Bookings Breakdown by Status</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {bookingStats.map((item, idx) => (
                <div key={idx} className="p-4 bg-slate-950 rounded-2xl border border-slate-800">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {item._id || 'Pending'}
                  </span>
                  <h4 className="text-2xl font-bold text-white mt-1">{item.count} Bookings</h4>
                  <p className="text-xs text-emerald-400 mt-1 font-semibold">
                    ${item.totalValue || 0} Total Value
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Monthly Revenue Performance */}
          <div className="bg-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-800 shadow-sm">
            <h3 className="text-base font-bold text-white mb-4">Monthly Financial Performance</h3>
            {revenueStats.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Financial data will compile here as booking payments settle.
              </p>
            ) : (
              <div className="space-y-3">
                {revenueStats.map((r, idx) => (
                  <div
                    key={idx}
                    className="p-4 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-between"
                  >
                    <div>
                      <h4 className="text-sm font-bold text-white">{r._id}</h4>
                      <p className="text-xs text-slate-400">Processed Volume: ${r.volume}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-base font-extrabold text-emerald-400">
                        +${r.revenue}
                      </span>
                      <p className="text-[11px] text-slate-500">Net Platform Commission</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminReports;
