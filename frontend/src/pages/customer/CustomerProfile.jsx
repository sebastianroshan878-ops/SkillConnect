import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import TrustBadges from '../../components/TrustBadges';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  FileText,
  UploadCloud,
  ShieldCheck,
  Sparkles,
  Award
} from 'lucide-react';

const CustomerProfile = () => {
  const { user, token, refreshUser } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [street, setStreet] = useState(user?.address?.street || '');
  const [city, setCity] = useState(user?.address?.city || '');
  const [district, setDistrict] = useState(user?.address?.district || '');
  const [state, setState] = useState(user?.address?.state || '');
  const [postalCode, setPostalCode] = useState(user?.address?.postalCode || '');

  const [avatar, setAvatar] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || '');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ success: '', error: '' });

  // Resume Upload & Verification State
  const [resumeData, setResumeData] = useState(null);
  const [resumeFile, setResumeFile] = useState(null);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [resumeFeedback, setResumeFeedback] = useState({ success: '', error: '' });

  useEffect(() => {
    // Fetch user's existing resume if uploaded
    if (token) {
      fetch('/api/documents/resume', {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.resume) {
            setResumeData(data.resume);
          }
        })
        .catch(() => {});
    }
  }, [token]);

  const handleResumeUpload = async (e) => {
    e.preventDefault();
    if (!resumeFile) return;
    setUploadingResume(true);
    setResumeFeedback({ success: '', error: '' });

    try {
      const formData = new FormData();
      formData.append('document', resumeFile);
      formData.append('documentType', 'resume');

      const res = await fetch('/api/documents/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to upload resume');

      setResumeData(data.document);
      setResumeFeedback({ success: 'Resume parsed and verified successfully!', error: '' });
      await refreshUser();
    } catch (err) {
      setResumeFeedback({ error: err.message, success: '' });
    } finally {
      setUploadingResume(false);
    }
  };

  const handleAvatarChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setAvatar(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setFeedback({ success: '', error: '' });

    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('phone', phone);
      formData.append('address[street]', street);
      formData.append('address[city]', city);
      formData.append('address[district]', district);
      formData.append('address[state]', state);
      formData.append('address[postalCode]', postalCode);
      if (avatar) formData.append('avatar', avatar);

      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update profile');

      setFeedback({ success: 'Profile updated successfully!', error: '' });
      await refreshUser();
    } catch (err) {
      setFeedback({ error: err.message, success: '' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] text-slate-900 dark:text-white flex transition-colors duration-200">
      <Sidebar role="customer" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        <div className="bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-[#1F2E45] px-6 py-6 sm:px-8">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">My Profile & Verification</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage your personal contact details, residential service address, and verified credentials
          </p>
        </div>

        <div className="max-w-4xl px-6 sm:px-8 pt-8 space-y-8">
          <div className="bg-white dark:bg-[#111827] rounded-3xl p-8 border border-slate-200/80 dark:border-[#1F2E45] shadow-apple-sm">
            {feedback.success && (
              <div className="p-4 mb-6 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{feedback.success}</span>
              </div>
            )}
            {feedback.error && (
              <div className="p-4 mb-6 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600" />
                <span>{feedback.error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Profile Photo & Trust Badges */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 pb-6 border-b border-slate-100 dark:border-[#1F2E45]">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-[#0071E3] to-[#2997FF] text-white overflow-hidden flex items-center justify-center font-bold text-2xl shadow-apple-sm shrink-0">
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    user?.name?.charAt(0) || 'U'
                  )}
                </div>
                <div className="space-y-2">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Profile Photo & Badges</h4>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-[#0071E3] hover:file:bg-blue-100 dark:file:bg-[#151F32] dark:file:text-[#2997FF] cursor-pointer"
                  />
                  <div className="pt-1">
                    <TrustBadges badges={user?.verificationBadges} />
                  </div>
                </div>
              </div>

              {/* Personal Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Email Address (Immutable)
                  </label>
                  <input
                    type="email"
                    disabled
                    value={user?.email || ''}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm bg-slate-50 text-slate-500 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
                  />
                </div>
              </div>

              {/* Address Fields */}
              <div className="pt-4 border-t border-slate-100">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                  Service Address Details
                </h4>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Street Address</label>
                    <input
                      type="text"
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">District</label>
                      <input
                        type="text"
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">State</label>
                      <input
                        type="text"
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Postal Code</label>
                      <input
                        type="text"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-[#1F2E45] flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 bg-[#0071E3] hover:bg-[#0077ED] text-white rounded-full text-xs font-bold shadow-apple-sm transition flex items-center gap-2 active:scale-95"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save Profile Changes
                </button>
              </div>
            </form>
          </div>

          {/* Resume Upload & Skills Verification Card */}
          <div className="bg-white dark:bg-[#111827] rounded-3xl p-8 border border-slate-200/80 dark:border-[#1F2E45] shadow-apple-sm space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-[#1F2E45]">
              <div>
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#0071E3] dark:text-[#2997FF]" />
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Resume & Qualifications</h3>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Upload your resume (PDF or DOCX) to automatically verify skills and boost trust.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                AI Parser Active
              </span>
            </div>

            {resumeFeedback.success && (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{resumeFeedback.success}</span>
              </div>
            )}
            {resumeFeedback.error && (
              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600" />
                <span>{resumeFeedback.error}</span>
              </div>
            )}

            {/* Current Resume Info if available */}
            {resumeData && (
              <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-[#151F32] border border-blue-200/80 dark:border-[#1F2E45] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#0071E3]" />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {resumeData.originalName || 'Uploaded Resume'}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Score: {resumeData.verificationScore || 85}%
                  </span>
                </div>

                {resumeData.extractedSkills && resumeData.extractedSkills.length > 0 && (
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1.5">
                      Extracted Verified Skills:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {resumeData.extractedSkills.map((sk) => (
                        <span
                          key={sk}
                          className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white dark:bg-[#111827] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 shadow-apple-sm"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Upload Input */}
            <form onSubmit={handleResumeUpload} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Select New Resume File (.PDF or .DOCX)
                </label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => setResumeFile(e.target.files[0])}
                  className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-[#0071E3] hover:file:bg-blue-100 dark:file:bg-[#151F32] dark:file:text-[#2997FF]"
                />
              </div>

              <button
                type="submit"
                disabled={!resumeFile || uploadingResume}
                className="px-6 py-2.5 bg-[#0071E3] hover:bg-[#0077ED] disabled:opacity-50 text-white rounded-full text-xs font-bold shadow-apple-sm transition flex items-center gap-2"
              >
                {uploadingResume ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
                Upload & Verify Resume
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};

export default CustomerProfile;

