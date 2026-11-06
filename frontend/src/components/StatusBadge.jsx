import React from 'react';

const StatusBadge = ({ status }) => {
  const norm = (status || '').toLowerCase();

  const styles = {
    // Verification & Account
    verified: 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-600/20',
    active: 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-600/20',
    pending: 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-600/20',
    rejected: 'bg-rose-50 text-rose-700 border-rose-200 ring-rose-600/20',
    suspended: 'bg-rose-50 text-rose-700 border-rose-200 ring-rose-600/20',
    deactivated: 'bg-slate-100 text-slate-600 border-slate-200 ring-slate-600/20',

    // Booking Statuses
    accepted: 'bg-blue-50 text-blue-700 border-blue-200 ring-blue-600/20',
    in_progress: 'bg-indigo-50 text-indigo-700 border-indigo-200 ring-indigo-600/20',
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-600/20',
    cancelled: 'bg-slate-100 text-slate-600 border-slate-200 ring-slate-600/20',

    // Payment
    paid: 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-600/20',
    successful: 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-600/20',
    failed: 'bg-rose-50 text-rose-700 border-rose-200 ring-rose-600/20',

    // Complaints
    submitted: 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-600/20',
    in_review: 'bg-blue-50 text-blue-700 border-blue-200 ring-blue-600/20',
    resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-600/20',
    dismissed: 'bg-slate-100 text-slate-600 border-slate-200 ring-slate-600/20'
  };

  const currentStyle = styles[norm] || 'bg-slate-50 text-slate-700 border-slate-200 ring-slate-600/20';

  const formatText = (text) => {
    return text.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ring-1 ring-inset ${currentStyle}`}
    >
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-70"></span>
      {formatText(status || 'Unknown')}
    </span>
  );
};

export default StatusBadge;
