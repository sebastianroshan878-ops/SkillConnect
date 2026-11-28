import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, CheckCircle2, ArrowRight } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-[#07070B] text-slate-400 border-t border-purple-500/15 transition-colors duration-200 relative z-10">
      {/* Top assurance bar */}
      <div className="border-b border-purple-500/10 bg-[#0E0D17]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-purple-950/70 text-purple-400 border border-purple-500/30 flex items-center justify-center shrink-0 shadow-[0_0_10px_rgba(147,51,234,0.3)]">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-white">Admin Verified Professionals</p>
                <p className="text-slate-400">Strict government ID & skill background verification</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-indigo-950/70 text-indigo-400 border border-indigo-500/30 flex items-center justify-center shrink-0 shadow-[0_0_10px_rgba(99,102,241,0.3)]">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-white">Transparent Quotations</p>
                <p className="text-slate-400">Agreed upfront estimates with no hidden surprise costs</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-violet-950/70 text-violet-400 border border-violet-500/30 flex items-center justify-center shrink-0 shadow-[0_0_10px_rgba(139,92,246,0.3)]">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-white">Enterprise Data Privacy</p>
                <p className="text-slate-400">256-bit encrypted sessions & masked contact privacy</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main footer directory */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8 mb-10">
          {/* Brand Column */}
          <div className="md:col-span-2 space-y-4">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-purple-600 via-violet-600 to-indigo-600 flex items-center justify-center text-white font-extrabold text-lg shadow-[0_0_15px_rgba(147,51,234,0.45)]">
                S
              </div>
              <div>
                <span className="text-lg font-bold tracking-tight text-white">
                  Skill<span className="text-purple-400">Connect</span>
                </span>
                <p className="text-[10px] text-slate-400 font-medium tracking-tight">
                  Find Skills. Connect Locally.
                </p>
              </div>
            </Link>

            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              India's premier marketplace for local trade specialists, technicians, and freelancers.
              Connect with vetted electricians, plumbers, carpenters, and technical experts in seconds.
            </p>

            <div className="pt-2">
              <Link
                to="/select-role"
                className="btn-purple-glow inline-flex items-center gap-1.5 px-4 py-2 text-white text-xs font-semibold rounded-full active:scale-95 transition"
              >
                <span>Get Started Now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Column 1: For Customers */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">
              For Customers
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/customer/services" className="hover:text-purple-300 transition">
                  Find Local Services
                </Link>
              </li>
              <li>
                <Link to="/customer/bookings" className="hover:text-purple-300 transition">
                  My Service Bookings
                </Link>
              </li>
              <li>
                <Link to="/customer/messages" className="hover:text-purple-300 transition">
                  Direct Messages & Quotes
                </Link>
              </li>
              <li>
                <Link to="/login/customer" className="hover:text-purple-300 transition">
                  Customer Portal Sign In
                </Link>
              </li>
              <li>
                <Link to="/register/customer" className="hover:text-purple-300 transition">
                  Create Customer Account
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: For Providers */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">
              For Service Providers
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/register/provider" className="hover:text-purple-300 transition">
                  Join as a Professional
                </Link>
              </li>
              <li>
                <Link to="/login/provider" className="hover:text-purple-300 transition">
                  Provider Portal Sign In
                </Link>
              </li>
              <li>
                <Link to="/provider/verification-status" className="hover:text-purple-300 transition">
                  Admin Verification Gate
                </Link>
              </li>
              <li>
                <Link to="/provider/earnings" className="hover:text-purple-300 transition">
                  Earnings & Quotations
                </Link>
              </li>
              <li>
                <Link to="/provider/documents" className="hover:text-purple-300 transition">
                  Upload ID Credentials
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Platform & Admin */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3">
              Governance & Admin
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/admin/login" className="inline-flex items-center gap-1.5 text-slate-300 hover:text-purple-300 font-semibold transition">
                  <Lock className="w-3.5 h-3.5 text-purple-400" />
                  Administrator Portal
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-purple-300 transition">
                  Privacy Policy (DPDP Act)
                </Link>
              </li>
              <li>
                <Link to="/terms-of-service" className="hover:text-purple-300 transition">
                  Terms of Service
                </Link>
              </li>
              <li>
                <span className="text-slate-400">
                  Ulikkal & Kannur Registry
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 border-t border-purple-500/10 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <p>© {new Date().getFullYear()} SkillConnect Platform. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1 text-slate-400">
              Crafted for Local Communities
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
