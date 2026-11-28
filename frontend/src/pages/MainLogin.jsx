import React from 'react';
import { Link } from 'react-router-dom';
import { User, ShieldCheck, ArrowRight, UserPlus, LogIn } from 'lucide-react';
import GoogleLoginButton from '../components/GoogleLoginButton';

const MainLogin = () => {
  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-[#EEF5FF] via-[#F4F8FC] to-[#FFFFFF] dark:from-[#0B0F19] dark:via-[#0F172A] dark:to-[#0B0F19] transition-colors duration-200">
      <div className="max-w-md w-full bg-white dark:bg-[#111827] rounded-3xl shadow-apple-lg border border-slate-200/80 dark:border-[#1F2E45] p-8 sm:p-10 text-center relative backdrop-blur-xl">
        {/* Apple-styled Logo */}
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-[#0071E3] to-[#2997FF] flex items-center justify-center text-white shadow-apple-md font-extrabold text-2xl">
            S
          </div>
        </div>

        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white">
          Welcome to SkillConnect
        </h2>
        <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          Sign in to access your tailored marketplace experience
        </p>

        {/* Primary User Actions */}
        <div className="mt-8 space-y-4">
          {/* Continue as User (Role Selection Entry) */}
          <Link
            to="/select-role"
            className="w-full flex items-center justify-between p-4 bg-[#0071E3] hover:bg-[#0077ED] text-white font-semibold rounded-full shadow-apple-sm active:scale-95 transition-all group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/15 rounded-full">
                <User className="w-4 h-4" />
              </div>
              <div className="text-left">
                <div className="text-sm font-bold">Continue as User</div>
                <div className="text-[11px] text-blue-100 font-normal">Customer & Service Provider Portals</div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-white group-hover:translate-x-1 transition-transform mr-1" />
          </Link>

          {/* Quick Direct Customer / Provider Login Options */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <Link
              to="/login/customer"
              className="flex items-center justify-center gap-2 py-3 px-3 bg-slate-50 dark:bg-[#151F32] hover:bg-slate-100 dark:hover:bg-[#1a273f] text-slate-700 dark:text-slate-200 rounded-full border border-slate-200/80 dark:border-[#1F2E45] text-xs font-bold transition active:scale-95"
            >
              <LogIn className="w-3.5 h-3.5 text-[#0071E3] dark:text-[#2997FF]" />
              Customer Login
            </Link>
            <Link
              to="/login/provider"
              className="flex items-center justify-center gap-2 py-3 px-3 bg-slate-50 dark:bg-[#151F32] hover:bg-slate-100 dark:hover:bg-[#1a273f] text-slate-700 dark:text-slate-200 rounded-full border border-slate-200/80 dark:border-[#1F2E45] text-xs font-bold transition active:scale-95"
            >
              <LogIn className="w-3.5 h-3.5 text-purple-500" />
              Provider Login
            </Link>
          </div>

          {/* Google Sign-in */}
          <div className="pt-2">
            <GoogleLoginButton role="customer" buttonText="Continue with Google" />
          </div>

          <div className="pt-1">
            <Link
              to="/select-role"
              className="w-full flex items-center justify-center gap-2 py-3 px-4 border border-slate-200 dark:border-[#1F2E45] bg-transparent hover:bg-slate-50 dark:hover:bg-[#151F32] text-slate-700 dark:text-slate-300 font-semibold rounded-full text-xs transition"
            >
              <UserPlus className="w-3.5 h-3.5 text-slate-400" />
              New to SkillConnect? Create an Account
            </Link>
          </div>
        </div>

        {/* Dedicated Administrator Login Link */}
        <div className="mt-8 pt-6 border-t border-slate-100 dark:border-[#1F2E45]">
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition py-1.5 px-3.5 rounded-full hover:bg-slate-100 dark:hover:bg-[#151F32]"
          >
            <ShieldCheck className="w-4 h-4 text-[#0071E3] dark:text-[#2997FF]" />
            Administrator Console Access
          </Link>
        </div>
      </div>
    </div>
  );
};

export default MainLogin;
