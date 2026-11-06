import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import {
  Briefcase,
  Search,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Eye,
  Check,
  X,
  Loader2,
  MapPin,
  Star
} from 'lucide-react';

const AdminProviders = () => {
  const { token } = useAuth();
  const [providers, setProviders] = useState([]);
  const [verificationFilter, setVerificationFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Decision Modal
  const [decisionModalOpen, setDecisionModalOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [decisionStatus, setDecisionStatus] = useState('verified');
  const [rejectionReason, setRejectionReason] = useState('');
  const [submittingDecision, setSubmittingDecision] = useState(false);

  // Inspect Modal
  const [inspectModalOpen, setInspectModalOpen] = useState(false);

  const fetchProviders = () => {
    setLoading(true);
    let url = `/api/admin/providers?`;
    if (verificationFilter !== 'all') url += `verificationStatus=${verificationFilter}&`;
    if (search) url += `search=${encodeURIComponent(search)}&`;

    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setProviders(data.providers || []);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchProviders();
  }, [verificationFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchProviders();
  };

  const openDecisionModal = (provider, status) => {
    setSelectedProvider(provider);
    setDecisionStatus(status);
    setRejectionReason('');
    setDecisionModalOpen(true);
  };

  const handleDecisionSubmit = async (e) => {
    e.preventDefault();
    setSubmittingDecision(true);

    try {
      const res = await fetch(`/api/admin/providers/${selectedProvider._id}/verify`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          status: decisionStatus,
          rejectionReason
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Decision update failed');

      setDecisionModalOpen(false);
      fetchProviders();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmittingDecision(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      <Sidebar role="admin" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        <div className="bg-slate-900 border-b border-slate-800 px-6 py-6 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-white">Service Provider Governance</h1>
              <p className="text-xs text-slate-400 mt-1">
                Review applicant qualifications, verify trade credentials, and inspect ratings
              </p>
            </div>
          </div>

          {/* Filters & Search */}
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <form onSubmit={handleSearch} className="flex-1 relative">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
              <input
                type="text"
                placeholder="Search provider name, email, or category..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </form>

            <select
              value={verificationFilter}
              onChange={(e) => setVerificationFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              <option value="all">All Verification Statuses</option>
              <option value="pending">Pending Approvals</option>
              <option value="verified">Verified Professionals</option>
              <option value="rejected">Rejected Applicants</option>
            </select>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-8">
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
            </div>
          ) : providers.length === 0 ? (
            <div className="text-center py-16 bg-slate-900 rounded-3xl border border-slate-800 p-8">
              <Briefcase className="w-12 h-12 text-slate-700 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-300">No Providers Found</h3>
              <p className="text-xs text-slate-500 mt-1">No provider records match your filter.</p>
            </div>
          ) : (
            <div className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
                    <tr>
                      <th className="py-3.5 px-4">Provider</th>
                      <th className="py-3.5 px-4">Trade Specialty</th>
                      <th className="py-3.5 px-4">Experience & Rates</th>
                      <th className="py-3.5 px-4">Verification</th>
                      <th className="py-3.5 px-4">Ratings</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-slate-300">
                    {providers.map((p) => (
                      <tr key={p._id} className="hover:bg-slate-950/40">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-slate-800 font-bold flex items-center justify-center text-xs text-emerald-400">
                              {p.user?.name?.charAt(0) || 'P'}
                            </div>
                            <div>
                              <p className="font-bold text-white">{p.user?.name}</p>
                              <p className="text-[11px] text-slate-400">{p.user?.email}</p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-slate-200">
                            {p.serviceCategoryName || 'General Trade'}
                          </span>
                          <p className="text-[11px] text-slate-500 truncate max-w-xs">
                            {p.skills?.join(', ') || 'General Skills'}
                          </p>
                        </td>

                        <td className="py-3.5 px-4">
                          <p className="text-slate-300">{p.experienceYears} yrs experience</p>
                          <p className="text-[11px] text-emerald-400 font-semibold">
                            ${p.hourlyRate}/hr • Min: ${p.startingPrice}
                          </p>
                        </td>

                        <td className="py-3.5 px-4">
                          <StatusBadge status={p.verificationStatus} />
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1 text-amber-400 font-bold">
                            <Star className="w-3.5 h-3.5 fill-current" />
                            <span>{p.ratings?.average || 0}</span>
                            <span className="text-[11px] text-slate-500">
                              ({p.ratings?.count || 0})
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => {
                                setSelectedProvider(p);
                                setInspectModalOpen(true);
                              }}
                              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
                              title="Inspect Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {p.verificationStatus !== 'verified' && (
                              <button
                                onClick={() => openDecisionModal(p, 'verified')}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-[11px] transition flex items-center gap-1 shadow-sm"
                              >
                                <Check className="w-3 h-3" /> Approve
                              </button>
                            )}

                            {p.verificationStatus !== 'rejected' && (
                              <button
                                onClick={() => openDecisionModal(p, 'rejected')}
                                className="px-2.5 py-1 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/30 rounded-lg font-semibold text-[11px] transition flex items-center gap-1"
                              >
                                <X className="w-3 h-3" /> Reject
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Decision Modal */}
      <Modal
        isOpen={decisionModalOpen}
        onClose={() => setDecisionModalOpen(false)}
        title={decisionStatus === 'verified' ? 'Approve Service Provider' : 'Reject Application'}
      >
        <form onSubmit={handleDecisionSubmit} className="space-y-4">
          <p className="text-xs text-slate-600">
            You are setting <strong>{selectedProvider?.user?.name}</strong>'s status to{' '}
            <strong className="uppercase">{decisionStatus}</strong>.
          </p>

          {decisionStatus === 'rejected' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Rejection Reason (Visible to Provider) *
              </label>
              <textarea
                required
                rows="3"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Explain why the application was denied and what credentials need to be re-uploaded..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-600"
              ></textarea>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setDecisionModalOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingDecision}
              className={`px-5 py-2 text-white rounded-xl text-xs font-bold shadow transition flex items-center gap-1.5 ${
                decisionStatus === 'verified'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {submittingDecision ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : decisionStatus === 'verified' ? (
                'Confirm Approval'
              ) : (
                'Confirm Rejection'
              )}
            </button>
          </div>
        </form>
      </Modal>

      {/* Inspect Provider Modal */}
      <Modal
        isOpen={inspectModalOpen}
        onClose={() => setInspectModalOpen(false)}
        title="Inspect Provider Dossier"
        maxWidth="max-w-2xl"
      >
        {selectedProvider && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-700 font-bold flex items-center justify-center text-lg">
                {selectedProvider.user?.name?.charAt(0)}
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900">{selectedProvider.user?.name}</h4>
                <p className="text-slate-500">{selectedProvider.user?.email} • {selectedProvider.user?.phone}</p>
                <div className="mt-1 flex items-center gap-2">
                  <StatusBadge status={selectedProvider.verificationStatus} />
                  <span className="text-slate-400">•</span>
                  <span className="font-semibold text-emerald-600">{selectedProvider.serviceCategoryName}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="font-bold text-slate-700">Experience:</p>
                <p className="text-slate-600">{selectedProvider.experienceYears} Years in Trade</p>
              </div>
              <div>
                <p className="font-bold text-slate-700">Billing Rates:</p>
                <p className="text-slate-600">${selectedProvider.hourlyRate}/hr • Min: ${selectedProvider.startingPrice}</p>
              </div>
              <div className="col-span-2">
                <p className="font-bold text-slate-700">Specialized Skills:</p>
                <p className="text-slate-600">{selectedProvider.skills?.join(', ') || 'None specified'}</p>
              </div>
              <div className="col-span-2">
                <p className="font-bold text-slate-700">Professional Bio:</p>
                <p className="text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  {selectedProvider.bio || 'No bio provided'}
                </p>
              </div>
              <div className="col-span-2">
                <p className="font-bold text-slate-700">Service Location:</p>
                <p className="text-slate-600">
                  {selectedProvider.serviceLocation?.address}, {selectedProvider.serviceLocation?.city},{' '}
                  {selectedProvider.serviceLocation?.district}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setInspectModalOpen(false)}
                className="px-5 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold"
              >
                Close Dossier
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminProviders;
