import React from 'react';
import { Link } from 'react-router-dom';
import { Wrench, User, ShieldCheck, ArrowRight, UserPlus, LogIn } from 'lucide-react';

const MainLogin = () => {
  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-slate-100 p-8 sm:p-10 text-center">
        {/* Step 1: Logo & Branding */}
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-brand-700 via-brand-600 to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-brand-500/25">
            <Wrench className="w-8 h-8" />
          </div>
        </div>

        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Welcome to SkillConnect
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          Professional On-Demand Services & Verified Role Management
        </p>

        {/* Primary User Actions */}
        <div className="mt-8 space-y-4">
          {/* Continue as User (Step 2 Entry Point) */}
          <Link
            to="/select-role"
            className="w-full flex items-center justify-between p-4 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-2xl shadow-md shadow-brand-600/20 hover:shadow-lg transition group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/10 rounded-xl">
                <User className="w-5 h-5" />
              </div>
              <div className="text-left">
                <div className="text-sm">Continue as User</div>
                <div className="text-xs text-brand-200 font-normal">Customer & Service Provider Portals</div>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition" />
          </Link>

          {/* Quick Direct Customer / Provider Login Options */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <Link
              to="/login/customer"
              className="flex items-center justify-center gap-2 p-3 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl border border-slate-200 text-xs font-semibold transition"
            >
              <LogIn className="w-3.5 h-3.5 text-brand-600" />
              Customer Login
            </Link>
            <Link
              to="/login/provider"
              className="flex items-center justify-center gap-2 p-3 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl border border-slate-200 text-xs font-semibold transition"
            >
              <LogIn className="w-3.5 h-3.5 text-emerald-600" />
              Provider Login
            </Link>
          </div>

          <div className="pt-2">
            <Link
              to="/select-role"
              className="w-full flex items-center justify-center gap-2 py-3 px-4 border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold rounded-2xl text-xs transition"
            >
              <UserPlus className="w-4 h-4 text-slate-500" />
              Create an Account
            </Link>
          </div>
        </div>

        {/* Dedicated Administrator Login Entry */}
        <div className="mt-8 pt-6 border-t border-slate-100">
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900 transition py-1.5 px-3 rounded-lg hover:bg-slate-100"
          >
            <ShieldCheck className="w-4 h-4 text-brand-600" />
            Administrator Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default MainLogin;
