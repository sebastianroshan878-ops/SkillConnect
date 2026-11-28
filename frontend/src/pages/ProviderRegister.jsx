import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Briefcase,
  User,
  Mail,
  Lock,
  Phone,
  ArrowLeft,
  ArrowRight,
  Loader2,
  AlertCircle,
  Upload,
  Image as ImageIcon,
  AtSign,
  Eye,
  EyeOff,
  Plus,
  X,
  FileText,
  ShieldCheck,
  Clock,
  IndianRupee,
  MapPin,
  Building,
  Sparkles,
  Trash2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Info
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

const CATEGORY_SKILL_SUGGESTIONS = {
  'Electrical Services': ['House Wiring', 'Electrical Installation', 'Fan Repair', 'Inverter Repair', 'Electrical Maintenance', 'Circuit Breaker', 'Three Phase'],
  'Plumbing': ['Pipe Fitting', 'Leak Detection', 'Drain Cleaning', 'Water Heater Repair', 'Tap & Faucet Fixing', 'Bathroom Plumbing', 'Sanitary Work'],
  'Cleaning Services': ['Deep Home Cleaning', 'Sofa & Upholstery Cleaning', 'Floor Polishing', 'Kitchen Sanitization', 'Bathroom Deep Clean', 'Window Cleaning'],
  'Transportation': ['Cab Driver', 'Heavy Vehicle Operator', 'Chauffeur', 'Airport Transfer', 'Parcel & Freight Delivery', 'Intercity Moving'],
  'Healthcare': ['Home Nursing Care', 'Elderly Assistance', 'Physiotherapy', 'Post-Op Patient Care', 'Medical Attendant', 'First Aid'],
  'Home Maintenance': ['General Handyman', 'Furniture Assembly', 'Door & Window Repair', 'Tile & Grout Fixing', 'Locksmith', 'Minor Masonry'],
  'Photography': ['Portrait Photography', 'Event & Wedding Shoot', 'Product Photography', 'Cinematography', 'Photo Editing & Lightroom', 'Drone Video'],
  'Graphic Design': ['Logo & Brand Identity', 'UI/UX Design', 'Social Media Graphics', 'Figma Prototyping', 'Flyers & Brochures', 'Packaging Design'],
  'Education & Tutoring': ['Math Tutoring', 'Science Coaching', 'English Language Training', 'Coding for Kids', 'Music Lessons', 'Exam Preparation'],
  'Computer & Technical Services': ['PC & Laptop Repair', 'OS Installation', 'Hardware Upgrades', 'Home Networking & Wi-Fi', 'Virus Removal', 'Data Recovery'],
  'Repair Services': ['AC Servicing & Gas Refill', 'Refrigerator Repair', 'Washing Machine Servicing', 'Microwave Repair', 'TV Mounting & Repair'],
  'Other': ['Specialized Consultation', 'Custom Crafting', 'Technical Analysis', 'On-Demand Assistance']
};

const DURATION_OPTIONS = [
  '30 minutes',
  '1–2 hours',
  'Half day (3–4 hours)',
  '1 day',
  'Multiple days',
  'Custom Duration'
];

const PRICING_UNITS = [
  'Per Hour',
  'Per Day',
  'Per Visit',
  'Per Project'
];

const ProviderRegister = () => {
  const { registerProvider } = useAuth();
  const navigate = useNavigate();

  // Wizard Step Management (1: Account, 2: Profile & Category, 3: Documents & KYC, 4: Portfolio, 5: Summary)
  const [currentStep, setCurrentStep] = useState(1);

  // Categories from backend
  const [categories, setCategories] = useState([]);

  // Form Data State
  const [formData, setFormData] = useState({
    // Step 1: Account
    name: '',
    username: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    profileType: 'Individual', // 'Individual' | 'Institution'

    // Step 2: Professional Profile
    serviceCategory: 'Electrical Services',
    customCategory: '',
    experienceYears: '2',
    experienceDescription: '',
    averageRate: '500',
    minServiceCharge: '300',
    maxServiceCharge: '800',
    pricingUnit: 'Per Hour',
    estimatedDuration: '1–2 hours',
    customEstimatedDuration: '',
    bio: '',
    street: '',
    city: 'Ulikkal',
    district: 'Kannur',
    state: 'Kerala',
    postalCode: '670705',

    // Step 3: Verification & Govt ID
    governmentIdType: 'Aadhaar Card',
    governmentIdNumber: '',
    dpdpConsentGiven: false,

    // Step 4: Portfolio
    portfolioTitle: '',
    portfolioDescription: '',
    projectDate: ''
  });

  // Skills List
  const [skillsList, setSkillsList] = useState(['House Wiring', 'Electrical Installation', 'Inverter Repair']);
  const [skillInput, setSkillInput] = useState('');

  // Files
  const [avatar, setAvatar] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [govtIdFront, setGovtIdFront] = useState(null);
  const [govtIdBack, setGovtIdBack] = useState(null);
  const [portfolioFiles, setPortfolioFiles] = useState([]);
  const [portfolioPreviews, setPortfolioPreviews] = useState([]);

  // UI States
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    fetch('/api/categories')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.categories && data.categories.length > 0) {
          const names = data.categories.map((c) => c.name);
          // Combine with predefined list while preserving order & preventing duplicates
          const combined = Array.from(new Set([...PREDEFINED_CATEGORIES, ...names]));
          setCategories(combined);
        } else {
          setCategories(PREDEFINED_CATEGORIES);
        }
      })
      .catch(() => setCategories(PREDEFINED_CATEGORIES));
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  // Avatar change preview
  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatar(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  // Resume file change
  const handleResumeChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const ext = file.name.split('.').pop().toLowerCase();
      if (!['pdf', 'doc', 'docx'].includes(ext)) {
        setError('Resume must be a PDF or Word document (.doc, .docx).');
        return;
      }
      setResumeFile(file);
      setError('');
    }
  };

  const removeResume = () => {
    setResumeFile(null);
  };

  // Portfolio files change
  const handlePortfolioChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      setPortfolioFiles((prev) => [...prev, ...files]);
      const newPreviews = files.map((f) => URL.createObjectURL(f));
      setPortfolioPreviews((prev) => [...prev, ...newPreviews]);
    }
  };

  const removePortfolioFile = (index) => {
    setPortfolioFiles((prev) => prev.filter((_, i) => i !== index));
    setPortfolioPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  // Skills Management
  const addSkill = (skillToAdd) => {
    const s = (skillToAdd || skillInput).trim();
    if (!s) return;
    const exists = skillsList.some((item) => item.toLowerCase() === s.toLowerCase());
    if (exists) {
      setError(`Skill "${s}" is already in your skills list.`);
      return;
    }
    setSkillsList([...skillsList, s]);
    setSkillInput('');
    setError('');
  };

  const removeSkill = (indexToRemove) => {
    setSkillsList(skillsList.filter((_, i) => i !== indexToRemove));
  };

  // Step Navigation & Validation
  const validateStep = (step) => {
    setError('');

    if (step === 1) {
      if (!formData.name.trim()) return 'Full Name is required.';
      const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,})+$/;
      if (!emailRegex.test(formData.email.trim())) return 'Please enter a valid email address.';
      if (!formData.phone.trim() || formData.phone.trim().length < 7) {
        return 'Please enter a valid phone number (at least 7 digits).';
      }
      if (formData.password.length < 6) return 'Password must be at least 6 characters.';
      if (formData.password !== formData.confirmPassword) return 'Passwords do not match.';
    }

    if (step === 2) {
      if (formData.serviceCategory === 'Other' && !formData.customCategory.trim()) {
        return 'Please enter your custom service category.';
      }
      if (skillsList.length === 0) {
        return 'Please add at least one certified skill or trade.';
      }
      if (!formData.bio.trim() || formData.bio.trim().length < 20) {
        return 'Please write a brief professional bio (minimum 20 characters).';
      }
      if (!formData.city.trim() || !formData.district.trim()) {
        return 'City and District are required for your service location.';
      }
    }

    if (step === 3) {
      // Step 3 validation (Government ID & DPDP Consent)
      if (govtIdFront && !formData.dpdpConsentGiven) {
        return 'Please accept the DPDP Act 2023 consent checkbox before submitting your identity document.';
      }
    }

    return null;
  };

  const handleNextStep = () => {
    const err = validateStep(currentStep);
    if (err) {
      setError(err);
      return;
    }
    setError('');
    setCurrentStep((prev) => Math.min(prev + 1, 5));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrevStep = () => {
    setError('');
    setCurrentStep((prev) => Math.max(prev - 1, 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Final Form Submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const err = validateStep(currentStep);
    if (err) {
      setError(err);
      return;
    }

    setLoading(true);

    try {
      const data = new FormData();

      // Append standard text fields
      Object.keys(formData).forEach((key) => {
        data.append(key, formData[key]);
      });

      // Append skills as JSON array string
      data.append('skills', JSON.stringify(skillsList));

      // Append estimated duration
      const finalDuration =
        formData.estimatedDuration === 'Custom Duration' && formData.customEstimatedDuration
          ? formData.customEstimatedDuration
          : formData.estimatedDuration;
      data.set('estimatedDuration', finalDuration);

      // Append files
      if (avatar) data.append('avatar', avatar);
      if (resumeFile) data.append('resume', resumeFile);
      if (govtIdFront) data.append('governmentIdFront', govtIdFront);
      if (govtIdBack) data.append('governmentIdBack', govtIdBack);

      for (let i = 0; i < portfolioFiles.length; i++) {
        data.append('portfolio', portfolioFiles[i]);
      }

      await registerProvider(data);
      setSuccessMsg('Account registered successfully! Redirecting to Provider Verification Portal...');
      setTimeout(() => {
        navigate('/provider/verification-status');
      }, 1500);
    } catch (err) {
      setError(err.message || 'Provider registration failed. Please review your information.');
    } finally {
      setLoading(false);
    }
  };

  // Active suggestions for skills
  const activeSuggestions =
    CATEGORY_SKILL_SUGGESTIONS[formData.serviceCategory] || CATEGORY_SKILL_SUGGESTIONS['Other'];

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center bg-gradient-to-b from-[#EEF5FF] via-[#F4F8FC] to-[#FFFFFF] dark:from-[#0B0F19] dark:via-[#0F172A] dark:to-[#0B0F19] transition-colors duration-200">
      <div className="max-w-4xl w-full bg-white dark:bg-[#111827] rounded-3xl shadow-apple-lg border border-slate-200/80 dark:border-[#1F2E45] p-6 sm:p-10 relative backdrop-blur-xl">

        {/* Navigation Header */}
        <div className="flex items-center justify-between mb-6">
          <Link
            to="/select-role"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition px-3 py-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-[#151F32]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Role Selection
          </Link>
          <div className="text-xs font-bold text-purple-600 dark:text-purple-400 uppercase tracking-widest">
            Step {currentStep} of 5
          </div>
        </div>

        {/* Title & Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-purple-50 dark:bg-purple-950/60 border border-purple-100 dark:border-purple-900/40 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto mb-3 shadow-apple-sm">
            <Briefcase className="w-7 h-7" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white">
            Join as a Service Provider
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-lg mx-auto">
            Complete your trade registration and professional profile to start receiving verified customer bookings in your area.
          </p>
        </div>

        {/* Progress Stepper Bar */}
        <div className="mb-8">
          <div className="grid grid-cols-5 gap-2 sm:gap-4 text-center">
            {[
              { num: 1, label: 'Account', icon: User },
              { num: 2, label: 'Profile & Category', icon: Briefcase },
              { num: 3, label: 'Resume & KYC', icon: FileText },
              { num: 4, label: 'Portfolio', icon: ImageIcon },
              { num: 5, label: 'Summary', icon: CheckCircle2 }
            ].map((st) => {
              const Icon = st.icon;
              const isPassed = currentStep > st.num;
              const isCurrent = currentStep === st.num;
              return (
                <div key={st.num} className="flex flex-col items-center">
                  <div
                    onClick={() => {
                      if (st.num < currentStep) setCurrentStep(st.num);
                    }}
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-2xl flex items-center justify-center font-bold text-xs transition cursor-pointer ${
                      isPassed
                        ? 'bg-purple-600 text-white shadow-apple-sm'
                        : isCurrent
                        ? 'bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 ring-2 ring-purple-600 shadow-apple-sm'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span
                    className={`text-[10px] sm:text-xs font-semibold mt-1.5 transition hidden sm:block ${
                      isCurrent
                        ? 'text-purple-600 dark:text-purple-400 font-bold'
                        : isPassed
                        ? 'text-slate-900 dark:text-white'
                        : 'text-slate-400 dark:text-slate-600'
                    }`}
                  >
                    {st.label}
                  </span>
                </div>
              );
            })}
          </div>
          {/* Connecting Line Indicator */}
          <div className="w-full bg-slate-200 dark:bg-slate-800 h-1 rounded-full mt-3 overflow-hidden">
            <div
              className="bg-purple-600 h-full transition-all duration-300"
              style={{ width: `${(currentStep / 5) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* Error / Success Notifications */}
        {error && (
          <div className="p-4 mb-6 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-4 mb-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-xs flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* ======================================================== */}
          {/* STEP 1: PROVIDER ACCOUNT REGISTRATION */}
          {/* ======================================================== */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <User className="w-4 h-4 text-purple-600" />
                  1. Account Credentials & Profile Type
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Set up your login credentials and choose whether you operate as an individual technician or an institution/organization.
                </p>
              </div>

              {/* Profile Type Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Select Profile Type *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    onClick={() => setFormData({ ...formData, profileType: 'Individual' })}
                    className={`p-4 rounded-2xl border cursor-pointer transition flex items-start gap-3 ${
                      formData.profileType === 'Individual'
                        ? 'border-purple-600 bg-purple-50/50 dark:bg-purple-950/30 ring-1 ring-purple-600'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <User className={`w-5 h-5 mt-0.5 ${formData.profileType === 'Individual' ? 'text-purple-600' : 'text-slate-400'}`} />
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">Individual Professional</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Independent skilled professional, freelancer, or solo service specialist.
                      </div>
                    </div>
                  </div>

                  <div
                    onClick={() => setFormData({ ...formData, profileType: 'Institution' })}
                    className={`p-4 rounded-2xl border cursor-pointer transition flex items-start gap-3 ${
                      formData.profileType === 'Institution'
                        ? 'border-purple-600 bg-purple-50/50 dark:bg-purple-950/30 ring-1 ring-purple-600'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <Building className={`w-5 h-5 mt-0.5 ${formData.profileType === 'Institution' ? 'text-purple-600' : 'text-slate-400'}`} />
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">Institution / Enterprise</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Registered workshop, trade academy, agency, or multi-technician service firm.
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Name & Username */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {formData.profileType === 'Institution' ? 'Institution / Business Name *' : 'Full Name *'}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                    <input
                      type="text"
                      required
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder={formData.profileType === 'Institution' ? 'e.g. Apex Electrical Works' : 'e.g. Rajesh Kumar'}
                      className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Username (Optional)
                  </label>
                  <div className="relative">
                    <AtSign className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                    <input
                      type="text"
                      name="username"
                      value={formData.username}
                      onChange={handleChange}
                      placeholder="e.g. rajesh_electrician"
                      className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                    />
                  </div>
                </div>
              </div>

              {/* Email & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                    <input
                      type="email"
                      required
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="rajesh@trades.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Phone Number *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                    <input
                      type="tel"
                      required
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="+91 98450 12345"
                      className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                    />
                  </div>
                </div>
              </div>

              {/* Passwords */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Min 6 characters"
                      className="w-full pl-10 pr-10 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Confirm Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      placeholder="Re-enter password"
                      className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                    />
                  </div>
                </div>
              </div>

              {/* Profile Avatar Upload */}
              <div className="pt-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Profile Avatar / Logo (Optional)
                </label>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {avatarPreview ? (
                      <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-6 h-6 text-slate-400" />
                    )}
                  </div>
                  <div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      className="text-xs text-slate-500 dark:text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-purple-50 dark:file:bg-purple-950/60 file:text-purple-700 dark:file:text-purple-300 hover:file:bg-purple-100 cursor-pointer"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">Recommended: Square PNG or JPG, max 5 MB</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* STEP 2: PROFESSIONAL PROFILE, CATEGORY, SKILLS & RATES */}
          {/* ======================================================== */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-purple-600" />
                  2. Trade Category, Skills, Pricing & Location
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Select your primary service category, add specific skills, set your rates, and define your operating location.
                </p>
              </div>

              {/* 2A: Primary Service Category & "Other" Custom Category */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Primary Service Category *
                </label>
                <select
                  name="serviceCategory"
                  value={formData.serviceCategory}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                {/* DYNAMIC "OTHER" INPUT FIELD */}
                {formData.serviceCategory === 'Other' && (
                  <div className="mt-3 p-4 rounded-2xl bg-purple-50/60 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/50">
                    <label className="block text-xs font-bold text-purple-900 dark:text-purple-300 mb-1 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                      Enter Your Service Category *
                    </label>
                    <input
                      type="text"
                      name="customCategory"
                      value={formData.customCategory}
                      onChange={handleChange}
                      placeholder="e.g. Solar Panel Technician, Drone Operator, Aquarium Specialist"
                      className="w-full px-4 py-2.5 rounded-xl border border-purple-300 dark:border-purple-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                    <p className="text-[11px] text-purple-700 dark:text-purple-300 mt-1">
                      This custom category will be automatically registered in MongoDB and made available for future searches and registrations.
                    </p>
                  </div>
                )}
              </div>

              {/* 2B: Skills Management with Tags & Suggestions */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Skills & Expertise * (Add multiple skills)
                </label>

                {/* Add Skill Input & Button */}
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
                    placeholder="Type a skill and click Add or press Enter..."
                    className="flex-1 px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                  />
                  <button
                    type="button"
                    onClick={() => addSkill()}
                    className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-2xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Add Skill
                  </button>
                </div>

                {/* Current Skills Chips */}
                <div className="flex flex-wrap gap-2 mb-3 min-h-[38px] p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                  {skillsList.length === 0 ? (
                    <span className="text-xs text-slate-400 italic">No skills added yet. Add at least one skill above.</span>
                  ) : (
                    skillsList.map((skill, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800 shadow-apple-sm animate-in fade-in"
                      >
                        {skill}
                        <button
                          type="button"
                          onClick={() => removeSkill(idx)}
                          className="hover:text-rose-600 dark:hover:text-rose-400 transition"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))
                  )}
                </div>

                {/* Popular Suggestions for Current Category */}
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 block mb-1.5">
                    Click to quickly add suggested skills for {formData.serviceCategory}:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {activeSuggestions.map((sug, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => addSkill(sug)}
                        className="text-[11px] px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-purple-50 dark:hover:bg-purple-950/60 hover:text-purple-600 text-slate-600 dark:text-slate-400 transition border border-slate-200 dark:border-slate-700"
                      >
                        + {sug}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 2C: Work Experience */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Total Experience (Years) *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    name="experienceYears"
                    value={formData.experienceYears}
                    onChange={handleChange}
                    placeholder="e.g. 3 (or 0 for beginner)"
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Beginners & apprentices are welcome (enter 0 or 0.5)</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Experience Summary (Optional)
                  </label>
                  <input
                    type="text"
                    name="experienceDescription"
                    value={formData.experienceDescription}
                    onChange={handleChange}
                    placeholder="e.g. 3 years residential electrical contractor"
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                  />
                </div>
              </div>

              {/* 2D: Service Charges and Pricing Section */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <IndianRupee className="w-4 h-4 text-purple-600" />
                  Service Charges & Pricing Details
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Average Rate (₹) *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      name="averageRate"
                      value={formData.averageRate}
                      onChange={handleChange}
                      placeholder="500"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Minimum Charge (₹) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      name="minServiceCharge"
                      value={formData.minServiceCharge}
                      onChange={handleChange}
                      placeholder="300"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Maximum Charge (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      name="maxServiceCharge"
                      value={formData.maxServiceCharge}
                      onChange={handleChange}
                      placeholder="800 (optional)"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Pricing Unit *
                    </label>
                    <select
                      name="pricingUnit"
                      value={formData.pricingUnit}
                      onChange={handleChange}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm"
                    >
                      {PRICING_UNITS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="text-[11px] text-slate-400">
                  Preview on Profile: <span className="font-semibold text-purple-600 dark:text-purple-400">₹{formData.minServiceCharge || formData.averageRate} {formData.maxServiceCharge ? `- ₹${formData.maxServiceCharge}` : ''} {formData.pricingUnit}</span>
                </div>
              </div>

              {/* 2E: Estimated Work Duration */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-purple-600" />
                  Estimated Work Duration
                </label>
                <select
                  name="estimatedDuration"
                  value={formData.estimatedDuration}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                >
                  {DURATION_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>

                {formData.estimatedDuration === 'Custom Duration' && (
                  <input
                    type="text"
                    name="customEstimatedDuration"
                    value={formData.customEstimatedDuration}
                    onChange={handleChange}
                    placeholder="e.g. 45 mins to 1 hour depending on job"
                    className="w-full mt-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                  />
                )}
              </div>

              {/* 2F: Professional Description / Bio */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Professional Description / Bio *
                  </label>
                  <span className={`text-[11px] ${formData.bio.length < 20 ? 'text-amber-500' : 'text-slate-400'}`}>
                    {formData.bio.length} / 2000 chars (min 20)
                  </span>
                </div>
                <textarea
                  rows="3"
                  required
                  name="bio"
                  value={formData.bio}
                  onChange={handleChange}
                  placeholder="Describe your background, years of experience, specialized services, certifications, and why clients should choose your service..."
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-600"
                ></textarea>
              </div>

              {/* 2G: Service Location */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-purple-600" />
                  Service Operating Location *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                  <input
                    type="text"
                    name="street"
                    value={formData.street}
                    onChange={handleChange}
                    placeholder="Street / Workshop Address"
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                  />
                  <input
                    type="text"
                    required
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    placeholder="City / Locality (e.g. Ulikkal)"
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    name="district"
                    value={formData.district}
                    onChange={handleChange}
                    placeholder="District (e.g. Kannur)"
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                  />
                  <input
                    type="text"
                    required
                    name="state"
                    value={formData.state}
                    onChange={handleChange}
                    placeholder="State (e.g. Kerala)"
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                  />
                  <input
                    type="text"
                    name="postalCode"
                    value={formData.postalCode}
                    onChange={handleChange}
                    placeholder="PIN Code (e.g. 670705)"
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* STEP 3: DEDICATED RESUME UPLOAD & GOVERNMENT ID (KYC) */}
          {/* ======================================================== */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-purple-600" />
                  3. Resume Upload & Government ID Verification
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Upload your professional resume and identification documents for account verification. All documents are stored securely in encrypted private storage.
                </p>
              </div>

              {/* 3: DEDICATED RESUME UPLOAD (DYNAMIC BY JOB CATEGORY) */}
              {(() => {
                const selectedCatObj = categories.find((c) => c._id === formData.categoryId || c.name === formData.serviceCategory);
                const requiresResume = selectedCatObj ? selectedCatObj.requiresResume : /developer|software|design|graphic|account|consult/i.test(formData.serviceCategory || '');
                const isManualTrade = /driver|transport|porter|loading|shifting|delivery|clean/i.test(formData.serviceCategory || '');

                return (
                  <div className={`p-5 rounded-2xl border-2 border-dashed ${
                    requiresResume 
                      ? 'border-purple-300 dark:border-purple-800 bg-purple-50/40 dark:bg-purple-950/20' 
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40'
                  }`}>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          requiresResume 
                            ? 'bg-purple-100 dark:bg-purple-900/60 text-purple-600 dark:text-purple-300' 
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                        }`}>
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <span>Professional Resume / CV</span>
                            {requiresResume ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-800">
                                Required for {formData.serviceCategory || 'Trade'}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500">
                                Not Required for {formData.serviceCategory || 'this service'} (Optional)
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {isManualTrade || !requiresResume
                              ? 'For local and manual trades (Drivers, Porters, Cleaning, Loading), a resume is not mandatory.'
                              : 'Supports PDF and Word formats (.doc, .docx). Max size 10 MB.'}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4">
                      {resumeFile ? (
                        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                          <div className="flex items-center gap-2 overflow-hidden">
                            <FileText className="w-4 h-4 text-purple-600 flex-shrink-0" />
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                              {resumeFile.name}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              ({(resumeFile.size / 1024).toFixed(1)} KB)
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={removeResume}
                            className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1 ml-2"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remove
                          </button>
                        </div>
                      ) : (
                        <label className="flex flex-col items-center justify-center p-4 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 cursor-pointer hover:border-purple-500 transition">
                          <Upload className="w-6 h-6 text-purple-600 mb-1" />
                          <span className="text-xs font-bold text-purple-600 dark:text-purple-400">
                            {requiresResume ? 'Select Resume File *' : 'Optionally Select Resume File'}
                          </span>
                          <span className="text-[10px] text-slate-400 mt-0.5">
                            Click to browse PDF, DOC, or DOCX document
                          </span>
                          <input
                            type="file"
                            accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                            onChange={handleResumeChange}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* 4: GOVERNMENT ID VERIFICATION SECTION */}
              <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-purple-600" />
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      Government ID Verification (KYC)
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Required for badge authorization and account activation.
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      ID Document Type *
                    </label>
                    <select
                      name="governmentIdType"
                      value={formData.governmentIdType}
                      onChange={handleChange}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                    >
                      <option value="Aadhaar Card">Aadhaar Card</option>
                      <option value="PAN Card">PAN Card</option>
                      <option value="Voter ID">Voter ID</option>
                      <option value="Driving License">Driving License</option>
                      <option value="Passport">Passport</option>
                      <option value="Other Government ID">Other Government ID</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      ID Number (Optional / Masked)
                    </label>
                    <input
                      type="text"
                      name="governmentIdNumber"
                      value={formData.governmentIdNumber}
                      onChange={handleChange}
                      placeholder="e.g. XXXX-XXXX-9012"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
                    />
                  </div>
                </div>

                {/* Upload Front & Back Sides */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Upload Front Side *
                    </label>
                    <div className="p-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800/40">
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) => setGovtIdFront(e.target.files[0])}
                        className="text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-semibold file:bg-purple-100 dark:file:bg-purple-900/60 file:text-purple-700 dark:file:text-purple-300 cursor-pointer"
                      />
                      {govtIdFront && (
                        <p className="text-[10px] text-purple-600 font-semibold mt-1">
                          Selected: {govtIdFront.name}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Upload Back Side (if applicable)
                    </label>
                    <div className="p-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800/40">
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) => setGovtIdBack(e.target.files[0])}
                        className="text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-semibold file:bg-purple-100 dark:file:bg-purple-900/60 file:text-purple-700 dark:file:text-purple-300 cursor-pointer"
                      />
                      {govtIdBack && (
                        <p className="text-[10px] text-purple-600 font-semibold mt-1">
                          Selected: {govtIdBack.name}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* DPDP Act 2023 Compliance Consent Checkbox */}
                <div className="p-3 rounded-xl bg-purple-50/50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/40 flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    id="dpdpConsent"
                    name="dpdpConsentGiven"
                    checked={formData.dpdpConsentGiven}
                    onChange={handleChange}
                    className="w-4 h-4 mt-0.5 accent-purple-600 rounded cursor-pointer"
                  />
                  <label htmlFor="dpdpConsent" className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed cursor-pointer">
                    <strong>Digital Personal Data Protection (DPDP) Act 2023 Consent:</strong> I voluntarily consent to SkillConnect storing and verifying my uploaded identification document for professional authentication. I acknowledge that my ID is masked and kept strictly private from public search listings.
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* STEP 4: PORTFOLIO & PREVIOUS WORK SAMPLES */}
          {/* ======================================================== */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-purple-600" />
                  4. Portfolio & Previous Work Showcase
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Upload photos of your past completed projects to showcase your craftsmanship to potential clients.
                </p>
              </div>

              {/* Upload Multi-Images */}
              <div className="p-6 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl text-center bg-slate-50/50 dark:bg-slate-800/40">
                <Upload className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                <label className="cursor-pointer">
                  <span className="text-xs font-bold text-purple-600 hover:text-purple-700 dark:text-purple-400 block mb-1">
                    Upload Project Photos (Before / After)
                  </span>
                  <span className="text-[11px] text-slate-400 block mb-3">
                    Select multiple project images (JPG, PNG, WebP)
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handlePortfolioChange}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Image Previews Grid */}
              {portfolioPreviews.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Selected Project Images ({portfolioPreviews.length})
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {portfolioPreviews.map((src, i) => (
                      <div key={i} className="relative aspect-video rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 group">
                        <img src={src} alt="Project" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => removePortfolioFile(i)}
                          className="absolute top-1.5 right-1.5 p-1 bg-rose-600 text-white rounded-full opacity-80 hover:opacity-100 transition"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Project Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Featured Project Title (Optional)
                  </label>
                  <input
                    type="text"
                    name="portfolioTitle"
                    value={formData.portfolioTitle}
                    onChange={handleChange}
                    placeholder="e.g. Residential Solar Panel & Wiring Upgrade"
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Completion Date (Optional)
                  </label>
                  <input
                    type="text"
                    name="projectDate"
                    value={formData.projectDate}
                    onChange={handleChange}
                    placeholder="e.g. October 2026"
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Work Description / Client Outcome
                  </label>
                  <textarea
                    rows="2"
                    name="portfolioDescription"
                    value={formData.portfolioDescription}
                    onChange={handleChange}
                    placeholder="Detail the problem solved, materials installed, and quality delivered..."
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                  ></textarea>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* STEP 5: COMPREHENSIVE PROVIDER PROFILE SUMMARY */}
          {/* ======================================================== */}
          {currentStep === 5 && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  5. Review Your Provider Profile Summary
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Carefully review your professional details before submitting. You can edit any section later from your Provider Profile dashboard.
                </p>
              </div>

              {/* Summary Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1. Account Details */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                      Account & Identity
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="text-[11px] font-semibold text-purple-600 hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 flex items-center justify-center font-bold text-sm">
                      {formData.name.charAt(0) || 'P'}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">{formData.name}</div>
                      <div className="text-xs text-slate-400">@{formData.username || 'provider'} • {formData.profileType}</div>
                    </div>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
                    <div><strong>Email:</strong> {formData.email}</div>
                    <div><strong>Phone:</strong> {formData.phone}</div>
                  </div>
                </div>

                {/* 2. Primary Category & Skills */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                      Category & Skills
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(2)}
                      className="text-[11px] font-semibold text-purple-600 hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="text-xs mb-2">
                    <span className="font-semibold text-slate-500">Primary Trade:</span>{' '}
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold">
                      {formData.serviceCategory === 'Other' ? formData.customCategory : formData.serviceCategory}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-slate-500 mb-1.5">Skills ({skillsList.length}):</div>
                  <div className="flex flex-wrap gap-1.5">
                    {skillsList.map((s, idx) => (
                      <span key={idx} className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-medium">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                {/* 3. Rates, Experience & Duration */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                      Pricing & Duration
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(2)}
                      className="text-[11px] font-semibold text-purple-600 hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
                    <div><strong>Average Rate:</strong> ₹{formData.averageRate} {formData.pricingUnit}</div>
                    <div><strong>Service Range:</strong> ₹{formData.minServiceCharge} - ₹{formData.maxServiceCharge || formData.averageRate} {formData.pricingUnit}</div>
                    <div><strong>Work Experience:</strong> {formData.experienceYears} Years</div>
                    <div><strong>Estimated Duration:</strong> {formData.estimatedDuration === 'Custom Duration' ? formData.customEstimatedDuration : formData.estimatedDuration}</div>
                  </div>
                </div>

                {/* 4. Service Location */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                      Service Location
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(2)}
                      className="text-[11px] font-semibold text-purple-600 hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1.5">
                    <div><strong>City / Locality:</strong> {formData.city}</div>
                    <div><strong>District:</strong> {formData.district}</div>
                    <div><strong>State:</strong> {formData.state} ({formData.postalCode})</div>
                    {formData.street && <div><strong>Street:</strong> {formData.street}</div>}
                  </div>
                </div>

                {/* 5. Documents & Verification Status */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 md:col-span-2">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                      Verification Documents & Portfolio
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep(3)}
                      className="text-[11px] font-semibold text-purple-600 hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                      <div className="font-semibold text-slate-500 text-[11px]">Resume Document</div>
                      <div className="mt-1 font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-purple-600" />
                        {resumeFile ? resumeFile.name : 'Not Uploaded'}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                      <div className="font-semibold text-slate-500 text-[11px]">Government ID</div>
                      <div className="mt-1 font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
                        {govtIdFront ? `${formData.governmentIdType} (Attached)` : 'Pending Upload'}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                      <div className="font-semibold text-slate-500 text-[11px]">Portfolio Samples</div>
                      <div className="mt-1 font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-purple-600" />
                        {portfolioFiles.length} Photos Attached
                      </div>
                    </div>
                  </div>
                </div>

                {/* 6. Professional Bio */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 md:col-span-2">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Professional Bio
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 italic leading-relaxed">
                    "{formData.bio}"
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Form Action Buttons (Previous, Next, Submit) */}
          <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            {currentStep > 1 ? (
              <button
                type="button"
                onClick={handlePrevStep}
                className="py-2.5 px-5 rounded-full border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold transition flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Previous Step
              </button>
            ) : (
              <div></div>
            )}

            {currentStep < 5 ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="py-2.5 px-6 rounded-full bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-bold shadow-apple-sm transition flex items-center gap-1.5 cursor-pointer"
              >
                Next Step
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={loading}
                className="py-3 px-8 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-full text-xs sm:text-sm font-bold shadow-apple-sm transition flex items-center gap-2 active:scale-95 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Submitting Application...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Submit Provider Application
                  </>
                )}
              </button>
            )}
          </div>
        </form>

        {/* Footer Login Link */}
        <div className="mt-8 pt-4 border-t border-slate-100 dark:border-[#1F2E45] text-center">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Already registered as a provider?{' '}
            <Link
              to="/login/provider"
              className="font-bold text-purple-600 dark:text-purple-400 hover:underline transition ml-1"
            >
              Sign In to Provider Portal
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ProviderRegister;
