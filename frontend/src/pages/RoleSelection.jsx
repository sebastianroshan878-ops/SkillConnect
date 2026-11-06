import React from 'react';
import { Link } from 'react-router-dom';
import { User, Briefcase, ArrowLeft, ShieldCheck, LogIn, UserPlus } from 'lucide-react';

const RoleSelection = () => {
  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50">
      <div className="max-w-3xl w-full">
        {/* Back Link */}
        <div className="mb-6">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Main Entry
          </Link>
        </div>

        <div className="text-center mb-10">
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Select Your Account Type
          </h2>
          <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto">
            Choose whether you are booking home and commercial services, or offering your professional trade expertise.
          </p>
        </div>

        {/* The Two Roles */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Option A: Customer */}
          <div className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-md hover:shadow-xl transition duration-300 flex flex-col justify-between">
            <div>
              {/* Professional Icon */}
              <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 text-brand-600 flex items-center justify-center mb-6">
                <User className="w-8 h-8" />
              </div>

              <div className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-indigo-50 text-brand-700 mb-2">
                Homeowner & Client
              </div>

              <h3 className="text-xl font-bold text-slate-900 mb-3">Customer</h3>

              {/* Short Description */}
              <p className="text-xs text-slate-500 leading-relaxed mb-6">
                Hire verified local service specialists, track live job schedules, review completed work, make payments, and manage property maintenance safely.
              </p>
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-100">
              <Link
                to="/login/customer"
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-sm transition"
              >
                <LogIn className="w-4 h-4" />
                Customer Login
              </Link>
              <Link
                to="/register/customer"
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition"
              >
                <UserPlus className="w-4 h-4" />
                Customer Register
              </Link>
            </div>
          </div>

          {/* Option B: Service Provider */}
          <div className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-md hover:shadow-xl transition duration-300 flex flex-col justify-between">
            <div>
              {/* Professional Icon */}
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center mb-6">
                <Briefcase className="w-8 h-8" />
              </div>

              <div className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 mb-2">
                Tradesperson & Professional
              </div>

              <h3 className="text-xl font-bold text-slate-900 mb-3">Service Provider</h3>

              {/* Short Description */}
              <p className="text-xs text-slate-500 leading-relaxed mb-6">
                Showcase your portfolio, receive qualified service leads, accept bookings after admin verification, manage jobs, and build your local business reputation.
              </p>
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-100">
              <Link
                to="/login/provider"
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition"
              >
                <LogIn className="w-4 h-4" />
                Service Provider Login
              </Link>
              <Link
                to="/register/provider"
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition"
              >
                <UserPlus className="w-4 h-4" />
                Provider Register
              </Link>
            </div>
          </div>
        </div>

        {/* Admin note */}
        <div className="mt-8 text-center">
          <Link
            to="/admin/login"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-600 transition"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Looking for Administrator access? Click here
          </Link>
        </div>
      </div>
    </div>
  );
};

export default RoleSelection;
