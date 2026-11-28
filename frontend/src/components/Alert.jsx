import React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

const Alert = ({ type = 'info', title, message, onClose }) => {
  const types = {
    info: {
      bg: 'bg-blue-50 dark:bg-blue-950/40 border-blue-200/80 dark:border-blue-800/40 text-blue-900 dark:text-blue-200',
      icon: Info,
      iconColor: 'text-blue-500 dark:text-blue-400'
    },
    success: {
      bg: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200/80 dark:border-emerald-800/40 text-emerald-900 dark:text-emerald-200',
      icon: CheckCircle2,
      iconColor: 'text-emerald-500 dark:text-emerald-400'
    },
    warning: {
      bg: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200/80 dark:border-amber-800/40 text-amber-900 dark:text-amber-200',
      icon: AlertTriangle,
      iconColor: 'text-amber-500 dark:text-amber-400'
    },
    error: {
      bg: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200/80 dark:border-rose-900/40 text-rose-900 dark:text-rose-200',
      icon: AlertCircle,
      iconColor: 'text-rose-500 dark:text-rose-400'
    }
  };

  const current = types[type] || types.info;
  const Icon = current.icon;

  return (
    <div className={`p-4 rounded-2xl border flex items-start gap-3 ${current.bg} mb-4 shadow-apple-sm transition-all`}>
      <Icon className={`w-5 h-5 flex-shrink-0 mt-0.5 ${current.iconColor}`} />
      <div className="flex-1 min-w-0">
        {title && <h4 className="font-semibold text-sm mb-0.5 tracking-tight">{title}</h4>}
        {message && <p className="text-xs leading-relaxed opacity-90">{message}</p>}
      </div>
      {onClose && (
        <button
          onClick={onClose}
          className="opacity-60 hover:opacity-100 transition p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

export default Alert;
