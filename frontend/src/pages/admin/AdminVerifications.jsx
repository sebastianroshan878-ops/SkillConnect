import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import {
  ShieldCheck,
  Clock,
  Check,
  X,
  FileText,
  Loader2,
  AlertCircle,
  Eye,
  CheckCircle2
} from 'lucide-react';

const AdminVerifications = () => {
  const { token } = useAuth();
  const [pendingProviders, setPendingProviders] = useState([]);
  const [loading, setLoading] = useState(true);

  // Reject / Reason Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchPending = () => {
    setLoading(true);
    fetch('/api/admin/providers?verificationStatus=pending', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setPendingProviders(data.providers || []);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchPending();
  }, []);

  const handleApprove = async (provider) => {
    try {
      const res = await fetch(`/api/admin/providers/${provider._id}/verify`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: 'verified' })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Approval failed');

      fetchPending();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const res = await fetch(`/api/admin/providers/${selectedProvider._id}/verify`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          status: 'rejected',
          rejectionReason: reason
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Rejection failed');

      setModalOpen(false);
      setReason('');
      fetchPending();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      <Sidebar role="admin" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        <div className="bg-slate-900 border-b border-slate-800 px-6 py-6 sm:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">Provider Verification Queue</h1>
              <p className="text-xs text-slate-400 mt-1">
                Validate trade licenses, certifications, and approve booking permissions
              </p>
            </div>
            <div className="px-3.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold flex items-center gap-2">
              <Clock className="w-4 h-4" />
              <span>{pendingProviders.length} Pending Review</span>
            </div>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-8">
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
            </div>
          ) : pendingProviders.length === 0 ? (
            <div className="text-center py-20 bg-slate-900 rounded-3xl border border-slate-800 p-8">
              <CheckCircle2 className="w-14 h-14 text-emerald-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-white">Verification Queue is Clear</h3>
              <p className="text-xs text-slate-400 mt-1">
                All submitted provider applications have been reviewed.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingProviders.map((p) => (
                <div
                  key={p._id}
                  className="bg-slate-900 rounded-2xl p-6 border border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 font-bold flex items-center justify-center text-sm flex-shrink-0">
                      {p.user?.name?.charAt(0) || 'P'}
                    </div>

                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-base font-bold text-white">{p.user?.name}</h3>
                        <StatusBadge status="pending" />
                      </div>

                      <p className="text-xs text-slate-400">
                        Email: <strong className="text-slate-300">{p.user?.email}</strong> • Phone:{' '}
                        {p.user?.phone || 'N/A'} • Applied: {new Date(p.createdAt).toLocaleDateString()}
                      </p>

                      <div className="mt-2 flex flex-wrap gap-2 text-xs">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-emerald-400 font-semibold">
                          Category: {p.serviceCategoryName}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300">
                          Experience: {p.experienceYears} Years
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300">
                          Rate: ${p.hourlyRate}/hr
                        </span>
                      </div>

                      {p.skills && p.skills.length > 0 && (
                        <p className="text-xs text-slate-400 mt-2">
                          Specialties: <span className="text-slate-300">{p.skills.join(', ')}</span>
                        </p>
                      )}

                      {p.bio && (
                        <p className="text-xs text-slate-400 italic mt-2 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                          "{p.bio}"
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Approve / Reject Actions */}
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <button
                      onClick={() => handleApprove(p)}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md transition flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      Approve & Verify
                    </button>

                    <button
                      onClick={() => {
                        setSelectedProvider(p);
                        setReason('');
                        setModalOpen(true);
                      }}
                      className="px-4 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-xl text-xs font-semibold transition flex items-center gap-1.5"
                    >
                      <X className="w-4 h-4" />
                      Reject Application
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Reject Reason Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Reject Provider Application"
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <p className="text-xs text-slate-600">
            Please record a formal rejection reason for <strong>{selectedProvider?.user?.name}</strong>.
            This feedback will guide them in uploading compliant documentation:
          </p>

          <textarea
            required
            rows="3"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Expired state license; missing government photo identification..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-600"
          ></textarea>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow transition flex items-center gap-1.5"
            >
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Confirm Rejection'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminVerifications;
