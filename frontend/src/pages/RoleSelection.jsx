import React from 'react';
import { Link } from 'react-router-dom';
import { User, Briefcase, ArrowLeft, ShieldCheck, LogIn, UserPlus } from 'lucide-react';

const RoleSelection = () => {
  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-[#EEF5FF] via-[#F4F8FC] to-[#FFFFFF] dark:from-[#0B0F19] dark:via-[#0F172A] dark:to-[#0B0F19] transition-colors duration-200">
      <div className="max-w-3xl w-full">
        {/* Navigation Header */}
        <div className="flex items-center justify-between mb-8">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition px-3.5 py-1.5 rounded-full hover:bg-slate-200/60 dark:hover:bg-[#151F32]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Entry
          </Link>
        </div>

        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-100/70 dark:bg-blue-950/70 border border-blue-200/90 dark:border-blue-900/60 text-[#0071E3] dark:text-[#2997FF] text-xs font-semibold mb-3">
            <ShieldCheck className="w-4 h-4" />
            <span>Join Verified Service Network</span>
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white">
            Choose Your Account Role
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            Select how you want to experience SkillConnect. You can book trusted local professionals or offer verified trade services.
          </p>
        </div>

        {/* The Two Roles */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Option A: Customer */}
          <div className="bg-white dark:bg-[#111827] rounded-3xl p-8 border border-slate-200/80 dark:border-[#1F2E45] shadow-apple-md hover:shadow-apple-lg transition-all duration-300 flex flex-col justify-between">
            <div>
              {/* Professional Icon */}
              <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900/40 text-[#0071E3] dark:text-[#2997FF] flex items-center justify-center mb-5 shadow-apple-sm">
                <User className="w-7 h-7" />
              </div>

              <div className="inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/60 text-[#0071E3] dark:text-[#2997FF] border border-blue-100 dark:border-blue-900/40 mb-2">
                Homeowner & Client
              </div>

              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Customer</h3>

              {/* Short Description */}
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-6">
                Hire verified local service specialists, track live job schedules, review completed work, make payments, and manage property maintenance safely.
              </p>
            </div>

            <div className="space-y-2.5 pt-4 border-t border-slate-100 dark:border-[#1F2E45]">
              <Link
                to="/login/customer"
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-[#0071E3] hover:bg-[#0077ED] text-white rounded-full text-xs font-bold shadow-apple-sm active:scale-95 transition-all"
              >
                <LogIn className="w-4 h-4" />
                Customer Login
              </Link>
              <Link
                to="/register/customer"
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-slate-50 dark:bg-[#151F32] hover:bg-slate-100 dark:hover:bg-[#1a273f] text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-[#1F2E45] rounded-full text-xs font-bold transition active:scale-95"
              >
                <UserPlus className="w-4 h-4" />
                Customer Register
              </Link>
            </div>
          </div>

          {/* Option B: Service Provider */}
          <div className="bg-white dark:bg-[#111827] rounded-3xl p-8 border border-slate-200/80 dark:border-[#1F2E45] shadow-apple-md hover:shadow-apple-lg transition-all duration-300 flex flex-col justify-between">
            <div>
              {/* Professional Icon */}
              <div className="w-14 h-14 rounded-2xl bg-purple-50 dark:bg-purple-950/60 border border-purple-100 dark:border-purple-900/40 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-5 shadow-apple-sm">
                <Briefcase className="w-7 h-7" />
              </div>

              <div className="inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-100 dark:border-purple-900/40 mb-2">
                Tradesperson & Professional
              </div>

              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Service Provider</h3>

              {/* Short Description */}
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-6">
                Showcase your portfolio, receive qualified service leads, accept bookings after admin verification, manage jobs, and build your local business reputation.
              </p>
            </div>

            <div className="space-y-2.5 pt-4 border-t border-slate-100 dark:border-[#1F2E45]">
              <Link
                to="/login/provider"
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-purple-600 hover:bg-purple-700 text-white rounded-full text-xs font-bold shadow-apple-sm active:scale-95 transition-all"
              >
                <LogIn className="w-4 h-4" />
                Provider Login
              </Link>
              <Link
                to="/register/provider"
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-slate-50 dark:bg-[#151F32] hover:bg-slate-100 dark:hover:bg-[#1a273f] text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-[#1F2E45] rounded-full text-xs font-bold transition active:scale-95"
              >
                <UserPlus className="w-4 h-4" />
                Provider Register
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Administrator notice */}
        <div className="text-center mt-10">
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 dark:text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Authorized Administrator Portal
          </Link>
        </div>
      </div>
    </div>
  );
};

export default RoleSelection;
