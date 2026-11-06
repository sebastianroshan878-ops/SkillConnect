import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Wrench,
  ShieldCheck,
  Star,
  Users,
  CheckCircle,
  ArrowRight,
  Zap,
  Droplet,
  Sparkles,
  Paintbrush,
  Hammer,
  Search
} from 'lucide-react';

const Home = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/categories')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setCategories(data.categories || []);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-900 via-brand-950 to-slate-900 text-white pt-20 pb-28">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#818cf8_1px,transparent_1px)] [background-size:16px_16px]"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-500/10 border border-brand-400/30 text-brand-300 text-xs font-semibold uppercase tracking-wider mb-6">
            <ShieldCheck className="w-4 h-4 text-brand-400" />
            Verified & Background-Checked Service Professionals
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight max-w-4xl mx-auto leading-tight">
            Connecting You with <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 via-indigo-200 to-sky-400">Trusted Local Experts</span>
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto leading-relaxed">
            SkillConnect provides verified plumbers, electricians, carpenters, cleaners, and technical experts at transparent prices with instant booking.
          </p>

          {/* Quick CTA Buttons */}
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/customer/services"
              className="w-full sm:w-auto px-8 py-4 bg-brand-600 hover:bg-brand-500 text-white font-bold rounded-2xl shadow-xl shadow-brand-600/30 hover:scale-105 transition flex items-center justify-center gap-2"
            >
              <Search className="w-5 h-5" />
              Find a Service
            </Link>

            <Link
              to="/select-role"
              className="w-full sm:w-auto px-8 py-4 bg-white/10 hover:bg-white/20 text-white font-bold rounded-2xl backdrop-blur-md border border-white/20 hover:scale-105 transition flex items-center justify-center gap-2"
            >
              Get Started (Login / Register)
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>

          {/* Key Metric Highlights */}
          <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto border-t border-slate-800 pt-10">
            <div>
              <div className="text-3xl font-extrabold text-white">100%</div>
              <div className="text-xs text-slate-400 uppercase tracking-wider mt-1">Admin Verified</div>
            </div>
            <div>
              <div className="text-3xl font-extrabold text-white">4.9 / 5</div>
              <div className="text-xs text-slate-400 uppercase tracking-wider mt-1">Average Rating</div>
            </div>
            <div>
              <div className="text-3xl font-extrabold text-white">Instant</div>
              <div className="text-xs text-slate-400 uppercase tracking-wider mt-1">Booking Confirmation</div>
            </div>
            <div>
              <div className="text-3xl font-extrabold text-white">Role-Based</div>
              <div className="text-xs text-slate-400 uppercase tracking-wider mt-1">Secure Architecture</div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Preview */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <h2 className="text-3xl font-bold text-slate-900 tracking-tight">
            Popular Service Categories
          </h2>
          <p className="text-slate-600 text-sm mt-2">
            Explore certified trade specialties ready to assist you today.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {loading ? (
            <div className="col-span-full text-center py-12 text-slate-400">Loading categories...</div>
          ) : (
            categories.slice(0, 4).map((cat) => (
              <div
                key={cat._id}
                className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm hover:shadow-md transition group"
              >
                <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center font-bold mb-4 group-hover:scale-110 transition">
                  {cat.icon === 'Zap' && <Zap className="w-6 h-6" />}
                  {cat.icon === 'Droplet' && <Droplet className="w-6 h-6" />}
                  {cat.icon === 'Sparkles' && <Sparkles className="w-6 h-6" />}
                  {cat.icon === 'Paintbrush' && <Paintbrush className="w-6 h-6" />}
                  {!['Zap', 'Droplet', 'Sparkles', 'Paintbrush'].includes(cat.icon) && (
                    <Wrench className="w-6 h-6" />
                  )}
                </div>
                <h3 className="font-bold text-slate-900 text-lg mb-2">{cat.name}</h3>
                <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed">
                  {cat.description || 'Verified professionals specializing in high quality services.'}
                </p>
                <Link
                  to={`/customer/services?category=${cat._id}`}
                  className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1 group-hover:translate-x-1 transition"
                >
                  Browse Specialists <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Role Selection Feature Showcase */}
      <section className="bg-slate-900 text-white py-20 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-block px-3 py-1 bg-brand-500/20 text-brand-300 rounded-lg text-xs font-bold uppercase tracking-wider mb-4">
                Architecture Highlight
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-snug">
                Unified Portal with Tailored Dashboards for Every Role
              </h2>
              <p className="text-slate-300 text-sm mt-4 leading-relaxed">
                SkillConnect implements strict server-side Role-Based Access Control (RBAC). Customers, Service Providers, and Administrators each experience a specialized interface tailored to their exact workflow.
              </p>

              <div className="mt-8 space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-emerald-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <h4 className="text-sm font-bold text-white">Customer Dashboard</h4>
                    <p className="text-xs text-slate-400">Search vetted experts, book slots, message providers, track live progress, and review completed work.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-emerald-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <h4 className="text-sm font-bold text-white">Provider Dashboard with Verification Gate</h4>
                    <p className="text-xs text-slate-400">Manage incoming booking requests, set schedules, track net earnings, and maintain verified status.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-emerald-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <h4 className="text-sm font-bold text-white">Enterprise Administrator Suite</h4>
                    <p className="text-xs text-slate-400">Complete control: verify providers, moderate reviews, manage categories, resolve disputes, and monitor audit logs.</p>
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <Link
                  to="/select-role"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-500 text-white font-semibold rounded-xl text-sm transition"
                >
                  Choose Your Account Type <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="bg-slate-800/60 p-6 sm:p-8 rounded-3xl border border-slate-700/60 shadow-2xl space-y-4">
              <div className="flex items-center justify-between pb-4 border-b border-slate-700">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-rose-500"></div>
                  <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                  <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                </div>
                <span className="text-xs font-mono text-slate-400">RBAC Security Guard</span>
              </div>
              <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800">
                <p className="text-xs font-mono text-brand-300">GET /api/admin/dashboard-stats</p>
                <p className="text-xs font-mono text-emerald-400 mt-1">200 OK - Authorized Administrator</p>
              </div>
              <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800">
                <p className="text-xs font-mono text-brand-300">Customer trying /admin/*</p>
                <p className="text-xs font-mono text-rose-400 mt-1">403 Forbidden - Role Mismatch Blocked</p>
              </div>
              <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800">
                <p className="text-xs font-mono text-brand-300">Pending Provider accepting booking</p>
                <p className="text-xs font-mono text-amber-400 mt-1">403 Forbidden - Verification Required</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
