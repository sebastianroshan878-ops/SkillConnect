import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import {
  User,
  Briefcase,
  MapPin,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  FileText,
  ShieldCheck,
  IndianRupee,
  Clock,
  Building,
  Upload,
  Trash2,
  Download,
  Plus,
  X,
  Sparkles,
  Edit2,
  Eye,
  Calendar,
  Image as ImageIcon
} from 'lucide-react';

const PREDEFINED_CATEGORIES = [
  'Electrical Services',
  'Plumbing',
  'Cleaning Services',
  'Transportation',
  'Healthcare',
  'Home Maintenance',
  'Photography',
  'Graphic Design',
  'Education & Tutoring',
  'Computer & Technical Services',
  'Repair Services',
  'Other'
];

const PRICING_UNITS = [
  'Per Hour',
  'Per Day',
  'Per Visit',
  'Per Project'
];

const DURATION_OPTIONS = [
  '30 minutes',
  '1–2 hours',
  'Half day (3–4 hours)',
  '1 day',
  'Multiple days',
  'Custom Duration'
];

const ProviderProfile = () => {
  const { token, refreshUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'edit'

  // Categories list
  const [categories, setCategories] = useState(PREDEFINED_CATEGORIES);

  // Form states for editing
  const [profileType, setProfileType] = useState('Individual');
  const [serviceCategory, setServiceCategory] = useState('Electrical Services');
  const [customCategory, setCustomCategory] = useState('');
  const [skillsList, setSkillsList] = useState([]);
  const [skillInput, setSkillInput] = useState('');
  const [experienceYears, setExperienceYears] = useState('2');
  const [experienceDescription, setExperienceDescription] = useState('');
  const [averageRate, setAverageRate] = useState('500');
  const [minServiceCharge, setMinServiceCharge] = useState('300');
  const [maxServiceCharge, setMaxServiceCharge] = useState('800');
  const [pricingUnit, setPricingUnit] = useState('Per Hour');
  const [estimatedDuration, setEstimatedDuration] = useState('1–2 hours');
  const [customDuration, setCustomDuration] = useState('');
  const [bio, setBio] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [state, setState] = useState('Kerala');
  const [postalCode, setPostalCode] = useState('');

  // Resume upload modal / replacement state
  const [resumeUploading, setResumeUploading] = useState(false);
  const [govtIdUploading, setGovtIdUploading] = useState(false);
  const [govtIdType, setGovtIdType] = useState('Aadhaar Card');
  const [govtIdNumber, setGovtIdNumber] = useState('');
  const [dpdpConsent, setDpdpConsent] = useState(false);

  // Portfolio editing modal
  const [editingPortfolioItem, setEditingPortfolioItem] = useState(null);
  const [portfolioForm, setPortfolioForm] = useState({ title: '', description: '', projectDate: '' });

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ success: '', error: '' });

  const fetchProfileData = () => {
    return fetch('/api/provider/profile', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.profile) {
          const p = data.profile;
          setProfile(p);
          setProfileType(p.profileType || (p.user && p.user.profileType) || 'Individual');
          setServiceCategory(p.isCustomCategory ? 'Other' : (p.serviceCategoryName || 'Electrical Services'));
          setCustomCategory(p.customCategoryName || (p.isCustomCategory ? p.serviceCategoryName : ''));
          setSkillsList(p.skills || []);
          setExperienceYears(p.experienceYears !== undefined ? String(p.experienceYears) : '2');
          setExperienceDescription(p.experienceDescription || '');
          setAverageRate(p.averageRate !== undefined ? String(p.averageRate) : String(p.hourlyRate || 500));
          setMinServiceCharge(p.minServiceCharge !== undefined ? String(p.minServiceCharge) : '300');
          setMaxServiceCharge(p.maxServiceCharge !== undefined ? String(p.maxServiceCharge) : '800');
          setPricingUnit(p.pricingUnit || 'Per Hour');
          setEstimatedDuration(p.estimatedDuration || '1–2 hours');
          setBio(p.bio || '');

          if (p.serviceLocation) {
            setStreet(p.serviceLocation.address || '');
            setCity(p.serviceLocation.city || '');
            setDistrict(p.serviceLocation.district || '');
            setState(p.serviceLocation.state || 'Kerala');
            setPostalCode(p.serviceLocation.postalCode || '');
          }
        }
      });
  };

  useEffect(() => {
    Promise.all([
      fetchProfileData(),
      fetch('/api/categories')
        .then((r) => r.json())
        .then((d) => {
          if (d.success && d.categories) {
            const names = d.categories.map((c) => c.name);
            setCategories(Array.from(new Set([...PREDEFINED_CATEGORIES, ...names])));
          }
        })
        .catch(() => {})
    ]).finally(() => setLoading(false));
  }, []);

  // Save profile updates
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ success: '', error: '' });

    if (serviceCategory === 'Other' && !customCategory.trim()) {
      setFeedback({ error: 'Please enter a name for your custom service category.', success: '' });
      setSaving(false);
      return;
    }

    try {
      const finalDuration =
        estimatedDuration === 'Custom Duration' && customDuration
          ? customDuration
          : estimatedDuration;

      const res = await fetch('/api/provider/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          profileType,
          serviceCategoryName: serviceCategory === 'Other' ? customCategory : serviceCategory,
          customCategory: serviceCategory === 'Other' ? customCategory : '',
          skills: skillsList,
          experienceYears: Number(experienceYears) || 0,
          experienceDescription,
          averageRate: Number(averageRate) || 0,
          minServiceCharge: Number(minServiceCharge) || 0,
          maxServiceCharge: Number(maxServiceCharge) || 0,
          pricingUnit,
          estimatedDuration: finalDuration,
          bio,
          serviceLocation: {
            address: street,
            city,
            district,
            state,
            postalCode
          }
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update profile');

      setFeedback({ success: 'Professional profile updated successfully in database!', error: '' });
      await fetchProfileData();
      await refreshUser();
      setActiveTab('overview');
    } catch (err) {
      setFeedback({ error: err.message, success: '' });
    } finally {
      setSaving(false);
    }
  };

  // Dedicated Resume Upload / Replace
  const handleResumeUpload = async (file) => {
    if (!file) return;
    setResumeUploading(true);
    setFeedback({ success: '', error: '' });

    const formData = new FormData();
    formData.append('resume', file);

    try {
      const res = await fetch('/api/provider/resume', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to upload resume');

      setFeedback({ success: 'Resume document uploaded and saved to your profile!', error: '' });
      await fetchProfileData();
    } catch (err) {
      setFeedback({ error: err.message, success: '' });
    } finally {
      setResumeUploading(false);
    }
  };

  // Remove Resume
  const handleRemoveResume = async () => {
    if (!window.confirm('Are you sure you want to remove your uploaded resume?')) return;
    try {
      const res = await fetch('/api/provider/resume', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to remove resume');

      setFeedback({ success: 'Resume removed successfully.', error: '' });
      await fetchProfileData();
    } catch (err) {
      setFeedback({ error: err.message, success: '' });
    }
  };

  // Upload Government ID
  const handleGovtIdUpload = async (frontFile, backFile) => {
    if (!frontFile) {
      setFeedback({ error: 'Front side image of Government ID is required.', success: '' });
      return;
    }
    if (!dpdpConsent) {
      setFeedback({ error: 'Please accept the DPDP consent checkbox to submit ID verification.', success: '' });
      return;
    }

    setGovtIdUploading(true);
    setFeedback({ success: '', error: '' });

    const fd = new FormData();
    fd.append('front', frontFile);
    if (backFile) fd.append('back', backFile);
    fd.append('idType', govtIdType);
    fd.append('idNumber', govtIdNumber);
    fd.append('dpdpConsentGiven', 'true');

    try {
      const res = await fetch('/api/provider/government-id', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to submit government ID');

      setFeedback({ success: 'Government ID submitted for verification review!', error: '' });
      await fetchProfileData();
    } catch (err) {
      setFeedback({ error: err.message, success: '' });
    } finally {
      setGovtIdUploading(false);
    }
  };

  // Portfolio item update
  const handleUpdatePortfolio = async (itemId) => {
    try {
      const res = await fetch(`/api/provider/portfolio/${itemId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(portfolioForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update portfolio item');

      setFeedback({ success: 'Portfolio item updated!', error: '' });
      setEditingPortfolioItem(null);
      await fetchProfileData();
    } catch (err) {
      setFeedback({ error: err.message, success: '' });
    }
  };

  // Delete portfolio item
  const handleDeletePortfolio = async (itemId) => {
    if (!window.confirm('Delete this portfolio showcase item?')) return;
    try {
      const res = await fetch(`/api/provider/portfolio/${itemId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to delete item');

      setFeedback({ success: 'Portfolio item deleted.', error: '' });
      await fetchProfileData();
    } catch (err) {
      setFeedback({ error: err.message, success: '' });
    }
  };

  // Skill management helper
  const addSkill = (val) => {
    const s = (val || skillInput).trim();
    if (!s) return;
    if (skillsList.some((item) => item.toLowerCase() === s.toLowerCase())) {
      setFeedback({ error: `Skill "${s}" is already in your skills list.`, success: '' });
      return;
    }
    setSkillsList([...skillsList, s]);
    setSkillInput('');
    setFeedback({ success: '', error: '' });
  };

  const removeSkill = (idx) => {
    setSkillsList(skillsList.filter((_, i) => i !== idx));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex">
        <Sidebar role="provider" />
        <div className="flex-1 lg:pl-64 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
        </div>
      </div>
    );
  }

  const resumeInfo = profile?.resumeDocument;
  const govtIdInfo = profile?.governmentId;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex">
      <Sidebar role="provider" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        {/* Header Bar */}
        <div className="bg-slate-950 border-b border-slate-800 px-6 py-6 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Provider Professional Profile</h1>
            <p className="text-xs text-slate-400 mt-1">
              Manage your trade credentials, service charges, skills, and verification documents
            </p>
          </div>

          {/* Tab Switcher Buttons */}
          <div className="flex bg-slate-900 p-1 rounded-2xl border border-slate-800">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-4 py-1.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'overview'
                  ? 'bg-purple-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Profile Summary
            </button>
            <button
              onClick={() => setActiveTab('edit')}
              className={`px-4 py-1.5 rounded-xl text-xs font-bold transition ${
                activeTab === 'edit'
                  ? 'bg-purple-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Edit Profile
            </button>
          </div>
        </div>

        <div className="max-w-5xl px-6 sm:px-8 pt-6">
          {/* Notifications */}
          {feedback.success && (
            <div className="p-3.5 mb-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span>{feedback.success}</span>
            </div>
          )}
          {feedback.error && (
            <div className="p-3.5 mb-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>{feedback.error}</span>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 1: COMPREHENSIVE PROFILE SUMMARY (OVERVIEW) */}
          {/* ======================================================== */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Profile Card Header */}
              <div className="bg-slate-950 rounded-3xl p-6 border border-slate-800 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-purple-900/50 border border-purple-500/30 text-purple-300 flex items-center justify-center font-bold text-xl overflow-hidden flex-shrink-0">
                    {profile?.user?.avatar ? (
                      <img src={profile.user.avatar} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      profile?.user?.name?.charAt(0) || 'P'
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-xl font-bold text-white">{profile?.user?.name || 'Service Provider'}</h2>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                        {profile?.profileType || 'Individual'}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        profile?.verificationStatus === 'verified'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : profile?.verificationStatus === 'rejected'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      }`}>
                        {profile?.verificationStatus || 'pending'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      @{profile?.user?.username || 'provider'} • {profile?.user?.email} • {profile?.user?.phone || 'No phone'}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setActiveTab('edit')}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Edit Profile
                </button>
              </div>

              {/* Grid of Profile Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Category & Skills */}
                <div className="bg-slate-950 rounded-3xl p-6 border border-slate-800">
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4 text-purple-400" />
                    Trade Category & Skills
                  </div>
                  <div className="mb-3">
                    <span className="text-xs text-slate-400">Primary Category:</span>{' '}
                    <span className="inline-block font-bold text-sm text-purple-400 ml-1">
                      {profile?.serviceCategoryName || 'General Services'}
                    </span>
                    {profile?.isCustomCategory && (
                      <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] bg-purple-900/60 text-purple-300 border border-purple-800">
                        Custom Added
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 block mb-1.5">
                      Certified Skills ({profile?.skills?.length || 0}):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {profile?.skills && profile.skills.length > 0 ? (
                        profile.skills.map((s, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-900 text-slate-200 border border-slate-800"
                          >
                            {s}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-slate-500 italic">No skills listed</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Pricing & Duration */}
                <div className="bg-slate-950 rounded-3xl p-6 border border-slate-800">
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <IndianRupee className="w-4 h-4 text-purple-400" />
                    Service Pricing & Duration
                  </div>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-slate-400">Average Rate:</span>{' '}
                      <span className="font-bold text-white text-sm">
                        ₹{profile?.averageRate || profile?.hourlyRate || 0} {profile?.pricingUnit || 'Per Hour'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Charge Range:</span>{' '}
                      <span className="font-semibold text-slate-200">
                        ₹{profile?.minServiceCharge || 0} - ₹{profile?.maxServiceCharge || profile?.averageRate || 0} {profile?.pricingUnit || 'Per Hour'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Estimated Job Duration:</span>{' '}
                      <span className="font-semibold text-slate-200">
                        {profile?.estimatedDuration || '1–2 hours'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Work Experience:</span>{' '}
                      <span className="font-semibold text-slate-200">
                        {profile?.experienceYears || 0} Years
                      </span>
                      {profile?.experienceDescription && (
                        <span className="text-slate-400 block text-[11px] mt-0.5 italic">
                          "{profile.experienceDescription}"
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Location & Coverage */}
                <div className="bg-slate-950 rounded-3xl p-6 border border-slate-800">
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-purple-400" />
                    Service Operating Location
                  </div>
                  <div className="text-xs text-slate-300 space-y-1">
                    <div><strong>City / Locality:</strong> {profile?.serviceLocation?.city || 'Ulikkal'}</div>
                    <div><strong>District:</strong> {profile?.serviceLocation?.district || 'Kannur'}</div>
                    <div><strong>State:</strong> {profile?.serviceLocation?.state || 'Kerala'} ({profile?.serviceLocation?.postalCode || '670705'})</div>
                    {profile?.serviceLocation?.address && (
                      <div><strong>Address:</strong> {profile.serviceLocation.address}</div>
                    )}
                    <div><strong>Operating Radius:</strong> {profile?.serviceRadiusKm || 25} km</div>
                  </div>
                </div>

                {/* Verification Documents Summary */}
                <div className="bg-slate-950 rounded-3xl p-6 border border-slate-800 space-y-3">
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-purple-400" />
                    Verification Documents Status
                  </div>

                  {/* Resume Document */}
                  <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                    <div className="overflow-hidden">
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-purple-400" />
                        Resume Document
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        {resumeInfo?.originalName || resumeInfo?.filename || 'No resume uploaded'}
                      </div>
                    </div>
                    {resumeInfo?.filename && (
                      <div className="flex items-center gap-1.5">
                        <a
                          href={`/api/provider/resume/download`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 bg-purple-600/30 hover:bg-purple-600 text-purple-200 text-[11px] font-bold rounded-lg transition flex items-center gap-1"
                        >
                          <Download className="w-3 h-3" />
                          View
                        </a>
                        <button
                          type="button"
                          onClick={handleRemoveResume}
                          className="p-1 text-slate-400 hover:text-rose-400 transition"
                          title="Remove Resume"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Government ID Document */}
                  <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
                        {govtIdInfo?.idType || 'Government ID'}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Status:{' '}
                        <span className={`font-semibold ${
                          govtIdInfo?.status === 'Approved' ? 'text-emerald-400' : govtIdInfo?.status === 'Rejected' ? 'text-rose-400' : 'text-amber-400'
                        }`}>
                          {govtIdInfo?.status || 'Not Submitted'}
                        </span>
                        {govtIdInfo?.idNumberMasked && ` • ${govtIdInfo.idNumberMasked}`}
                      </div>
                    </div>
                    {govtIdInfo?.frontUrl && (
                      <a
                        href={govtIdInfo.frontUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold rounded-lg transition"
                      >
                        Preview ID
                      </a>
                    )}
                  </div>
                </div>

                {/* Professional Bio */}
                <div className="bg-slate-950 rounded-3xl p-6 border border-slate-800 md:col-span-2">
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Professional Bio
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed italic">
                    "{profile?.bio || 'No professional bio provided yet. Click Edit Profile to add one.'}"
                  </p>
                </div>

                {/* Portfolio Showcase Items */}
                <div className="bg-slate-950 rounded-3xl p-6 border border-slate-800 md:col-span-2">
                  <div className="flex items-center justify-between mb-3">
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-purple-400" />
                      Previous Work Portfolio ({profile?.portfolio?.length || 0})
                    </div>
                  </div>

                  {profile?.portfolio && profile.portfolio.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {profile.portfolio.map((item) => (
                        <div key={item._id} className="bg-slate-900 rounded-2xl overflow-hidden border border-slate-800">
                          <div className="aspect-video bg-slate-800 relative">
                            {item.imageUrl && (
                              <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                            )}
                          </div>
                          <div className="p-3">
                            <div className="text-xs font-bold text-white truncate">{item.title || 'Work Showcase'}</div>
                            <div className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{item.description}</div>
                            {item.projectDate && (
                              <div className="text-[10px] text-purple-400 mt-1 flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {item.projectDate}
                              </div>
                            )}
                            <div className="flex justify-end gap-2 mt-2 pt-2 border-t border-slate-800">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPortfolioItem(item);
                                  setPortfolioForm({
                                    title: item.title,
                                    description: item.description,
                                    projectDate: item.projectDate || ''
                                  });
                                }}
                                className="text-[11px] font-semibold text-purple-400 hover:text-purple-300 flex items-center gap-1"
                              >
                                <Edit2 className="w-3 h-3" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeletePortfolio(item._id)}
                                className="text-[11px] font-semibold text-rose-400 hover:text-rose-300 flex items-center gap-1"
                              >
                                <Trash2 className="w-3 h-3" />
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500 italic p-4 text-center">
                      No portfolio work photos uploaded yet.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 2: EDIT PROFESSIONAL PROFILE FORM */}
          {/* ======================================================== */}
          {activeTab === 'edit' && (
            <div className="bg-slate-950 rounded-3xl p-6 sm:p-8 border border-slate-800 shadow-sm space-y-8">
              <form onSubmit={handleSaveProfile} className="space-y-6">

                {/* Profile Type Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
                    Profile Type
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setProfileType('Individual')}
                      className={`p-3 rounded-2xl border text-left transition ${
                        profileType === 'Individual'
                          ? 'border-purple-500 bg-purple-950/40 ring-1 ring-purple-500'
                          : 'border-slate-800 bg-slate-900 text-slate-400'
                      }`}
                    >
                      <div className="text-xs font-bold text-white">Individual Professional</div>
                      <div className="text-[11px] text-slate-400">Solo skilled tradesperson or freelancer</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setProfileType('Institution')}
                      className={`p-3 rounded-2xl border text-left transition ${
                        profileType === 'Institution'
                          ? 'border-purple-500 bg-purple-950/40 ring-1 ring-purple-500'
                          : 'border-slate-800 bg-slate-900 text-slate-400'
                      }`}
                    >
                      <div className="text-xs font-bold text-white">Institution / Enterprise</div>
                      <div className="text-[11px] text-slate-400">Workshop, trade academy, or registered agency</div>
                    </button>
                  </div>
                </div>

                {/* Primary Category & Custom Category */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Primary Service Category *
                    </label>
                    <select
                      value={serviceCategory}
                      onChange={(e) => setServiceCategory(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      {categories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  {serviceCategory === 'Other' && (
                    <div>
                      <label className="block text-xs font-bold text-purple-400 uppercase tracking-wider mb-1">
                        Enter Your Service Category *
                      </label>
                      <input
                        type="text"
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        placeholder="e.g. Solar Installation, Drone Repair"
                        className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-purple-500 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Total Experience (Years)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>

                {/* Experience Description */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                    Experience Summary (Optional)
                  </label>
                  <input
                    type="text"
                    value={experienceDescription}
                    onChange={(e) => setExperienceDescription(e.target.value)}
                    placeholder="e.g. 5 years certified residential electrician, specialized in high-voltage wiring"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                {/* Skills Management */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                    Skills Management (Add custom skills & chips)
                  </label>
                  <div className="flex gap-2 mb-3">
                    <input
                      type="text"
                      value={skillInput}
                      onChange={(e) => setSkillInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addSkill();
                        }
                      }}
                      placeholder="Add a new skill and press Add..."
                      className="flex-1 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                    <button
                      type="button"
                      onClick={() => addSkill()}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold flex items-center gap-1"
                    >
                      <Plus className="w-4 h-4" />
                      Add Skill
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5 p-3 rounded-2xl bg-slate-900 border border-slate-800">
                    {skillsList.map((skill, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-900/60 text-purple-300 border border-purple-800"
                      >
                        {skill}
                        <button
                          type="button"
                          onClick={() => removeSkill(idx)}
                          className="hover:text-rose-400 transition"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Service Rates & Pricing */}
                <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <IndianRupee className="w-4 h-4 text-purple-400" />
                    Service Charges & Rates
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Average Rate (₹) *</label>
                      <input
                        type="number"
                        min="1"
                        value={averageRate}
                        onChange={(e) => setAverageRate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Minimum Charge (₹)</label>
                      <input
                        type="number"
                        min="0"
                        value={minServiceCharge}
                        onChange={(e) => setMinServiceCharge(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Maximum Charge (₹)</label>
                      <input
                        type="number"
                        min="0"
                        value={maxServiceCharge}
                        onChange={(e) => setMaxServiceCharge(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Pricing Unit *</label>
                      <select
                        value={pricingUnit}
                        onChange={(e) => setPricingUnit(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                      >
                        {PRICING_UNITS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Estimated Work Duration */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-purple-400" />
                    Estimated Work Duration
                  </label>
                  <select
                    value={estimatedDuration}
                    onChange={(e) => setEstimatedDuration(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {DURATION_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  {estimatedDuration === 'Custom Duration' && (
                    <input
                      type="text"
                      value={customDuration}
                      onChange={(e) => setCustomDuration(e.target.value)}
                      placeholder="e.g. 2–3 hours depending on project scope"
                      className="w-full mt-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white"
                    />
                  )}
                </div>

                {/* Bio */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                    Public Bio & Experience
                  </label>
                  <textarea
                    rows="3"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  ></textarea>
                </div>

                {/* Location Fields */}
                <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-purple-400" />
                    Service Operating Location
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Street Address</label>
                      <input
                        type="text"
                        value={street}
                        onChange={(e) => setStreet(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">City / Locality *</label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">District *</label>
                      <input
                        type="text"
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">State *</label>
                      <input
                        type="text"
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Postal PIN Code</label>
                      <input
                        type="text"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Save Button */}
                <div className="flex justify-end pt-4 border-t border-slate-800">
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-2"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Save Professional Profile
                  </button>
                </div>
              </form>

              {/* In-Place Resume Upload Section */}
              <div className="pt-6 border-t border-slate-800">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-purple-400" />
                  Update / Replace Resume Document
                </h4>
                <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-white">
                      Current: {resumeInfo?.originalName || 'No resume uploaded'}
                    </div>
                    <div className="text-[11px] text-slate-400">PDF, DOC, or DOCX formats accepted (max 10 MB).</div>
                  </div>
                  <label className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold cursor-pointer transition flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    {resumeUploading ? 'Uploading...' : 'Upload New Resume'}
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={(e) => handleResumeUpload(e.target.files[0])}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* In-Place Government ID Upload Section */}
              <div className="pt-6 border-t border-slate-800">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-purple-400" />
                  Submit / Replace Government ID (KYC)
                </h4>
                <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">ID Document Type</label>
                      <select
                        value={govtIdType}
                        onChange={(e) => setGovtIdType(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                      >
                        <option value="Aadhaar Card">Aadhaar Card</option>
                        <option value="PAN Card">PAN Card</option>
                        <option value="Voter ID">Voter ID</option>
                        <option value="Driving License">Driving License</option>
                        <option value="Passport">Passport</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">ID Number (Optional)</label>
                      <input
                        type="text"
                        value={govtIdNumber}
                        onChange={(e) => setGovtIdNumber(e.target.value)}
                        placeholder="e.g. XXXX-XXXX-9012"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-purple-950/30 border border-purple-900/40 flex items-start gap-2">
                    <input
                      type="checkbox"
                      id="editDpdp"
                      checked={dpdpConsent}
                      onChange={(e) => setDpdpConsent(e.target.checked)}
                      className="w-4 h-4 mt-0.5 accent-purple-600 rounded cursor-pointer"
                    />
                    <label htmlFor="editDpdp" className="text-[11px] text-slate-300 leading-relaxed cursor-pointer">
                      <strong>DPDP Act 2023 Consent:</strong> I voluntarily consent to SkillConnect securely storing and reviewing my identification document for account verification.
                    </label>
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold cursor-pointer transition flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5" />
                      {govtIdUploading ? 'Submitting...' : 'Upload ID Front Side'}
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) => handleGovtIdUpload(e.target.files[0], null)}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Edit Portfolio Item Modal */}
          {editingPortfolioItem && (
            <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
              <div className="bg-slate-950 rounded-2xl p-6 border border-slate-800 max-w-md w-full space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">Edit Portfolio Item</h3>
                  <button onClick={() => setEditingPortfolioItem(null)} className="text-slate-400 hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Project Title</label>
                  <input
                    type="text"
                    value={portfolioForm.title}
                    onChange={(e) => setPortfolioForm({ ...portfolioForm, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Project Date</label>
                  <input
                    type="text"
                    value={portfolioForm.projectDate}
                    onChange={(e) => setPortfolioForm({ ...portfolioForm, projectDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">Description</label>
                  <textarea
                    rows="3"
                    value={portfolioForm.description}
                    onChange={(e) => setPortfolioForm({ ...portfolioForm, description: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white"
                  ></textarea>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingPortfolioItem(null)}
                    className="px-3 py-1.5 rounded-xl border border-slate-800 text-xs text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdatePortfolio(editingPortfolioItem._id)}
                    className="px-4 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs font-bold text-white"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
};

export default ProviderProfile;
