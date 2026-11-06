import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import StatusBadge from '../../components/StatusBadge';
import {
  ShieldCheck,
  ShieldAlert,
  Clock,
  Upload,
  FileText,
  Loader2,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

const ProviderVerificationStatus = () => {
  const { token, refreshUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Upload Doc Form
  const [docType, setDocType] = useState('trade_license');
  const [docName, setDocName] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState({ success: '', error: '' });

  const fetchProfileAndDocs = () => {
    setLoading(true);
    fetch('/api/provider/profile', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setProfile(data.profile);
          setDocuments(data.documents || []);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchProfileAndDocs();
  }, []);

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setFeedback({ error: 'Please choose a document file to upload.', success: '' });
      return;
    }

    setUploading(true);
    setFeedback({ success: '', error: '' });

    try {
      const formData = new FormData();
      formData.append('documentType', docType);
      formData.append('documentName', docName || file.name);
      formData.append('document', file);

      const res = await fetch('/api/provider/verification-documents', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Upload failed');

      setFeedback({
        success: 'Verification document uploaded! Status updated for administrative review.',
        error: ''
      });
      setFile(null);
      setDocName('');
      await refreshUser();
      fetchProfileAndDocs();
    } catch (err) {
      setFeedback({ error: err.message, success: '' });
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex">
        <Sidebar role="provider" />
        <div className="flex-1 lg:pl-64 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
        </div>
      </div>
    );
  }

  const status = profile?.verificationStatus || 'pending';

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex">
      <Sidebar role="provider" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        <div className="bg-slate-950 border-b border-slate-800 px-6 py-6 sm:px-8">
          <h1 className="text-2xl font-bold text-white">Provider Verification Status</h1>
          <p className="text-xs text-slate-400 mt-1">
            Verification criteria, review progress, and credential document management
          </p>
        </div>

        <div className="max-w-4xl px-6 sm:px-8 pt-8 space-y-8">
          {/* Main Status Hero Card */}
          <div className="bg-slate-950 rounded-3xl p-8 border border-slate-800 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-slate-800">
              <div className="flex items-center gap-4">
                <div
                  className={`w-16 h-16 rounded-2xl flex items-center justify-center ${
                    status === 'verified'
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : status === 'pending'
                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                  }`}
                >
                  {status === 'verified' && <ShieldCheck className="w-8 h-8" />}
                  {status === 'pending' && <Clock className="w-8 h-8" />}
                  {status === 'rejected' && <ShieldAlert className="w-8 h-8" />}
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h2 className="text-xl font-bold text-white">Application Status:</h2>
                    <StatusBadge status={status} />
                  </div>
                  <p className="text-xs text-slate-400">
                    Category: <strong className="text-slate-200">{profile?.serviceCategoryName}</strong>
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-6">
              {status === 'verified' && (
                <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-xs text-emerald-300">
                  <h4 className="font-bold text-sm mb-1 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    Account Fully Approved & Verified!
                  </h4>
                  <p className="leading-relaxed">
                    Your credentials have been validated by SkillConnect administrators. Your profile is public and you have full permission to accept incoming client booking requests.
                  </p>
                </div>
              )}

              {status === 'pending' && (
                <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-xs text-amber-300 space-y-2">
                  <h4 className="font-bold text-sm flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-400" />
                    Verification Currently in Progress
                  </h4>
                  <p className="leading-relaxed text-slate-300">
                    Our safety and compliance team is reviewing your professional qualifications.
                  </p>
                  <div className="p-3 bg-slate-900 rounded-xl border border-amber-500/20 text-[11px] text-amber-200">
                    ⚠️ <strong>Restricted Mode:</strong> While pending, you are blocked from accepting bookings until an administrator grants verification.
                  </div>
                </div>
              )}

              {status === 'rejected' && (
                <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-xs text-rose-300 space-y-2">
                  <h4 className="font-bold text-sm flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-400" />
                    Verification Rejected
                  </h4>
                  <p className="leading-relaxed text-slate-300">
                    Reason provided by administrator:{' '}
                    <strong className="text-white">
                      "{profile?.rejectionReason || 'Uploaded documentation was insufficient or expired.'}"
                    </strong>
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Please upload an updated trade license or government ID below to re-submit your profile for review.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Upload New Document Card */}
          <div className="bg-slate-950 rounded-3xl p-8 border border-slate-800 shadow-sm">
            <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
              <Upload className="w-5 h-5 text-emerald-400" />
              Upload Additional Verification Documents
            </h3>
            <p className="text-xs text-slate-400 mb-6">
              Attach state trade licenses, insurance certificates, or official skill accreditations.
            </p>

            {feedback.success && (
              <div className="p-3.5 mb-6 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
                {feedback.success}
              </div>
            )}
            {feedback.error && (
              <div className="p-3.5 mb-6 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                {feedback.error}
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                    Document Type *
                  </label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  >
                    <option value="trade_license">State / Municipal Trade License</option>
                    <option value="id_proof">Government Photo ID (Passport / Driver's License)</option>
                    <option value="skill_certificate">Vocational Skill Certificate</option>
                    <option value="address_proof">Proof of Workshop / Address</option>
                    <option value="other">Other Supporting Document</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                    Document Title
                  </label>
                  <input
                    type="text"
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                    placeholder="e.g. Master Plumber License 2026"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Choose File (PDF or Image) *
                </label>
                <input
                  type="file"
                  required
                  accept=".pdf,image/*"
                  onChange={(e) => setFile(e.target.files[0])}
                  className="w-full text-xs text-slate-400 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-slate-200 hover:file:bg-slate-700 cursor-pointer"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md transition flex items-center gap-2"
                >
                  {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  Submit Document for Verification
                </button>
              </div>
            </form>
          </div>

          {/* Uploaded Documents History */}
          <div className="bg-slate-950 rounded-3xl p-8 border border-slate-800 shadow-sm">
            <h3 className="text-base font-bold text-white mb-4">Submitted Documents</h3>
            {documents.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                No verification documents submitted yet.
              </p>
            ) : (
              <div className="space-y-3">
                {documents.map((doc) => (
                  <div
                    key={doc._id}
                    className="p-4 rounded-xl border border-slate-800 bg-slate-900 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-emerald-400" />
                      <div>
                        <h4 className="text-xs font-bold text-white">{doc.documentName}</h4>
                        <p className="text-[11px] text-slate-500 capitalize">
                          {doc.documentType.replace(/_/g, ' ')} • Submitted {new Date(doc.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={doc.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProviderVerificationStatus;
