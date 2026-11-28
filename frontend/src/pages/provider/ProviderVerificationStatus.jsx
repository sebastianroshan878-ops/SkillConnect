import React, { useState, useEffect, useRef } from 'react';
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
  AlertCircle,
  Camera,
  RefreshCw,
  Eye,
  Check,
  AlertTriangle,
  UserCheck,
  FileCheck,
  Award,
  Lock,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Info
} from 'lucide-react';

const ProviderVerificationStatus = () => {
  const { token, refreshUser, user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('stage2'); // stage1, stage2, stage3, stage4, stage5

  // Stage 2: Resume Upload State
  const [resumeFile, setResumeFile] = useState(null);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [resumeFeedback, setResumeFeedback] = useState({ success: '', error: '' });

  // Stage 3: Identity Verification (KYC) State
  const [idType, setIdType] = useState('pan'); // pan, aadhaar, voter_id
  const [idNumber, setIdNumber] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);
  const [verifyingKyc, setVerifyingKyc] = useState(false);
  const [kycFeedback, setKycFeedback] = useState({ success: '', error: '' });

  // Stage 4: Live Camera Selfie State
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [capturedPhoto, setCapturedPhoto] = useState(null); // base64 dataURI
  const [submittingSelfie, setSubmittingSelfie] = useState(false);
  const [selfieFeedback, setSelfieFeedback] = useState({ success: '', error: '' });
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Stage 5: Final Submission State
  const [submittingFinal, setSubmittingFinal] = useState(false);
  const [finalFeedback, setFinalFeedback] = useState({ success: '', error: '' });

  const fetchVerificationData = () => {
    setLoading(true);
    fetch('/api/provider/verification-center', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((json) => {
        if (json.success) {
          setData(json);
        }
      })
      .catch((err) => console.error('Failed to load verification center', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchVerificationData();
  }, []);

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setCameraError('');
    setCapturedPhoto(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Your browser does not support camera access. Please use Chrome, Edge, or Safari.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setCameraActive(true);
    } catch (err) {
      setCameraError(err.message || 'Camera permission denied or camera unavailable.');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setCapturedPhoto(dataUrl);
    stopCamera();
  };

  const retakePhoto = () => {
    setCapturedPhoto(null);
    startCamera();
  };

  // 1. Handle Resume Upload
  const handleResumeSubmit = async (e) => {
    e.preventDefault();
    if (!resumeFile) {
      setResumeFeedback({ error: 'Please choose a PDF or DOCX resume file.', success: '' });
      return;
    }

    setUploadingResume(true);
    setResumeFeedback({ success: '', error: '' });

    try {
      const formData = new FormData();
      formData.append('resume', resumeFile);

      const res = await fetch('/api/provider/upload-resume', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.message || 'Resume upload failed');

      setResumeFeedback({
        success: 'Resume scanned, parsed, and analyzed successfully! Professional skills extracted.',
        error: ''
      });
      setResumeFile(null);
      await refreshUser();
      fetchVerificationData();
      setActiveTab('stage3');
    } catch (err) {
      setResumeFeedback({ error: err.message, success: '' });
    } finally {
      setUploadingResume(false);
    }
  };

  // 2. Handle Identity Verification (KYC)
  const handleIdentitySubmit = async (e) => {
    e.preventDefault();
    if (!consentGiven) {
      setKycFeedback({
        error: 'Please read and accept the mandatory consent statement under the Indian DPDP Act 2023.',
        success: ''
      });
      return;
    }

    if (!idNumber.trim()) {
      setKycFeedback({ error: 'Please enter your document identification number.', success: '' });
      return;
    }

    setVerifyingKyc(true);
    setKycFeedback({ success: '', error: '' });

    try {
      const res = await fetch('/api/provider/verify-identity', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          idType,
          idNumber: idNumber.trim(),
          consentGiven: true
        })
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.message || 'Identity verification failed');

      setKycFeedback({
        success: `Identity verified! Masked ID (${resData.identityVerification?.maskedIdNumber}) recorded securely.`,
        error: ''
      });
      setIdNumber('');
      await refreshUser();
      fetchVerificationData();
      setActiveTab('stage4');
    } catch (err) {
      setKycFeedback({ error: err.message, success: '' });
    } finally {
      setVerifyingKyc(false);
    }
  };

  // 3. Handle Live Camera Selfie Submit
  const handleSelfieSubmit = async () => {
    if (!capturedPhoto) {
      setSelfieFeedback({ error: 'Please capture a photo first.', success: '' });
      return;
    }

    setSubmittingSelfie(true);
    setSelfieFeedback({ success: '', error: '' });

    try {
      const res = await fetch('/api/provider/submit-selfie', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          imagePayload: capturedPhoto
        })
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.message || 'Selfie verification failed');

      setSelfieFeedback({
        success: 'Live selfie validated and encrypted in secure private storage.',
        error: ''
      });
      setCapturedPhoto(null);
      await refreshUser();
      fetchVerificationData();
      setActiveTab('stage5');
    } catch (err) {
      setSelfieFeedback({ error: err.message, success: '' });
    } finally {
      setSubmittingSelfie(false);
    }
  };

  // 4. Handle Final Verification Package Submission
  const handleFinalSubmit = async () => {
    setSubmittingFinal(true);
    setFinalFeedback({ success: '', error: '' });

    try {
      const res = await fetch('/api/provider/submit-verification', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.message || 'Submission failed');

      setFinalFeedback({
        success: 'All verification credentials submitted! Your profile is now pending administrative approval.',
        error: ''
      });
      await refreshUser();
      fetchVerificationData();
    } catch (err) {
      setFinalFeedback({ error: err.message, success: '' });
    } finally {
      setSubmittingFinal(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0B0F] flex text-white">
        <Sidebar role="provider" />
        <div className="flex-1 lg:pl-64 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
        </div>
      </div>
    );
  }

  const status = data?.verificationStatus || 'pending';
  const stages = data?.stages || {};
  const kycConfig = data?.kycConfig || {};

  return (
    <div className="min-h-screen bg-[#0B0B0F] text-slate-100 flex transition-colors">
      <Sidebar role="provider" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-20">
        {/* Top Header Card */}
        <div className="bg-[#12111D] border-b border-purple-500/20 px-6 py-6 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/25 text-purple-400 text-xs font-semibold mb-2">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>UIDAI & DPDP Compliant Verification</span>
              </div>
              <h1 className="text-2xl font-extrabold text-white tracking-tight">
                Service Provider Verification Center
              </h1>
              <p className="text-xs text-slate-400 mt-1 max-w-2xl">
                SkillConnect requires mandatory identity KYC, resume screening, and live camera consistency review before activating public customer discovery.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">Application Status:</span>
              <StatusBadge status={status} />
            </div>
          </div>
        </div>

        <div className="max-w-5xl px-6 sm:px-8 pt-8 space-y-8">
          {/* Main Status Hero Card */}
          <div className="saas-card rounded-3xl p-6 sm:p-8 border border-purple-500/20 glow-purple-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-purple-500/15">
              <div className="flex items-center gap-4">
                <div
                  className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                    status === 'verified'
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : status === 'additional_info_required'
                      ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      : status === 'rejected'
                      ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      : 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                  }`}
                >
                  {status === 'verified' && <ShieldCheck className="w-7 h-7" />}
                  {status === 'additional_info_required' && <AlertTriangle className="w-7 h-7" />}
                  {status === 'rejected' && <ShieldAlert className="w-7 h-7" />}
                  {['pending', 'not_started', 'identity_in_progress', 'resume_under_review'].includes(status) && (
                    <Clock className="w-7 h-7" />
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h2 className="text-lg font-bold text-white">Current Status:</h2>
                    <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      {status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Category: <strong className="text-purple-300">{data?.stages?.stage1?.details?.category || 'Trade Specialist'}</strong>
                  </p>
                </div>
              </div>

              {/* Quick Overall Consistency Score */}
              <div className="bg-[#161524] rounded-2xl p-4 border border-purple-500/20 flex items-center gap-4">
                <div>
                  <p className="text-[11px] text-slate-400 uppercase font-semibold">Consistency Score</p>
                  <p className="text-xl font-extrabold text-purple-300">
                    {data?.consistencyReview?.overallConsistencyScore || 0}%
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400">
                  <Sparkles className="w-5 h-5" />
                </div>
              </div>
            </div>

            {/* Status Notices */}
            <div className="pt-6">
              {status === 'verified' && (
                <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-xs text-emerald-300 space-y-1">
                  <h4 className="font-bold text-sm flex items-center gap-2 text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" /> Account Verified & Active
                  </h4>
                  <p className="text-slate-300 leading-relaxed">
                    Your credentials, KYC identity, resume, and live selfie consistency have been validated. You have full authorization to publish services and accept customer bookings.
                  </p>
                </div>
              )}

              {status === 'additional_info_required' && (
                <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-xs text-amber-300 space-y-2">
                  <h4 className="font-bold text-sm flex items-center gap-2 text-amber-400">
                    <AlertTriangle className="w-4 h-4" /> Additional Information Requested by Administrator
                  </h4>
                  <div className="p-3 bg-[#0B0B0F] rounded-xl border border-amber-500/20 text-slate-200">
                    <strong>Admin Note:</strong> {data?.additionalInfoRequested || 'Please provide updated documentation.'}
                  </div>
                  <p className="text-[11px] text-amber-200">
                    Please use the tabs below to re-upload your resume, update your ID number, or capture a fresh selfie.
                  </p>
                </div>
              )}

              {status === 'rejected' && (
                <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-xs text-rose-300 space-y-2">
                  <h4 className="font-bold text-sm flex items-center gap-2 text-rose-400">
                    <ShieldAlert className="w-4 h-4" /> Verification Application Rejected
                  </h4>
                  <div className="p-3 bg-[#0B0B0F] rounded-xl border border-rose-500/20 text-slate-200">
                    <strong>Reason:</strong> {data?.rejectionReason || 'Credentials did not satisfy safety criteria.'}
                  </div>
                </div>
              )}

              {['pending', 'not_started', 'identity_in_progress', 'resume_under_review'].includes(status) && (
                <div className="p-4 bg-purple-500/10 border border-purple-500/25 rounded-2xl text-xs text-purple-200 space-y-1">
                  <h4 className="font-bold text-sm flex items-center gap-2 text-purple-300">
                    <Clock className="w-4 h-4" /> Verification In Progress (Marketplace Discovery Paused)
                  </h4>
                  <p className="text-slate-300 leading-relaxed">
                    While in pending verification status, your account is protected in restricted mode. Complete all 4 verification steps below so administrators can activate your profile.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Stepper Tabs Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 bg-[#12111D] p-2 rounded-2xl border border-purple-500/20">
            {[
              { id: 'stage1', label: '1. Basic Info', done: stages.stage1?.isComplete },
              { id: 'stage2', label: '2. Resume', done: stages.stage2?.isComplete },
              { id: 'stage3', label: '3. Identity KYC', done: stages.stage3?.isComplete },
              { id: 'stage4', label: '4. Live Selfie', done: stages.stage4?.isComplete },
              { id: 'stage5', label: '5. Review', done: stages.stage5?.isComplete }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold transition ${
                  activeTab === tab.id
                    ? 'bg-purple-600 text-white shadow-[0_0_15px_rgba(168,85,247,0.4)]'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {tab.done ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-slate-600 shrink-0" />
                )}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {/* TAB 1: BASIC REGISTRATION DETAILS */}
          {activeTab === 'stage1' && (
            <div className="saas-card rounded-3xl p-6 sm:p-8 border border-purple-500/20 space-y-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-purple-400" /> Stage 1: Basic Registration Details
              </h3>
              <p className="text-xs text-slate-400">
                These core profile credentials were submitted during registration.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
                <div className="bg-[#161524] p-4 rounded-2xl border border-purple-500/15">
                  <span className="text-[11px] text-slate-400 block mb-1">Full Legal Name</span>
                  <span className="text-sm font-bold text-white">{user?.name}</span>
                </div>
                <div className="bg-[#161524] p-4 rounded-2xl border border-purple-500/15">
                  <span className="text-[11px] text-slate-400 block mb-1">Email Address</span>
                  <span className="text-sm font-bold text-white">{user?.email}</span>
                </div>
                <div className="bg-[#161524] p-4 rounded-2xl border border-purple-500/15">
                  <span className="text-[11px] text-slate-400 block mb-1">Selected Trade Category</span>
                  <span className="text-sm font-bold text-purple-300">
                    {stages.stage1?.details?.category || 'Electrical Services'}
                  </span>
                </div>
                <div className="bg-[#161524] p-4 rounded-2xl border border-purple-500/15">
                  <span className="text-[11px] text-slate-400 block mb-1">Service Area</span>
                  <span className="text-sm font-bold text-white">
                    {user?.address?.city || 'Ulikkal'}, {user?.address?.district || 'Kannur'}, {user?.address?.state || 'Kerala'}
                  </span>
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveTab('stage2')}
                  className="btn-purple-glow px-6 py-2.5 rounded-full text-xs font-bold text-white flex items-center gap-1.5"
                >
                  <span>Proceed to Stage 2: Resume</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: RESUME SECURITY & QUALIFICATION UPLOAD */}
          {activeTab === 'stage2' && (
            <div className="saas-card rounded-3xl p-6 sm:p-8 border border-purple-500/20 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <FileCheck className="w-5 h-5 text-purple-400" /> Stage 2: Resume Security & Qualification Upload
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Upload your professional CV or resume (PDF or DOCX). Our system scans for security signatures, extracts trade skills, and verifies identity consistency.
                  </p>
                </div>
                {stages.stage2?.isComplete && (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Uploaded
                  </span>
                )}
              </div>

              {/* Feedback Alerts */}
              {resumeFeedback.success && (
                <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
                  {resumeFeedback.success}
                </div>
              )}
              {resumeFeedback.error && (
                <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                  {resumeFeedback.error}
                </div>
              )}

              {/* Current Resume Info if already uploaded */}
              {data?.resumeVerification?.status && data.resumeVerification.status !== 'not_uploaded' && (
                <div className="bg-[#161524] p-5 rounded-2xl border border-purple-500/20 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] text-slate-400 block">Verified Status</span>
                      <span className="text-xs font-bold text-purple-300 uppercase tracking-wider">
                        {data.resumeVerification.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Completeness Score</span>
                      <span className="text-sm font-extrabold text-emerald-400">
                        {data.resumeVerification.completenessScore || 0} / 100
                      </span>
                    </div>
                    {stages.stage2?.viewUrl && (
                      <a
                        href={stages.stage2.viewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-1.5 rounded-full bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 text-xs font-semibold flex items-center gap-1.5 transition border border-purple-500/30"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect Resume</span>
                      </a>
                    )}
                  </div>

                  {data.resumeVerification.detectedSkills?.length > 0 && (
                    <div>
                      <span className="text-[11px] text-slate-400 block mb-1.5">Extracted Trade Skills:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {data.resumeVerification.detectedSkills.map((sk, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-purple-500/10 border border-purple-500/25 text-purple-300"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Upload Form */}
              <form onSubmit={handleResumeSubmit} className="space-y-4">
                <div className="border-2 border-dashed border-purple-500/30 hover:border-purple-500/60 rounded-3xl p-8 text-center bg-[#161524]/60 transition">
                  <Upload className="w-10 h-10 text-purple-400 mx-auto mb-3" />
                  <p className="text-sm font-bold text-white mb-1">
                    {resumeFile ? resumeFile.name : 'Select or drop your Resume file'}
                  </p>
                  <p className="text-xs text-slate-400 mb-4">
                    Supports Microsoft Word (.docx) and PDF (.pdf) up to 10MB
                  </p>

                  <label className="btn-purple-glow inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold text-white cursor-pointer">
                    <FileText className="w-4 h-4" />
                    <span>Browse Document</span>
                    <input
                      type="file"
                      accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      onChange={(e) => setResumeFile(e.target.files[0])}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('stage1')}
                    className="text-xs text-slate-400 hover:text-white"
                  >
                    Back to Stage 1
                  </button>

                  <button
                    type="submit"
                    disabled={!resumeFile || uploadingResume}
                    className="btn-purple-glow px-6 py-2.5 rounded-full text-xs font-bold text-white disabled:opacity-40 flex items-center gap-2"
                  >
                    {uploadingResume && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Upload & Analyze Resume</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 3: AUTHORIZED IDENTITY VERIFICATION (KYC) */}
          {activeTab === 'stage3' && (
            <div className="saas-card rounded-3xl p-6 sm:p-8 border border-purple-500/20 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Award className="w-5 h-5 text-purple-400" /> Stage 3: Authorized Indian Identity Verification
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Compliant with UIDAI and the Digital Personal Data Protection (DPDP) Act 2023. We never store raw Aadhaar numbers or OTPs in our database.
                  </p>
                </div>
                {stages.stage3?.isComplete && (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                  </span>
                )}
              </div>

              {/* Feedback Alerts */}
              {kycFeedback.success && (
                <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
                  {kycFeedback.success}
                </div>
              )}
              {kycFeedback.error && (
                <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                  {kycFeedback.error}
                </div>
              )}

              {/* Verified Identity Card if complete */}
              {stages.stage3?.isComplete && (
                <div className="bg-[#161524] p-5 rounded-2xl border border-emerald-500/30 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                    <ShieldCheck className="w-5 h-5" />
                    <span>Identity Verified via {stages.stage3.provider?.toUpperCase()}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2">
                    <div>
                      <span className="text-[11px] text-slate-400 block">Masked ID Number</span>
                      <span className="font-mono font-bold text-white">{stages.stage3.maskedIdNumber}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Verified Name</span>
                      <span className="font-bold text-white">{stages.stage3.verifiedName}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block">Audit Reference</span>
                      <span className="font-mono text-purple-300 text-[11px] truncate block">
                        {stages.stage3.referenceId}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Identity Form */}
              <form onSubmit={handleIdentitySubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Identity Document Type *
                    </label>
                    <select
                      value={idType}
                      onChange={(e) => setIdType(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-[#161524] border border-purple-500/25 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="pan">Permanent Account Number (PAN Card)</option>
                      <option value="aadhaar">Aadhaar (UIDAI Privacy-Preserving Verification)</option>
                      <option value="voter_id">Voter ID (Election Commission EPIC)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      {idType === 'pan'
                        ? '10-Digit PAN Number *'
                        : idType === 'aadhaar'
                        ? '12-Digit Aadhaar Number *'
                        : 'Voter ID Number *'}
                    </label>
                    <input
                      type="text"
                      value={idNumber}
                      onChange={(e) => setIdNumber(e.target.value)}
                      placeholder={
                        idType === 'pan' ? 'e.g. ABCDE1234F' : idType === 'aadhaar' ? 'e.g. 1234 5678 9012' : 'e.g. WEP1234567'
                      }
                      className="w-full px-4 py-3 rounded-2xl bg-[#161524] border border-purple-500/25 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500 uppercase"
                    />
                  </div>
                </div>

                {/* Mandatory Consent Statement */}
                <div className="p-4 bg-purple-500/5 rounded-2xl border border-purple-500/20 text-xs text-slate-300 space-y-2">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentGiven}
                      onChange={(e) => setConsentGiven(e.target.checked)}
                      className="mt-1 w-4 h-4 rounded text-purple-600 focus:ring-purple-500 bg-[#161524] border-purple-500/30"
                    />
                    <span className="leading-relaxed text-[11px] text-slate-300">
                      <strong>Mandatory Consent under DPDP Act 2023:</strong> I hereby explicitly authorize SkillConnect to verify my identity credentials through authorized verification service providers. I understand that my full Aadhaar number is never stored in the database and only a privacy-preserving masked reference (e.g. XXXX-XXXX-1234) is retained for compliance and safety audits.
                    </span>
                  </label>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('stage2')}
                    className="text-xs text-slate-400 hover:text-white"
                  >
                    Back to Stage 2
                  </button>

                  <button
                    type="submit"
                    disabled={!consentGiven || !idNumber.trim() || verifyingKyc}
                    className="btn-purple-glow px-6 py-2.5 rounded-full text-xs font-bold text-white disabled:opacity-40 flex items-center gap-2"
                  >
                    {verifyingKyc && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Verify Identity with KYC</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 4: LIVE CAMERA SELFIE SUBMISSION */}
          {activeTab === 'stage4' && (
            <div className="saas-card rounded-3xl p-6 sm:p-8 border border-purple-500/20 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Camera className="w-5 h-5 text-purple-400" /> Stage 4: Live Device Camera Selfie
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Take a fresh photograph using your device camera to confirm identity consistency. No raw biometric templates or face embeddings are stored in our database.
                  </p>
                </div>
                {stages.stage4?.isComplete && (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Captured
                  </span>
                )}
              </div>

              {/* Feedback Alerts */}
              {selfieFeedback.success && (
                <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
                  {selfieFeedback.success}
                </div>
              )}
              {selfieFeedback.error && (
                <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                  {selfieFeedback.error}
                </div>
              )}
              {cameraError && (
                <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                  {cameraError}
                </div>
              )}

              {/* Interactive Camera Area */}
              <div className="flex flex-col items-center justify-center p-6 bg-[#161524] rounded-3xl border border-purple-500/20">
                {/* Camera View / Preview */}
                <div className="relative w-72 h-80 sm:w-80 sm:h-96 rounded-3xl overflow-hidden bg-black border-2 border-purple-500/40 shadow-2xl flex items-center justify-center">
                  {/* Live Video */}
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`w-full h-full object-cover ${cameraActive && !capturedPhoto ? 'block' : 'hidden'}`}
                  />

                  {/* Captured Photo Preview */}
                  {capturedPhoto && (
                    <img
                      src={capturedPhoto}
                      alt="Captured Selfie"
                      className="w-full h-full object-cover"
                    />
                  )}

                  {/* Oval Face Guide Overlay when active */}
                  {cameraActive && !capturedPhoto && (
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                      <div className="w-48 h-64 border-2 border-purple-400/70 border-dashed rounded-[50%] shadow-[0_0_25px_rgba(168,85,247,0.3)] animate-pulse" />
                    </div>
                  )}

                  {/* Idle Placeholder */}
                  {!cameraActive && !capturedPhoto && (
                    <div className="text-center p-4">
                      <Camera className="w-12 h-12 text-purple-400 mx-auto mb-2 opacity-60" />
                      <p className="text-xs text-slate-400">Camera is currently idle</p>
                    </div>
                  )}
                </div>

                {/* Camera Action Buttons */}
                <div className="flex items-center gap-3 mt-6">
                  {!cameraActive && !capturedPhoto && (
                    <button
                      type="button"
                      onClick={startCamera}
                      className="btn-purple-glow px-6 py-2.5 rounded-full text-xs font-bold text-white flex items-center gap-2"
                    >
                      <Camera className="w-4 h-4" />
                      <span>Start Device Camera</span>
                    </button>
                  )}

                  {cameraActive && !capturedPhoto && (
                    <>
                      <button
                        type="button"
                        onClick={capturePhoto}
                        className="px-6 py-2.5 rounded-full text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white shadow-lg flex items-center gap-2"
                      >
                        <Camera className="w-4 h-4" />
                        <span>Snap Photograph</span>
                      </button>
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="px-4 py-2.5 rounded-full text-xs font-bold bg-slate-800 text-slate-300 hover:text-white"
                      >
                        Cancel
                      </button>
                    </>
                  )}

                  {capturedPhoto && (
                    <>
                      <button
                        type="button"
                        onClick={handleSelfieSubmit}
                        disabled={submittingSelfie}
                        className="btn-purple-glow px-6 py-2.5 rounded-full text-xs font-bold text-white flex items-center gap-2"
                      >
                        {submittingSelfie ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                        <span>Save & Submit Selfie</span>
                      </button>
                      <button
                        type="button"
                        onClick={retakePhoto}
                        disabled={submittingSelfie}
                        className="px-4 py-2.5 rounded-full text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300"
                      >
                        Retake Photo
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('stage3')}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Back to Stage 3
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('stage5')}
                  className="text-xs text-purple-400 hover:text-purple-300 font-bold flex items-center gap-1"
                >
                  <span>Skip to Review</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* TAB 5: CONSISTENCY REVIEW & APPLICATION STATUS */}
          {activeTab === 'stage5' && (
            <div className="saas-card rounded-3xl p-6 sm:p-8 border border-purple-500/20 space-y-6">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-purple-400" /> Stage 5: Consistency Review & Final Submission
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Summary of your verification checklist. Once submitted, authorized SkillConnect administrators will conduct a final review to grant full booking and publishing activation.
                </p>
              </div>

              {/* Feedback Alerts */}
              {finalFeedback.success && (
                <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
                  {finalFeedback.success}
                </div>
              )}
              {finalFeedback.error && (
                <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                  {finalFeedback.error}
                </div>
              )}

              {/* Checklist Grid */}
              <div className="space-y-3">
                <div className="flex items-center justify-between p-4 bg-[#161524] rounded-2xl border border-purple-500/15">
                  <div className="flex items-center gap-3">
                    {stages.stage1?.isComplete ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
                    )}
                    <div>
                      <h4 className="text-xs font-bold text-white">Stage 1: Basic Profile Details</h4>
                      <p className="text-[11px] text-slate-400">Name, category, and regional service location</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-emerald-400">Complete</span>
                </div>

                <div className="flex items-center justify-between p-4 bg-[#161524] rounded-2xl border border-purple-500/15">
                  <div className="flex items-center gap-3">
                    {stages.stage2?.isComplete ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
                    )}
                    <div>
                      <h4 className="text-xs font-bold text-white">Stage 2: Resume Security & Extraction</h4>
                      <p className="text-[11px] text-slate-400">
                        Completeness: {stages.stage2?.completenessScore || 0}% • Skills: {stages.stage2?.detectedSkills?.length || 0}
                      </p>
                    </div>
                  </div>
                  <span className={`text-xs font-bold ${stages.stage2?.isComplete ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {stages.stage2?.isComplete ? 'Complete' : 'Pending'}
                  </span>
                </div>

                <div className="flex items-center justify-between p-4 bg-[#161524] rounded-2xl border border-purple-500/15">
                  <div className="flex items-center gap-3">
                    {stages.stage3?.isComplete ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
                    )}
                    <div>
                      <h4 className="text-xs font-bold text-white">Stage 3: Authorized Indian Identity (KYC)</h4>
                      <p className="text-[11px] text-slate-400">
                        {stages.stage3?.maskedIdNumber ? `Masked: ${stages.stage3.maskedIdNumber}` : 'Consent & ID pending'}
                      </p>
                    </div>
                  </div>
                  <span className={`text-xs font-bold ${stages.stage3?.isComplete ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {stages.stage3?.isComplete ? 'Verified' : 'Pending'}
                  </span>
                </div>

                <div className="flex items-center justify-between p-4 bg-[#161524] rounded-2xl border border-purple-500/15">
                  <div className="flex items-center gap-3">
                    {stages.stage4?.isComplete ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
                    )}
                    <div>
                      <h4 className="text-xs font-bold text-white">Stage 4: Live Camera Selfie Capture</h4>
                      <p className="text-[11px] text-slate-400">
                        Liveness Score: {stages.stage4?.livenessScore || 0}%
                      </p>
                    </div>
                  </div>
                  <span className={`text-xs font-bold ${stages.stage4?.isComplete ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {stages.stage4?.isComplete ? 'Captured' : 'Pending'}
                  </span>
                </div>
              </div>

              {/* Submit Action */}
              <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('stage4')}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Back to Stage 4
                </button>

                <button
                  type="button"
                  onClick={handleFinalSubmit}
                  disabled={
                    submittingFinal ||
                    !stages.stage2?.isComplete ||
                    !stages.stage3?.isComplete ||
                    !stages.stage4?.isComplete
                  }
                  className="btn-purple-glow px-8 py-3 rounded-full text-xs font-bold text-white disabled:opacity-40 flex items-center gap-2 shadow-lg"
                >
                  {submittingFinal ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                  <span>Submit Complete Verification Package</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default ProviderVerificationStatus;
