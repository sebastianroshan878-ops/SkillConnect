import React from 'react';
import {
  ShieldCheck,
  MailCheck,
  PhoneCall,
  FileCheck,
  Award,
  BadgeCheck,
  CheckCircle2
} from 'lucide-react';

export default function TrustBadges({ badges = {}, compact = false, className = '' }) {
  const badgeConfig = [
    {
      key: 'identityVerified',
      label: 'Identity Verified',
      icon: ShieldCheck,
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
    },
    {
      key: 'resumeVerified',
      label: 'Resume Verified',
      icon: FileCheck,
      color: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800'
    },
    {
      key: 'qualificationVerified',
      label: 'Qualification Verified',
      icon: Award,
      color: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800'
    },
    {
      key: 'licenseVerified',
      label: 'Licence Verified',
      icon: BadgeCheck,
      color: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
    },
    {
      key: 'profileVerified',
      label: 'Profile Verified',
      icon: CheckCircle2,
      color: 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800'
    },
    {
      key: 'emailVerified',
      label: 'Email Verified',
      icon: MailCheck,
      color: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
    }
  ];

  // Active badges
  const activeBadges = badgeConfig.filter((b) => badges[b.key] === true);

  if (activeBadges.length === 0) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-[#0071E3] border border-blue-200 dark:bg-blue-950/60 dark:text-[#2997FF] dark:border-blue-900/60">
        <ShieldCheck className="w-3 h-3" />
        <span>Admin Verified</span>
      </span>
    );
  }

  if (compact) {
    const primary = activeBadges[0];
    const Icon = primary.icon;
    return (
      <div className={`inline-flex items-center gap-1.5 ${className}`}>
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border shadow-apple-sm ${primary.color}`}
        >
          <Icon className="w-3 h-3" />
          <span>{primary.label}</span>
        </span>
        {activeBadges.length > 1 && (
          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            +{activeBadges.length - 1} more
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {activeBadges.map((b) => {
        const Icon = b.icon;
        return (
          <span
            key={b.key}
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border shadow-apple-sm ${b.color}`}
          >
            <Icon className="w-3 h-3" />
            <span>{b.label}</span>
          </span>
        );
      })}
    </div>
  );
}

