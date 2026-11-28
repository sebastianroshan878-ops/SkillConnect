import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import SmartSearchBar from '../components/SmartSearchBar';
import {
  Search,
  MapPin,
  ArrowRight,
  ShieldCheck,
  Zap,
  Headphones,
  CheckCircle,
  ChevronDown,
  Droplet,
  Snowflake,
  Sparkles,
  Paintbrush,
  Armchair,
  ChevronRight,
  Code2,
  GraduationCap,
  Car,
  HeartPulse,
  Wrench,
  Clock,
  Lock,
  CheckCircle2,
  CalendarCheck,
  Users
} from 'lucide-react';

const popularChips = [
  'Electrician',
  'Plumber',
  'AC Repair',
  'Home Cleaning',
  'Web Developer',
  'Carpenter'
];

const sampleCategories = [
  {
    id: 'electrical',
    name: 'Electrical Services',
    icon: Zap,
    iconBg: 'bg-amber-500/15 text-amber-400 border border-amber-500/25',
    query: 'Electrician',
    desc: 'Wiring, switchboards, inverters & power repairs'
  },
  {
    id: 'plumbing',
    name: 'Plumbing Services',
    icon: Droplet,
    iconBg: 'bg-blue-500/15 text-blue-400 border border-blue-500/25',
    query: 'Plumber',
    desc: 'Pipes, leak fixes, taps & drainage solutions'
  },
  {
    id: 'ac-repair',
    name: 'AC & Appliance Repair',
    icon: Snowflake,
    iconBg: 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/25',
    query: 'AC',
    desc: 'Cooling service, gas refills & appliance repair'
  },
  {
    id: 'cleaning',
    name: 'Home Cleaning',
    icon: Sparkles,
    iconBg: 'bg-purple-500/15 text-purple-400 border border-purple-500/25',
    query: 'Cleaning',
    desc: 'Deep cleaning, sanitization & floor care'
  },
  {
    id: 'painting',
    name: 'Painting Services',
    icon: Paintbrush,
    iconBg: 'bg-orange-500/15 text-orange-400 border border-orange-500/25',
    query: 'Painter',
    desc: 'Interior, exterior & waterproof wall styling'
  },
  {
    id: 'interior',
    name: 'Interior Design',
    icon: Armchair,
    iconBg: 'bg-violet-500/15 text-violet-400 border border-violet-500/25',
    query: 'Interior',
    desc: 'Custom woodwork, furniture & modern decor'
  }
];

const howItWorksSteps = [
  {
    step: '01',
    title: 'Search Local Services',
    description:
      'Enter the trade specialist you need and select your locality or use nearby GPS to discover verified providers within 5 to 50 km.',
    icon: Search
  },
  {
    step: '02',
    title: 'Book & Verify Details',
    description:
      'Browse verified trade profiles, upfront hourly rates, and schedule your appointment for a convenient date and time.',
    icon: CalendarCheck
  },
  {
    step: '03',
    title: 'Secure Job Completion',
    description:
      'Experience safe job delivery with arrival verification OTPs, private booking-based chat, and transparent payment.',
    icon: ShieldCheck
  }
];

const Home = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [availableLocations, setAvailableLocations] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [locationDropdownOpen, setLocationDropdownOpen] = useState(false);

  useEffect(() => {
    fetch('/api/customer/india-locations')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.locations) && data.locations.length > 0) {
          setAvailableLocations(data.locations);
          setSelectedLocation(data.locations[0].label);
        } else {
          setAvailableLocations([]);
          setSelectedLocation('All Locations');
        }
      })
      .catch((err) => {
        console.error('Failed to load dynamic locations:', err);
        setSelectedLocation('All Locations');
      });
  }, []);

  const handleChipClick = (chip) => {
    const params = new URLSearchParams();
    params.set('search', chip);
    if (selectedLocation && selectedLocation !== 'All Locations') {
      params.set('location', selectedLocation);
    }
    navigate(`/customer/services?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-[#0B0B0F] text-slate-100 transition-colors duration-200 relative overflow-hidden">
      {/* ================= FULL-WIDTH HERO SECTION (PREMIUM PURPLE SAAS AESTHETIC) ================= */}
      <section className="relative pt-6 sm:pt-10 pb-16 sm:pb-24 overflow-hidden">
        {/* Soft Ambient Spotlight Glow behind Hero Headline & Visual */}
        <div
          aria-hidden="true"
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[850px] sm:w-[1100px] h-[480px] pointer-events-none -z-10"
          style={{
            background:
              'radial-gradient(ellipse 65% 55% at 50% 15%, rgba(147, 51, 234, 0.25), rgba(79, 70, 229, 0.12) 55%, transparent 100%)'
          }}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center min-h-[480px]">
            {/* Left Column: Headline, Search Controls & Discover Chips (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              {/* Top Pill Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-purple-500/30 bg-purple-950/40 text-purple-300 text-xs font-semibold shadow-[0_0_20px_-3px_rgba(168,85,247,0.3)] backdrop-blur-md">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span>{t('heroBadge')}</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-white leading-[1.12]">
                {t('heroHeadline1')} <br />
                <span className="text-gradient-purple">{t('heroHeadline2')}</span> {t('heroHeadline3')}
              </h1>

              {/* Subtitle */}
              <p className="text-sm sm:text-base lg:text-lg text-slate-300/90 leading-relaxed max-w-xl">
                {t('heroSubtitle')}
              </p>

              {/* Smart Search Bar with Live Autocomplete & Location Selector */}
              <div className="pt-1 max-w-2xl">
                <SmartSearchBar
                  initialValue={searchQuery}
                  placeholder={t('searchPlaceholder')}
                  locationSelector={
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setLocationDropdownOpen(!locationDropdownOpen)}
                        className="flex items-center gap-2 text-xs sm:text-sm text-slate-200 hover:text-white font-medium py-1.5 px-3 rounded-full hover:bg-purple-950/40 transition whitespace-nowrap border border-purple-500/20"
                      >
                        <MapPin className="w-4 h-4 text-purple-400 shrink-0" />
                        <span>{selectedLocation || 'Select Area'}</span>
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                      </button>

                      {locationDropdownOpen && (
                        <div className="absolute right-0 sm:left-0 top-full mt-2 w-64 rounded-2xl bg-[#13121F] shadow-[0_20px_50px_rgba(0,0,0,0.85)] border border-purple-500/25 py-2 z-50 animate-in fade-in zoom-in-95 max-h-60 overflow-y-auto">
                          <div className="px-3 py-1.5 text-[10px] font-bold text-purple-400 uppercase tracking-wider">
                            {t('selectServiceArea')}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedLocation('All Locations');
                              setLocationDropdownOpen(false);
                            }}
                            className={`w-full text-left px-3.5 py-1.5 text-xs font-medium transition flex items-center justify-between ${
                              selectedLocation === 'All Locations'
                                ? 'bg-purple-950/60 text-purple-300 font-semibold border-l-2 border-purple-500'
                                : 'text-slate-300 hover:bg-[#1A1829] hover:text-white'
                            }`}
                          >
                            <span>All Locations</span>
                            {selectedLocation === 'All Locations' && (
                              <CheckCircle className="w-3.5 h-3.5 text-purple-400" />
                            )}
                          </button>
                          {availableLocations.map((loc) => {
                            const isSelected = selectedLocation === loc.label;
                            return (
                              <button
                                key={loc.id || loc.label}
                                type="button"
                                onClick={() => {
                                  setSelectedLocation(loc.label);
                                  setLocationDropdownOpen(false);
                                }}
                                className={`w-full text-left px-3.5 py-1.5 text-xs font-medium transition flex items-center justify-between ${
                                  isSelected
                                    ? 'bg-purple-950/60 text-purple-300 font-semibold border-l-2 border-purple-500'
                                    : 'text-slate-300 hover:bg-[#1A1829] hover:text-white'
                                }`}
                              >
                                <span>{loc.label}</span>
                                {isSelected && (
                                  <CheckCircle className="w-3.5 h-3.5 text-purple-400" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  }
                  onSelectSuggestion={(item) => {
                    const params = new URLSearchParams();
                    if (item.type === 'location') {
                      params.set('location', item.label || item.title);
                      if (item.city) params.set('city', item.city);
                      if (item.district) params.set('district', item.district);
                      if (item.state) params.set('state', item.state);
                      if (item.coordinates && item.coordinates.length === 2 && (item.coordinates[0] !== 0 || item.coordinates[1] !== 0)) {
                        params.set('longitude', item.coordinates[0]);
                        params.set('latitude', item.coordinates[1]);
                      }
                    } else if (item.categoryId) {
                      params.set('category', item.categoryId);
                      if (selectedLocation && selectedLocation !== 'All Locations') {
                        params.set('location', selectedLocation);
                      }
                    } else if (item.label || item.title) {
                      params.set('search', item.label || item.title);
                      if (selectedLocation && selectedLocation !== 'All Locations') {
                        params.set('location', selectedLocation);
                      }
                    }
                    navigate(`/customer/services?${params.toString()}`);
                  }}
                  onSubmitSearch={(val) => {
                    const params = new URLSearchParams();
                    if (val && val.trim()) params.set('search', val.trim());
                    if (selectedLocation && selectedLocation !== 'All Locations') {
                      params.set('location', selectedLocation);
                    }
                    navigate(`/customer/services?${params.toString()}`);
                  }}
                />
              </div>

              {/* Popular Searches Chips */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300 mr-1">
                  <Zap className="w-3.5 h-3.5 text-purple-400 fill-purple-400" />
                  <span>{t('popularSearches')}</span>
                </div>
                {popularChips.map((chip) => (
                  <button
                    key={chip}
                    onClick={() => handleChipClick(chip)}
                    className="px-3.5 py-1 text-xs font-medium rounded-full bg-[#161524] border border-purple-500/20 text-slate-300 hover:border-purple-400 hover:text-white hover:bg-purple-950/40 shadow-apple-sm transition-all hover:-translate-y-0.5 cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {/* Multi-Industry Quick Selection Strip */}
              <div className="pt-1 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                  Explore:
                </span>
                <button
                  type="button"
                  onClick={() => navigate('/customer/services?industry=Trades')}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#161524] border border-purple-500/20 text-slate-300 hover:border-amber-400/50 hover:text-amber-300 text-[11px] font-medium transition cursor-pointer"
                >
                  <Wrench className="w-3 h-3 text-amber-400" />
                  <span>Technicians</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/customer/services?industry=Technology')}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#161524] border border-purple-500/20 text-slate-300 hover:border-blue-400/50 hover:text-blue-300 text-[11px] font-medium transition cursor-pointer"
                >
                  <Code2 className="w-3 h-3 text-blue-400" />
                  <span>Web & Design</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/customer/services?industry=Transport')}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#161524] border border-purple-500/20 text-slate-300 hover:border-emerald-400/50 hover:text-emerald-300 text-[11px] font-medium transition cursor-pointer"
                >
                  <Car className="w-3 h-3 text-emerald-400" />
                  <span>Drivers</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/customer/services?industry=Education')}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#161524] border border-purple-500/20 text-slate-300 hover:border-indigo-400/50 hover:text-indigo-300 text-[11px] font-medium transition cursor-pointer"
                >
                  <GraduationCap className="w-3 h-3 text-indigo-400" />
                  <span>Tutors</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/customer/services?industry=Healthcare')}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#161524] border border-purple-500/20 text-slate-300 hover:border-rose-400/50 hover:text-rose-300 text-[11px] font-medium transition cursor-pointer"
                >
                  <HeartPulse className="w-3 h-3 text-rose-400" />
                  <span>Care & Health</span>
                </button>
              </div>
            </div>

            {/* Right Column: Hero Person Visual Composition (5 cols) */}
            <div className="lg:col-span-5 relative flex justify-center lg:justify-end">
              <div className="relative w-full max-w-[460px] group select-none">
                {/* Ambient Purple Backlight Glow Aura */}
                <div
                  aria-hidden="true"
                  className="absolute -inset-4 bg-gradient-to-tr from-purple-600/35 via-violet-600/25 to-indigo-600/20 rounded-3xl blur-3xl opacity-80 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none -z-10"
                />

                {/* Glass Composition Container */}
                <div className="relative rounded-3xl overflow-hidden border border-purple-500/25 bg-[#12111D]/80 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8),0_0_40px_-5px_rgba(147,51,234,0.3)] aspect-[4/3] sm:aspect-[6/5] lg:aspect-[4/3] flex items-center justify-center">
                  <img
                    src="/hero-worker-seamless.png"
                    alt="SkillConnect Verified Professional Specialist"
                    className="w-full h-full object-cover object-top scale-[1.03] transform transition-transform duration-700 group-hover:scale-105"
                  />

                  {/* Gradient Overlays for Seamless Dark-Theme Integration */}
                  {/* 1. Bottom Shadow Blend */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0F] via-transparent to-transparent opacity-90 pointer-events-none" />
                  {/* 2. Left Soft Edge Blend */}
                  <div className="absolute inset-0 bg-gradient-to-r from-[#0B0B0F]/70 via-transparent to-transparent pointer-events-none" />
                  {/* 3. Subtle Violet Ambient Tint */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-purple-900/20 via-transparent to-violet-500/10 mix-blend-color pointer-events-none" />

                  {/* Subtle Inset Rim Border */}
                  <div className="absolute inset-0 ring-1 ring-inset ring-purple-500/25 rounded-3xl pointer-events-none" />
                </div>

                {/* Authentic Platform Verification Badge (Bottom Overlay) */}
                <div className="absolute -bottom-4 left-4 sm:left-6 z-20 flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#12111D]/90 backdrop-blur-xl border border-purple-500/30 shadow-[0_10px_30px_rgba(0,0,0,0.7),0_0_20px_rgba(147,51,234,0.25)] hover-lift">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-[0_0_12px_rgba(147,51,234,0.5)] shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white tracking-tight flex items-center gap-1.5">
                      <span>Verified Trade Network</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    </div>
                    <div className="text-[10px] text-purple-300/80">Govt ID & Skill Vetted</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ================= 4 PLATFORM FEATURE CARDS ================= */}
          <div className="mt-14 sm:mt-20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
            {/* Card 1: Verified Professionals */}
            <div className="saas-card rounded-3xl p-5 sm:p-6 transition-all duration-300 hover:-translate-y-1 group flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-purple-950/60 border border-purple-500/30 text-purple-400 flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(147,51,234,0.2)] group-hover:scale-105 transition-transform">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">{t('featVerified')}</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {t('featVerifiedSub')}
                </p>
              </div>
            </div>

            {/* Card 2: Instant Booking */}
            <div className="saas-card rounded-3xl p-5 sm:p-6 transition-all duration-300 hover:-translate-y-1 group flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-950/60 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(245,158,11,0.2)] group-hover:scale-105 transition-transform">
                <Zap className="w-6 h-6 fill-amber-400" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">{t('featInstant')}</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {t('featInstantSub')}
                </p>
              </div>
            </div>

            {/* Card 3: Near Me Search */}
            <div className="saas-card rounded-3xl p-5 sm:p-6 transition-all duration-300 hover:-translate-y-1 group flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-950/60 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(16,185,129,0.2)] group-hover:scale-105 transition-transform">
                <MapPin className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">{t('featNearMe')}</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {t('featNearMeSub')}
                </p>
              </div>
            </div>

            {/* Card 4: 24/7 Support */}
            <div className="saas-card rounded-3xl p-5 sm:p-6 transition-all duration-300 hover:-translate-y-1 group flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-950/60 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(99,102,241,0.2)] group-hover:scale-105 transition-transform">
                <Headphones className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">{t('featSupport')}</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {t('featSupportSub')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= POPULAR SERVICE CATEGORIES ================= */}
      <section className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-5 h-4 flex flex-col justify-between">
                <span className="w-5 h-1 bg-purple-500 rounded-full" />
                <span className="w-3.5 h-1 bg-violet-400 rounded-full" />
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                {t('catHeader')}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">{t('catSubtitle')}</p>
          </div>

          <Link
            to="/customer/services"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-purple-500/25 bg-[#13121F] text-xs font-semibold text-slate-200 hover:text-white hover:border-purple-400 transition self-start sm:self-auto hover:bg-[#1A1829]"
          >
            <span>{t('catViewAll')}</span>
            <ArrowRight className="w-3.5 h-3.5 text-purple-400" />
          </Link>
        </div>

        {/* 6 Category Cards Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4">
          {sampleCategories.map((cat) => {
            const Icon = cat.icon;
            return (
              <div
                key={cat.id}
                onClick={() => handleChipClick(cat.query)}
                className="saas-card rounded-3xl p-4 sm:p-5 transition-all duration-300 hover:-translate-y-1 group flex flex-col justify-between min-h-[150px] cursor-pointer"
              >
                <div className="w-10 h-10 rounded-2xl flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${cat.iconBg}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-xs sm:text-sm text-white leading-tight">
                      {cat.name}
                    </h3>
                    <ChevronRight className="w-4 h-4 text-purple-400/60 group-hover:text-purple-300 group-hover:translate-x-0.5 transition" />
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1 line-clamp-1">
                    {cat.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ================= HOW SKILLCONNECT WORKS (SAAS STEP-BY-STEP) ================= */}
      <section className="py-14 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 border-t border-purple-500/15">
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-purple-500/30 bg-purple-950/40 text-purple-300 text-xs font-semibold mb-3">
            <Clock className="w-3.5 h-3.5 text-purple-400" />
            <span>Fast, Transparent, Verified</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            How SkillConnect Works
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-2">
            Get reliable trade specialists and freelancers dispatched with complete safety verification.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
          {howItWorksSteps.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="saas-card rounded-3xl p-6 sm:p-7 transition-all duration-300 hover:-translate-y-1 relative group"
              >
                <div className="flex items-center justify-between mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-purple-950/60 border border-purple-500/30 flex items-center justify-center text-purple-400 group-hover:scale-105 transition-transform shadow-[0_0_15px_rgba(147,51,234,0.25)]">
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-2xl font-black text-purple-500/40 tracking-tighter group-hover:text-purple-400/80 transition-colors">
                    {item.step}
                  </span>
                </div>

                <h3 className="text-base font-bold text-white mb-2">{item.title}</h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ================= DUAL PORTAL CTAS (CUSTOMERS & SERVICE PROVIDERS) ================= */}
      <section className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card A: For Homeowners & Clients */}
          <div className="relative rounded-3xl p-7 sm:p-8 border border-purple-500/25 bg-gradient-to-br from-[#12111D] via-[#151324] to-[#0E0D17] shadow-[0_10px_35px_rgba(0,0,0,0.6)] overflow-hidden group">
            <div className="absolute top-0 right-0 w-64 h-64 bg-purple-600/10 rounded-full blur-3xl pointer-events-none -z-10" />

            <div className="inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-950/60 text-purple-300 border border-purple-500/30 mb-3">
              For Customers
            </div>

            <h3 className="text-xl sm:text-2xl font-bold text-white mb-2">
              Looking for Trusted Help?
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 mb-6 leading-relaxed max-w-md">
              Connect with government ID verified plumbers, electricians, cleaners, and carpenters in your area with zero hidden service charges.
            </p>

            <ul className="space-y-2 mb-7 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
                <span>Strict background and skill verification</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
                <span>Private booking-based messaging protection</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
                <span>Arrival OTP and job completion codes</span>
              </li>
            </ul>

            <Link
              to="/customer/services"
              className="btn-purple-glow inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white active:scale-95 transition-all"
            >
              <span>Explore All Services</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Card B: For Service Providers & Freelancers */}
          <div className="relative rounded-3xl p-7 sm:p-8 border border-indigo-500/25 bg-gradient-to-br from-[#12111D] via-[#141226] to-[#0E0D17] shadow-[0_10px_35px_rgba(0,0,0,0.6)] overflow-hidden group">
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none -z-10" />

            <div className="inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-950/60 text-indigo-300 border border-indigo-500/30 mb-3">
              For Service Specialists
            </div>

            <h3 className="text-xl sm:text-2xl font-bold text-white mb-2">
              Grow Your Local Trade Business
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 mb-6 leading-relaxed max-w-md">
              Showcase your expertise, receive direct local customer bookings, build your verified reputation, and manage schedules with zero middlemen.
            </p>

            <ul className="space-y-2 mb-7 text-xs text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>Direct customer bookings with clear hourly rates</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>Official SkillConnect verification badge on your profile</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>Full earnings dashboard with zero platform commission</span>
              </li>
            </ul>

            <Link
              to="/register/provider"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 shadow-[0_0_20px_rgba(99,102,241,0.4)] active:scale-95 transition-all"
            >
              <span>Join as Verified Provider</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ================= GENUINE TRUST & SAFETY COMMITMENT ================= */}
      <section className="py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 border-t border-purple-500/15">
        <div className="saas-card rounded-3xl p-6 sm:p-10 border border-purple-500/20 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl text-center md:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/60 text-purple-300 border border-purple-500/30 text-xs font-semibold">
              <Lock className="w-3.5 h-3.5" />
              <span>Security Guarantee</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-white">
              Built on Trust, Identity Verification & Privacy
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Every professional must submit valid credentials reviewed by the administrative moderation team. Customer phone numbers and addresses are strictly protected until booking confirmation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/select-role"
              className="btn-purple-glow px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white active:scale-95 transition"
            >
              Get Started
            </Link>
            <Link
              to="/customer/services"
              className="px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-slate-300 hover:text-white border border-purple-500/25 bg-[#13121F] hover:bg-[#1A1829] transition"
            >
              Browse Services
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
