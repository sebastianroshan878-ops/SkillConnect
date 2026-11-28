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
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  Info,
  RefreshCw,
  Search,
  ExternalLink,
  ChevronRight,
  Camera,
  Award,
  Sparkles,
  History,
  ShieldAlert,
  UserCheck
} from 'lucide-react';

const AdminVerifications = () => {
  const { token, user } = useAuth();
  const [verifications, setVerifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  // Decision Modal State
  const [decisionModalOpen, setDecisionModalOpen] = useState(false);
  const [selectedReq, setSelectedReq] = useState(null);
  const [actionType, setActionType] = useState('approve'); // approve, reject, request_info
  const [adminNotes, setAdminNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [additionalInfoRequested, setAdditionalInfoRequested] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Document Inspection Modal State
  const [inspectDoc, setInspectDoc] = useState(null);
  const [inspectModalOpen, setInspectModalOpen] = useState(false);

  // Selfie Inspection Modal State
  const [inspectSelfieUrl, setInspectSelfieUrl] = useState(null);
  const [selfieModalOpen, setSelfieModalOpen] = useState(false);

  const fetchVerifications = () => {
    setLoading(true);
    let url = `/api/admin/verifications?`;
    if (statusFilter && statusFilter !== 'all') {
      url += `status=${statusFilter}`;
    }

    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setVerifications(data.verifications || []);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchVerifications();
  }, [statusFilter]);

  const openDecisionModal = (reqItem, action) => {
    setSelectedReq(reqItem);
    setActionType(action);
    setAdminNotes('');
    setRejectionReason('');
    setAdditionalInfoRequested('');
    setDecisionModalOpen(true);
  };

  const handleDecisionSubmit = async (e) => {
    e.preventDefault();
    if (!selectedReq) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/verifications/${selectedReq._id}/decision`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          action: actionType,
          notes: adminNotes,
          reason: rejectionReason,
          additionalInfoRequested
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Action failed');

      setDecisionModalOpen(false);
      fetchVerifications();
    } catch (err) {
      alert(err.message || 'Error processing verification decision');
    } finally {
      setSubmitting(false);
    }
  };

  const openDocInspection = (doc) => {
    setInspectDoc(doc);
    setInspectModalOpen(true);
  };

  const openSelfieInspection = (url) => {
    setInspectSelfieUrl(url);
    setSelfieModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#F4F6FB] dark:bg-[#0B1120] text-slate-800 dark:text-slate-100 flex transition-colors duration-200">
      <Sidebar role="admin" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        {/* Top Header Card */}
        <div className="bg-white dark:bg-[#111C2E] border-b border-slate-200/80 dark:border-[#1F2E45] px-6 py-5 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <span>Members & KYC</span>
                <span>/</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">KYC Verifications</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                Provider Identity & Resume Verification Center
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                Inspect authorized KYC identity signals, masked IDs, parsed resumes, trade skills, and live camera consistency before activating marketplace access.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-purple-500/30 text-xs bg-[#161524] text-white font-semibold focus:outline-none"
              >
                <option value="all">All Verification Statuses</option>
                <option value="pending">Pending</option>
                <option value="resume_under_review">Resume Under Review</option>
                <option value="additional_info_required">Info Requested</option>
                <option value="verified">Verified</option>
                <option value="rejected">Rejected</option>
              </select>

              <button
                onClick={fetchVerifications}
                className="px-3.5 py-2 rounded-xl bg-purple-600/30 hover:bg-purple-600/50 border border-purple-500/30 text-xs font-bold text-white transition flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Verification Queue List */}
        <div className="px-6 sm:px-8 pt-8 space-y-6">
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
            </div>
          ) : verifications.length === 0 ? (
            <div className="text-center py-20 bg-[#12111D] rounded-3xl border border-purple-500/20 p-8 shadow-sm">
              <CheckCircle2 className="w-14 h-14 text-emerald-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-white">Verification Queue is Clear</h3>
              <p className="text-xs text-slate-400 mt-1">
                There are no pending applications matching the selected filter.
              </p>
            </div>
          ) : (
            verifications.map((item) => (
              <div
                key={item._id}
                className="bg-[#12111D] rounded-3xl p-6 border border-purple-500/20 shadow-lg space-y-5"
              >
                {/* Header: Provider Info & Action Buttons */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-purple-500/15">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-500/30 text-purple-300 font-extrabold flex items-center justify-center text-base flex-shrink-0">
                      {item.provider?.name?.charAt(0) || 'P'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-white">{item.provider?.name}</h3>
                        <StatusBadge status={item.status} />
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Email: <strong className="text-slate-200">{item.provider?.email}</strong> •
                        Phone: {item.provider?.phone || 'N/A'} •
                        Category: <strong className="text-purple-300">{item.categoryName}</strong> •
                        ID: <span className="font-mono text-[11px] text-slate-400">{item.provider?._id}</span>
                      </p>
                    </div>
                  </div>

                  {/* Decision Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => openDecisionModal(item, 'approve')}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" /> Approve & Activate
                    </button>
                    <button
                      onClick={() => openDecisionModal(item, 'request_info')}
                      className="px-3.5 py-2 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                    >
                      <Info className="w-4 h-4" /> Request Info
                    </button>
                    <button
                      onClick={() => openDecisionModal(item, 'reject')}
                      className="px-3.5 py-2 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                    >
                      <X className="w-4 h-4" /> Reject
                    </button>
                  </div>
                </div>

                {/* 3-Column Inspection Grid: Identity, Resume, Live Selfie */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Card 1: Identity KYC Signal */}
                  <div className="p-4 rounded-2xl bg-[#161524] border border-purple-500/15 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-purple-400" /> Identity KYC Signal
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/20 uppercase">
                        {item.identityVerification?.provider || 'KYC Provider'}
                      </span>
                    </div>

                    <div className="space-y-1 text-xs pt-1">
                      <p className="text-slate-400">
                        Masked ID: <strong className="font-mono text-white">{item.identityVerification?.maskedIdNumber || 'Not submitted'}</strong>
                      </p>
                      <p className="text-slate-400">
                        Status: <strong className="text-emerald-400">{item.identityVerification?.status}</strong>
                      </p>
                      {item.identityVerification?.referenceId && (
                        <p className="text-[11px] font-mono text-slate-500 truncate">
                          Ref: {item.identityVerification.referenceId}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Card 2: Resume Security & Skills */}
                  <div className="p-4 rounded-2xl bg-[#161524] border border-purple-500/15 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <FileCheck className="w-4 h-4 text-purple-400" /> Resume & Skills
                      </span>
                      <span className="text-xs font-bold text-emerald-400">
                        {item.resumeVerification?.completenessScore || 0}% Complete
                      </span>
                    </div>

                    <div className="space-y-1 text-xs pt-1">
                      <p className="text-slate-400">
                        Status: <strong className="text-purple-300">{item.resumeVerification?.status || 'Pending'}</strong>
                      </p>
                      <p className="text-slate-400">
                        Experience: <strong>{item.resumeVerification?.experienceYears || 0} years</strong>
                      </p>
                      {item.resumeVerification?.detectedSkills?.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {item.resumeVerification.detectedSkills.slice(0, 4).map((sk, idx) => (
                            <span key={idx} className="px-2 py-0.5 rounded text-[10px] bg-purple-500/10 text-purple-300 border border-purple-500/20">
                              {sk}
                            </span>
                          ))}
                          {item.resumeVerification.detectedSkills.length > 4 && (
                            <span className="text-[10px] text-slate-400">
                              +{item.resumeVerification.detectedSkills.length - 4} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {item.resumeVerification?.viewUrl && (
                      <div className="pt-2 flex justify-end">
                        <button
                          onClick={() =>
                            openDocInspection({
                              title: `${item.provider?.name} Resume`,
                              viewUrl: item.resumeVerification.viewUrl,
                              mimeType: 'application/pdf'
                            })
                          }
                          className="px-3 py-1 bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 rounded-lg text-xs font-bold transition flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" /> Inspect Resume
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Card 3: Live Camera Selfie */}
                  <div className="p-4 rounded-2xl bg-[#161524] border border-purple-500/15 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Camera className="w-4 h-4 text-purple-400" /> Live Camera Selfie
                      </span>
                      <span className="text-xs font-bold text-purple-300">
                        {item.liveSelfieVerification?.livenessScore || 0}% Liveness
                      </span>
                    </div>

                    <div className="space-y-1 text-xs pt-1">
                      <p className="text-slate-400">
                        Face Match Confidence: <strong>{item.liveSelfieVerification?.faceMatchConfidence || 0}%</strong>
                      </p>
                      <p className="text-slate-400">
                        Signal: <strong className="text-emerald-400 uppercase">{item.consistencyReview?.photoConsistencySignal || 'Pending'}</strong>
                      </p>
                    </div>

                    {item.liveSelfieVerification?.viewUrl && (
                      <div className="pt-2 flex justify-end">
                        <button
                          onClick={() => openSelfieInspection(item.liveSelfieVerification.viewUrl)}
                          className="px-3 py-1 bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 rounded-lg text-xs font-bold transition flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" /> View Selfie
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Direct Document Uploads (Government ID & Resume) */}
                {(item.governmentId?.frontUrl || item.resumeDocument?.filename) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    {item.governmentId?.frontUrl && (
                      <div className="p-3.5 rounded-2xl bg-[#161524] border border-purple-500/15 flex items-center justify-between">
                        <div>
                          <div className="text-xs font-bold text-white flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
                            {item.governmentId.idType || 'Government ID Proof'}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Masked ID: <span className="font-mono text-purple-300">{item.governmentId.idNumberMasked || 'N/A'}</span>
                            {item.governmentId.dpdpConsentGiven && (
                              <span className="ml-2 text-[10px] text-emerald-400 font-semibold">• DPDP Consented</span>
                            )}
                          </div>
                        </div>
                        <a
                          href={item.governmentId.frontUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1 bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 rounded-lg text-xs font-bold transition flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" /> View ID File
                        </a>
                      </div>
                    )}

                    {item.resumeDocument?.filename && (
                      <div className="p-3.5 rounded-2xl bg-[#161524] border border-purple-500/15 flex items-center justify-between">
                        <div className="overflow-hidden">
                          <div className="text-xs font-bold text-white flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-purple-400" />
                            Uploaded Resume
                          </div>
                          <div className="text-[11px] text-slate-400 truncate mt-0.5">
                            {item.resumeDocument.originalName || item.resumeDocument.filename}
                          </div>
                        </div>
                        <a
                          href={item.resumeDocument.url || `/uploads/${item.resumeDocument.filename}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1 bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 rounded-lg text-xs font-bold transition flex items-center gap-1 flex-shrink-0 ml-2"
                        >
                          <Eye className="w-3.5 h-3.5" /> Download
                        </a>
                      </div>
                    )}
                  </div>
                )}

                {/* Additional Info / Rejection Notes if set */}
                {item.additionalInfoRequested && (
                  <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
                    <strong>Pending Additional Information Requested:</strong> "{item.additionalInfoRequested}"
                  </div>
                )}
                {item.rejectionReason && (
                  <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
                    <strong>Rejection Reason:</strong> "{item.rejectionReason}"
                  </div>
                )}

                {/* Audit Review History */}
                {item.history && item.history.length > 0 && (
                  <div className="p-4 rounded-2xl bg-[#161524]/60 border border-purple-500/15 space-y-2">
                    <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-purple-400" /> Audit Review History
                    </span>
                    <div className="space-y-1.5 text-[11px] text-slate-400">
                      {item.history.map((h, hIdx) => (
                        <div key={hIdx} className="flex items-center justify-between border-b border-purple-500/10 pb-1">
                          <span>
                            <strong className="text-slate-200">{h.action}</strong> by {h.adminEmail || 'Admin'}
                            {h.notes ? ` • Note: ${h.notes}` : ''}
                          </span>
                          <span className="text-[10px] text-slate-500">{new Date(h.timestamp).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </main>

      {/* Decision Modal */}
      <Modal
        isOpen={decisionModalOpen}
        onClose={() => setDecisionModalOpen(false)}
        title={`Verification Decision: ${actionType.toUpperCase().replace('_', ' ')}`}
      >
        <form onSubmit={handleDecisionSubmit} className="space-y-4">
          <p className="text-xs text-slate-300">
            Provider: <strong className="text-white">{selectedReq?.provider?.name}</strong> ({selectedReq?.provider?.email})
          </p>

          {actionType === 'reject' && (
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Formal Rejection Reason *
              </label>
              <textarea
                required
                rows="3"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. Inconsistent photo evidence, expired qualifications..."
                className="w-full px-3 py-2 rounded-xl border border-purple-500/30 text-xs bg-[#161524] text-white"
              ></textarea>
            </div>
          )}

          {actionType === 'request_info' && (
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Additional Information / Documents Requested *
              </label>
              <textarea
                required
                rows="3"
                value={additionalInfoRequested}
                onChange={(e) => setAdditionalInfoRequested(e.target.value)}
                placeholder="e.g. Please provide updated workshop trade registration or retake photo with clear lighting..."
                className="w-full px-3 py-2 rounded-xl border border-purple-500/30 text-xs bg-[#161524] text-white"
              ></textarea>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              Internal Administrator Audit Notes
            </label>
            <textarea
              rows="2"
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Internal record notes logged for administrative compliance..."
              className="w-full px-3 py-2 rounded-xl border border-purple-500/30 text-xs bg-[#161524] text-white"
            ></textarea>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setDecisionModalOpen(false)}
              className="px-4 py-2 border border-purple-500/30 rounded-xl text-xs font-semibold text-slate-400"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`px-5 py-2 text-white rounded-xl text-xs font-bold shadow transition flex items-center gap-1.5 ${
                actionType === 'approve'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : actionType === 'reject'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-amber-600 hover:bg-amber-700'
              }`}
            >
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Confirm Decision'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Document Inspection Modal */}
      <Modal
        isOpen={inspectModalOpen}
        onClose={() => setInspectModalOpen(false)}
        title={inspectDoc ? `Inspect: ${inspectDoc.title}` : 'Document Inspection'}
      >
        {inspectDoc && (
          <div className="space-y-4">
            <div className="border border-purple-500/20 rounded-2xl overflow-hidden bg-black min-h-[350px] flex items-center justify-center">
              <iframe
                src={inspectDoc.viewUrl}
                title="Document Preview"
                className="w-full h-96 border-none"
              />
            </div>
            <div className="flex justify-between items-center">
              <a
                href={inspectDoc.viewUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-bold text-purple-400 flex items-center gap-1 hover:underline"
              >
                Open in New Tab <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                onClick={() => setInspectModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-purple-600 text-xs font-bold text-white"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Selfie Inspection Modal */}
      <Modal
        isOpen={selfieModalOpen}
        onClose={() => setSelfieModalOpen(false)}
        title="Live Camera Selfie Inspection"
      >
        {inspectSelfieUrl && (
          <div className="space-y-4 text-center">
            <div className="w-64 h-80 mx-auto rounded-3xl overflow-hidden border-2 border-purple-500/40 bg-black shadow-xl">
              <img
                src={inspectSelfieUrl}
                alt="Live Selfie"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex justify-center">
              <button
                onClick={() => setSelfieModalOpen(false)}
                className="px-6 py-2 rounded-xl bg-purple-600 text-xs font-bold text-white"
              >
                Close Preview
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminVerifications;
