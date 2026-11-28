import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Calendar,
  Clock,
  DollarSign,
  Star,
  Search,
  Filter,
  ShieldCheck,
  Award,
  ArrowUpRight,
  User,
  Briefcase
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export default function ProviderCompletedJobs() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');

  useEffect(() => {
    fetchCompletedJobs();
  }, []);

  const fetchCompletedJobs = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const res = await fetch('/api/provider/completed-jobs', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setJobs(data.jobs || []);
      }
    } catch (err) {
      console.error('Error fetching completed jobs:', err);
      setError('Failed to load completed jobs history.');
    } finally {
      setLoading(false);
    }
  };

  const totalEarnings = jobs.reduce((sum, j) => sum + (j.totalPrice || j.price || 0), 0);
  const reviewedJobs = jobs.filter((j) => j.review && j.review.rating);
  const averageRating = reviewedJobs.length > 0
    ? (reviewedJobs.reduce((sum, j) => sum + j.review.rating, 0) / reviewedJobs.length).toFixed(1)
    : '5.0';

  const filteredJobs = jobs.filter((job) => {
    const titleMatch = (job.serviceTitle || job.service?.title || 'Service')
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const customerMatch = (job.customerName || job.customer?.name || '')
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesSearch = titleMatch || customerMatch;

    if (selectedFilter === 'reviewed') return matchesSearch && job.review;
    if (selectedFilter === 'otp_verified') return matchesSearch && job.isCompletionOtpVerified;
    return matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-in fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/80 mb-2">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Verified Work History</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Completed Jobs & Past Engagements
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Track all completed customer services, verified completion OTP records, earnings, and client ratings.
          </p>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-[#1F2E45] shadow-apple-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Total Completed
            </span>
            <div className="w-9 h-9 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-3">{jobs.length}</p>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 mt-1">
            <ShieldCheck className="w-3.5 h-3.5" /> 100% Platform Verified
          </span>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-[#1F2E45] shadow-apple-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Total Earnings
            </span>
            <div className="w-9 h-9 rounded-2xl bg-blue-100 dark:bg-blue-950/60 text-[#0071E3] dark:text-[#2997FF] flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-3">₹{totalEarnings.toLocaleString('en-IN')}</p>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
            Directly credited & verified
          </span>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-[#1F2E45] shadow-apple-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Client Rating
            </span>
            <div className="w-9 h-9 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-500 flex items-center justify-center">
              <Star className="w-5 h-5 fill-amber-500 text-amber-500" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-3">{averageRating} / 5.0</p>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
            Across {reviewedJobs.length} customer reviews
          </span>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-[#1F2E45] shadow-apple-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              OTP Verified
            </span>
            <div className="w-9 h-9 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-3">
            {jobs.filter((j) => j.isCompletionOtpVerified).length} / {jobs.length}
          </p>
          <span className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold mt-1 block">
            Secure two-factor validation
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white/70 dark:bg-[#111827]/70 backdrop-blur-xl p-3 rounded-2xl border border-slate-200/80 dark:border-[#1F2E45]">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search completed jobs or customer..."
            className="w-full pl-10 pr-4 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#151F32] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0071E3]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setSelectedFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              selectedFilter === 'all'
                ? 'bg-[#0071E3] text-white shadow-apple-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#151F32]'
            }`}
          >
            All ({jobs.length})
          </button>
          <button
            type="button"
            onClick={() => setSelectedFilter('reviewed')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              selectedFilter === 'reviewed'
                ? 'bg-[#0071E3] text-white shadow-apple-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#151F32]'
            }`}
          >
            Reviewed ({reviewedJobs.length})
          </button>
          <button
            type="button"
            onClick={() => setSelectedFilter('otp_verified')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              selectedFilter === 'otp_verified'
                ? 'bg-[#0071E3] text-white shadow-apple-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#151F32]'
            }`}
          >
            OTP Validated
          </button>
        </div>
      </div>

      {/* Jobs List */}
      {loading ? (
        <div className="p-16 text-center text-slate-500">
          <div className="w-8 h-8 border-2 border-[#0071E3] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm">Loading verified work history...</p>
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-[#1F2E45]">
          <Briefcase className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">No Completed Jobs Found</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            Once you finish accepted customer service bookings using the completion OTP verification, they will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredJobs.map((job) => {
            const dateStr = job.completionOtpVerifiedAt || job.updatedAt || job.bookingDate;
            const formattedDate = dateStr
              ? new Date(dateStr).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric'
                })
              : 'Recent';

            return (
              <div
                key={job._id}
                className="p-5 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-[#1F2E45] shadow-apple-sm hover:shadow-apple-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {job.service?.category?.name || job.category || 'General Service'}
                      </span>
                      <h4 className="text-base font-bold text-slate-900 dark:text-white">
                        {job.serviceTitle || job.service?.title || 'Service Delivery'}
                      </h4>
                    </div>
                    <span className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                      ₹{(job.totalPrice || job.price || 0).toLocaleString('en-IN')}
                    </span>
                  </div>

                  {/* Customer & Date */}
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mb-4 pb-3 border-b border-slate-100 dark:border-[#1F2E45]">
                    <div className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-[#0071E3]" />
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {job.customer?.name || job.customerName || 'Verified Customer'}
                      </span>
                    </div>
                    <span>•</span>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>{formattedDate}</span>
                    </div>
                    {job.engagementType && (
                      <>
                        <span>•</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 capitalize">
                          {job.engagementType.replace('_', ' ')}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Status & Badges */}
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/80">
                      <CheckCircle2 className="w-3 h-3" /> Completed
                    </span>
                    {job.isCompletionOtpVerified && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 dark:bg-blue-950/50 text-[#0071E3] dark:text-[#2997FF] border border-blue-200/80 dark:border-blue-800/80">
                        <ShieldCheck className="w-3 h-3" /> OTP Validated
                      </span>
                    )}
                  </div>

                  {/* Customer Review if present */}
                  {job.review ? (
                    <div className="p-3 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 text-xs">
                      <div className="flex items-center gap-1 mb-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-3.5 h-3.5 ${
                              star <= (job.review.rating || 5)
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300 dark:text-slate-600'
                            }`}
                          />
                        ))}
                        <span className="text-amber-800 dark:text-amber-300 font-bold ml-1">
                          {job.review.rating || 5}.0
                        </span>
                      </div>
                      {job.review.comment && (
                        <p className="text-slate-700 dark:text-slate-300 italic">
                          "{job.review.comment}"
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400 italic">No customer review submitted yet.</p>
                  )}
                </div>

                <div className="pt-3 mt-3 border-t border-slate-100 dark:border-[#1F2E45] flex items-center justify-between text-[11px] text-slate-400">
                  <span>Ref: {job._id.slice(-8).toUpperCase()}</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">Verified Payout</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
