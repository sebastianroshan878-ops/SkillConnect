import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import Modal from '../../components/Modal';
import {
  FileText,
  Upload,
  CheckCircle2,
  AlertCircle,
  Clock,
  Trash2,
  Eye,
  ShieldCheck,
  AlertTriangle,
  Loader2,
  FileCheck,
  Award,
  RefreshCw
} from 'lucide-react';

const ProviderDocuments = () => {
  const { token, user } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState({ error: '', success: '' });

  // Upload Form State
  const [docType, setDocType] = useState('id_proof');
  const [docTitle, setDocTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);

  // Document Preview Modal State
  const [previewDoc, setPreviewDoc] = useState(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const fetchDocuments = () => {
    setLoading(true);
    fetch('/api/documents/my', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setDocuments(data.documents || []);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      setFeedback({ error: 'File exceeds maximum limit of 10MB.', success: '' });
      setSelectedFile(null);
      return;
    }

    // Validate extension
    const allowed = ['.pdf', '.jpg', '.jpeg', '.png', '.webp'];
    const ext = '.' + file.name.split('.').pop().toLowerCase();
    if (!allowed.includes(ext)) {
      setFeedback({
        error: 'Only PDF, JPEG, PNG, and WebP files are permitted for verification.',
        success: ''
      });
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
    setFeedback({ error: '', success: '' });
    if (!docTitle) {
      setDocTitle(file.name.replace(/\.[^/.]+$/, ''));
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setFeedback({ error: 'Please choose a document file to upload.', success: '' });
      return;
    }

    setUploading(true);
    setFeedback({ error: '', success: '' });

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('documentType', docType);
    formData.append('title', docTitle);

    try {
      const res = await fetch('/api/documents/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to upload document.');
      }

      setFeedback({
        success: 'Document uploaded and analyzed with automated verification checks.',
        error: ''
      });
      setSelectedFile(null);
      setDocTitle('');
      fetchDocuments();
    } catch (err) {
      setFeedback({ error: err.message, success: '' });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (docId) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;

    try {
      const res = await fetch(`/api/documents/${docId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      fetchDocuments();
    } catch (err) {
      alert(err.message || 'Error deleting document');
    }
  };

  const openPreview = (doc) => {
    setPreviewDoc(doc);
    setIsPreviewOpen(true);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'verified':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" /> Verified
          </span>
        );
      case 'automated_checks_completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-xs font-bold border border-blue-200 dark:border-blue-800">
            <ShieldCheck className="w-3.5 h-3.5" /> Automated Checks Passed
          </span>
        );
      case 'under_manual_review':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-xs font-bold border border-amber-200 dark:border-amber-800">
            <Clock className="w-3.5 h-3.5" /> Under Manual Review
          </span>
        );
      case 'additional_info_required':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 text-xs font-bold border border-orange-200 dark:border-orange-800">
            <AlertCircle className="w-3.5 h-3.5" /> Additional Info Required
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-bold border border-rose-200 dark:border-rose-800">
            <AlertTriangle className="w-3.5 h-3.5" /> Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold">
            <Clock className="w-3.5 h-3.5" /> Pending Review
          </span>
        );
    }
  };

  const resumeDoc = documents.find((d) => d.documentType === 'resume');

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex transition-colors">
      <Sidebar role="provider" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        {/* Top Header Card */}
        <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-6 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                Secure Document & Resume Center
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Upload identity, trade credentials, and resumes. Files are encrypted with SHA-256 integrity verification.
              </p>
            </div>
            <button
              onClick={fetchDocuments}
              className="self-start sm:self-center px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>
        </div>

        <div className="px-6 sm:px-8 pt-8 max-w-6xl space-y-8">
          {/* Dedicated Resume / CV Card */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    Professional Resume / CV
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Provides clients and administrators with your verified work history and credentials.
                  </p>
                </div>
              </div>
              {resumeDoc && getStatusBadge(resumeDoc.status)}
            </div>

            {resumeDoc ? (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                    {resumeDoc.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {resumeDoc.originalFilename} • {(resumeDoc.fileSize / 1024).toFixed(1)} KB • Uploaded on {new Date(resumeDoc.createdAt).toLocaleDateString()}
                  </p>
                  {resumeDoc.aiVerificationReport && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md">
                        Confidence: {resumeDoc.aiVerificationReport.confidenceScore}%
                      </span>
                      {resumeDoc.aiVerificationReport.detectedSections?.length > 0 && (
                        <span className="text-slate-500 dark:text-slate-400">
                          Detected Sections: {resumeDoc.aiVerificationReport.detectedSections.join(', ')}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openPreview(resumeDoc)}
                    className="px-3.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold hover:bg-slate-300 dark:hover:bg-slate-600 transition flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Resume
                  </button>
                  <button
                    onClick={() => handleDelete(resumeDoc._id)}
                    className="px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-100 dark:hover:bg-rose-900/50 transition flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Replace / Delete
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center">
                <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  No resume currently uploaded
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Upload your CV below to boost your client booking rate and trust score.
                </p>
              </div>
            )}
          </div>

          {/* Upload New Document Card */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <h3 className="font-bold text-slate-900 dark:text-white text-base mb-1">
              Upload Verification Document
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
              Government ID, Trade Licenses, Address Proofs, or Experience Certificates.
            </p>

            {feedback.error && (
              <div className="mb-4 p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{feedback.error}</span>
              </div>
            )}

            {feedback.success && (
              <div className="mb-4 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>{feedback.success}</span>
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Document Category *
                  </label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500/20"
                  >
                    <option value="id_proof">Identity Proof (Aadhaar, Voter ID, Passport)</option>
                    <option value="address_proof">Address Proof (Utility Bill, Rental Agreement)</option>
                    <option value="resume">Resume / CV (PDF Curriculum Vitae)</option>
                    <option value="trade_license">Trade License / Govt Accreditation</option>
                    <option value="experience_certificate">Experience Certificate</option>
                    <option value="skill_certificate">Skill / Training Certificate</option>
                    <option value="other">Other Document</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Document Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="e.g. Aadhaar Card Front & Back"
                    className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Choose File (PDF, JPEG, PNG, WebP up to 10MB) *
                </label>
                <input
                  type="file"
                  required
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={handleFileChange}
                  className="w-full px-3 py-2 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 file:mr-4 file:py-1 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-brand-600 file:text-white hover:file:bg-brand-700"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-6 py-2.5 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm transition flex items-center gap-2"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Analyzing Authenticity...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" /> Upload & Verify
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Submitted Documents List */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <h3 className="font-bold text-slate-900 dark:text-white text-base mb-4">
              Your Document Portfolio ({documents.length})
            </h3>

            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-7 h-7 text-brand-600 animate-spin" />
              </div>
            ) : documents.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                No documents uploaded yet. Upload your credentials above for administrator approval.
              </div>
            ) : (
              <div className="space-y-3">
                {documents.map((doc) => (
                  <div
                    key={doc._id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center flex-shrink-0">
                        <FileCheck className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                            {doc.title}
                          </h4>
                          {getStatusBadge(doc.status)}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          Type: <span className="font-semibold">{doc.documentType}</span> • {(doc.fileSize / 1024).toFixed(1)} KB • {new Date(doc.createdAt).toLocaleDateString()}
                        </p>

                        {/* AI Inconsistency warnings if any */}
                        {doc.aiVerificationReport?.inconsistencyWarnings?.length > 0 && (
                          <div className="mt-1 text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            {doc.aiVerificationReport.inconsistencyWarnings[0]}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end md:self-center">
                      <button
                        onClick={() => openPreview(doc)}
                        className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> Preview
                      </button>
                      <button
                        onClick={() => handleDelete(doc._id)}
                        className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-100 flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Preview Modal */}
      <Modal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        title={previewDoc ? previewDoc.title : 'Document Preview'}
      >
        {previewDoc && (
          <div className="space-y-4">
            <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl text-xs text-slate-600 dark:text-slate-300">
              <p>Filename: <span className="font-semibold">{previewDoc.originalFilename}</span></p>
              <p>Document Type: <span className="font-semibold">{previewDoc.documentType}</span></p>
              <p>MIME Type: <span className="font-semibold">{previewDoc.mimeType}</span></p>
            </div>

            <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-900 min-h-[300px] flex items-center justify-center">
              {previewDoc.mimeType === 'application/pdf' ? (
                <iframe
                  src={previewDoc.viewUrl}
                  title="Document Preview"
                  className="w-full h-96 border-none"
                />
              ) : (
                <img
                  src={previewDoc.viewUrl}
                  alt="Document Preview"
                  className="max-h-96 max-w-full object-contain mx-auto"
                />
              )}
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setIsPreviewOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200"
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

export default ProviderDocuments;

