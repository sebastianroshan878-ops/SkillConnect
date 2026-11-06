import React from 'react';
import { Link } from 'react-router-dom';
import { Wrench, Shield, CheckCircle2, Lock } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          {/* Brand */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-brand-500 flex items-center justify-center text-white font-bold">
                <Wrench className="w-5 h-5" />
              </div>
              <span className="text-xl font-extrabold tracking-tight text-white">
                Skill<span className="text-brand-400">Connect</span>
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed mb-4">
              Enterprise on-demand services platform connecting verified local service professionals with homeowners and businesses.
            </p>
            <div className="flex items-center gap-2 text-xs text-emerald-400">
              <Shield className="w-4 h-4" />
              <span>Admin Verified & Background Checked</span>
            </div>
          </div>

          {/* Customer links */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">For Customers</h4>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li><Link to="/customer/services" className="hover:text-white transition">Browse Services</Link></li>
              <li><Link to="/customer/bookings" className="hover:text-white transition">My Bookings</Link></li>
              <li><Link to="/login/customer" className="hover:text-white transition">Customer Sign In</Link></li>
              <li><Link to="/register/customer" className="hover:text-white transition">Create Customer Account</Link></li>
            </ul>
          </div>

          {/* Provider links */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">For Service Providers</h4>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li><Link to="/register/provider" className="hover:text-white transition">Join as a Professional</Link></li>
              <li><Link to="/login/provider" className="hover:text-white transition">Provider Portal Sign In</Link></li>
              <li><Link to="/provider/verification-status" className="hover:text-white transition">Verification Status</Link></li>
              <li><Link to="/provider/earnings" className="hover:text-white transition">Earnings & Payouts</Link></li>
            </ul>
          </div>

          {/* Security & Admin */}
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Security & Administration</h4>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li><Link to="/admin/login" className="flex items-center gap-1.5 hover:text-white transition"><Lock className="w-3.5 h-3.5 text-brand-400" /> Admin Console</Link></li>
              <li><span className="text-slate-500">256-bit SSL JWT Encryption</span></li>
              <li><span className="text-slate-500">Strict Role-Based Access (RBAC)</span></li>
              <li><span className="text-slate-500">Protected API Endpoints</span></li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© {new Date().getFullYear()} SkillConnect Platform Inc. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <span>Privacy Policy</span>
            <span>Terms of Service</span>
            <span>Trust & Safety</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
