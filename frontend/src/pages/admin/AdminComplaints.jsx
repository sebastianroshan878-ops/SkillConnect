import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import { AlertCircle, CheckCircle2, MessageSquare, Loader2, Send } from 'lucide-react';

const AdminComplaints = () => {
  const { token } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  // Response Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [adminResponse, setAdminResponse] = useState('');
  const [status, setStatus] = useState('resolved');
  const [submitting, setSubmitting] = useState(false);

  const fetchComplaints = () => {
    setLoading(true);
    fetch('/api/admin/complaints', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setComplaints(data.complaints || []);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const openResponseModal = (c) => {
    setSelectedComplaint(c);
    setAdminResponse(c.adminResponse || '');
    setStatus(c.status === 'submitted' ? 'in_review' : c.status);
    setIsModalOpen(true);
  };

  const handleResponseSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const res = await fetch(`/api/admin/complaints/${selectedComplaint._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status, adminResponse })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Update failed');

      setIsModalOpen(false);
      fetchComplaints();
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
          <h1 className="text-2xl font-bold text-white">Dispute & Complaint Resolution</h1>
          <p className="text-xs text-slate-400 mt-1">
            Resolve escalated customer and provider grievances, assign priority, and record binding platform determinations
          </p>
        </div>

        <div className="px-6 sm:px-8 pt-8">
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
            </div>
          ) : complaints.length === 0 ? (
            <div className="text-center py-16 bg-slate-900 rounded-3xl border border-slate-800 p-8">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-300">No Open Complaints</h3>
              <p className="text-xs text-slate-500 mt-1">
                All platform disputes have been resolved or dismissed.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {complaints.map((c) => (
                <div
                  key={c._id}
                  className="bg-slate-900 rounded-2xl p-6 border border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6"
                >
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="font-mono text-xs text-slate-400">#{c.complaintNumber}</span>
                      <StatusBadge status={c.status} />
                      <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-amber-400">
                        Priority: {c.priority}
                      </span>
                      <span className="text-slate-600">•</span>
                      <span className="text-xs text-slate-400">
                        Filed by: <strong className="text-white">{c.complainant?.name}</strong> ({c.complainantRole})
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-white mb-1">{c.subject}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed bg-slate-950 p-3 rounded-xl border border-slate-800 mb-3">
                      {c.description}
                    </p>

                    {c.adminResponse && (
                      <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-xs text-indigo-200">
                        <strong className="block font-bold mb-0.5 text-indigo-300">
                          Admin Resolution Determination:
                        </strong>
                        <p>{c.adminResponse}</p>
                      </div>
                    )}
                  </div>

                  <div className="flex-shrink-0">
                    <button
                      onClick={() => openResponseModal(c)}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Resolve Dispute
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Response Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Resolve Platform Complaint"
      >
        <form onSubmit={handleResponseSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Update Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 bg-white"
            >
              <option value="in_review">In Review (Investigating)</option>
              <option value="resolved">Resolved (Resolution Accepted)</option>
              <option value="dismissed">Dismissed (No Policy Violation)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Official Admin Response / Determination *
            </label>
            <textarea
              required
              rows="4"
              value={adminResponse}
              onChange={(e) => setAdminResponse(e.target.value)}
              placeholder="Record the official resolution, refund terms, or corrective actions taken..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            ></textarea>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow transition flex items-center gap-1.5"
            >
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Record Resolution'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminComplaints;

