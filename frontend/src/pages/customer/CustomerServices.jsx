import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../../components/Sidebar';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import TrustBadges from '../../components/TrustBadges';
import SmartSearchBar from '../../components/SmartSearchBar';
import {
  Search,
  Filter,
  Star,
  MapPin,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Navigation,
  Compass,
  ArrowUpDown,
  SlidersHorizontal,
  ShieldCheck,
  Award,
  Layers,
  Briefcase,
  Phone,
  MessageSquare,
  Image as ImageIcon,
  Play,
  UploadCloud,
  X,
  ExternalLink,
  ChevronRight,
  Flame,
  UserCheck
} from 'lucide-react';

const CustomerServices = () => {
  const { token, user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const latestRequestId = useRef(0);

  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [selectedIndustry, setSelectedIndustry] = useState(searchParams.get('industryGroup') || searchParams.get('industry') || 'all');
  const [selectedEngagement, setSelectedEngagement] = useState('all');

  // Geospatial & India Location State - DEFAULT EXACT 5 KM RADIUS
  const initialLat = searchParams.get('latitude');
  const initialLng = searchParams.get('longitude');
  const [userCoords, setUserCoords] = useState(
    initialLat && initialLng && !isNaN(parseFloat(initialLat)) && !isNaN(parseFloat(initialLng))
      ? { lat: parseFloat(initialLat), lng: parseFloat(initialLng) }
      : null
  );
  const [geolocationActive, setGeolocationActive] = useState(Boolean(initialLat && initialLng));
  const [geoError, setGeoError] = useState('');
  const [selectedRadius, setSelectedRadius] = useState(5); // Default 5 KM as required
  const [sortBy, setSortBy] = useState('nearest');
  const [locationParam, setLocationParam] = useState(searchParams.get('location') || '');
  const [manualCity, setManualCity] = useState(searchParams.get('city') || '');
  const [manualDistrict, setManualDistrict] = useState(searchParams.get('district') || '');
  const [manualState, setManualState] = useState(searchParams.get('state') || 'all');
  const [availableLocations, setAvailableLocations] = useState([]);
  const [availableStates, setAvailableStates] = useState([]);

  // Enhanced Provider Profile Modal State
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [selectedProviderDetails, setSelectedProviderDetails] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');

  // Booking Modal State
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState(null);
  const [bookingDate, setBookingDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('10:00 AM');
  const [workRequirement, setWorkRequirement] = useState('');
  const [notes, setNotes] = useState('');
  const [referenceImages, setReferenceImages] = useState([]);
  const [refPreviews, setRefPreviews] = useState([]);
  const [bookingDistance, setBookingDistance] = useState(1);
  const [pickupAddress, setPickupAddress] = useState('');
  const [dropoffAddress, setDropoffAddress] = useState('');
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [bookingFeedback, setBookingFeedback] = useState({ error: '', success: '' });

  const radiusOptions = [
    { label: '5 km (Exact)', value: 5 },
    { label: '10 km', value: 10 },
    { label: '25 km', value: 25 },
    { label: '50 km', value: 50 },
    { label: '100 km', value: 100 },
    { label: 'All India', value: 5000 }
  ];

  const sortOptions = [
    { label: 'Nearest First', value: 'nearest' },
    { label: 'Highest Rated', value: 'rating' },
    { label: 'Most Experienced', value: 'experience' },
    { label: 'Price: Low to High', value: 'price_asc' },
    { label: 'Price: High to Low', value: 'price_desc' },
    { label: 'Newest', value: 'newest' }
  ];

  const fetchServices = () => {
    setLoading(true);
    const currentReqId = ++latestRequestId.current;

    let params = new URLSearchParams();
    if (search && search.trim()) params.append('search', search.trim());
    if (selectedCategory) params.append('category', selectedCategory);
    if (selectedIndustry !== 'all') params.append('industryGroup', selectedIndustry);
    if (selectedEngagement !== 'all') params.append('engagementType', selectedEngagement);
    if (sortBy) params.append('sortBy', sortBy);

    if (userCoords) {
      params.append('latitude', userCoords.lat);
      params.append('longitude', userCoords.lng);
      params.append('radius', selectedRadius);
    } else {
      if (locationParam && locationParam !== 'All Locations') {
        params.append('location', locationParam);
      }
      if (manualCity) params.append('city', manualCity);
      if (manualDistrict) params.append('district', manualDistrict);
      if (manualState && manualState !== 'all') params.append('state', manualState);
      params.append('radius', selectedRadius);
    }

    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    fetch(`/api/customer/services?${params.toString()}`, { headers })
      .then((res) => res.json())
      .then((data) => {
        if (currentReqId === latestRequestId.current) {
          if (data.success) {
            setServices(data.services || []);
          } else {
            setServices([]);
          }
        }
      })
      .catch((err) => {
        console.error('Fetch services error:', err);
        if (currentReqId === latestRequestId.current) setServices([]);
      })
      .finally(() => {
        if (currentReqId === latestRequestId.current) setLoading(false);
      });
  };

  // Browser Geolocation Trigger
  const handleNearMeClick = () => {
    setGeoError('');
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
        setGeolocationActive(true);
        setSortBy('nearest');
      },
      (err) => {
        setGeoError(
          'Location access was declined. You can select your registered location manually below.'
        );
        setUserCoords(null);
        setGeolocationActive(false);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  useEffect(() => {
    fetch('/api/categories')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setCategories(data.categories || []);
      });

    fetch('/api/customer/india-locations')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setAvailableLocations(data.locations || []);
          setAvailableStates(data.states || []);
        }
      })
      .catch((err) => console.error('Failed to load dynamic locations in services:', err));
  }, []);

  useEffect(() => {
    fetchServices();
  }, [selectedCategory, selectedIndustry, selectedEngagement, selectedRadius, sortBy, userCoords, manualCity, manualDistrict, manualState, locationParam]);

  // Open Full Enhanced Provider Profile
  const openProviderProfile = async (providerId) => {
    setLoadingProfile(true);
    setProfileError('');
    setIsProfileModalOpen(true);

    try {
      const latParam = userCoords?.lat ? `&latitude=${userCoords.lat}` : '';
      const lngParam = userCoords?.lng ? `&longitude=${userCoords.lng}` : '';
      const res = await fetch(`/api/customer/providers/${providerId}?${latParam}${lngParam}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to load service provider profile.');
      }

      setSelectedProviderDetails(data.provider);
    } catch (err) {
      setProfileError(err.message || 'Could not load provider profile.');
    } finally {
      setLoadingProfile(false);
    }
  };

  const openBookModal = (svc) => {
    setSelectedService(svc);
    setBookingFeedback({ error: '', success: '' });
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    setBookingDate(tomorrow);
    setBookingDistance(1);
    setPickupAddress('');
    setDropoffAddress('');
    setWorkRequirement('');
    setNotes('');
    setReferenceImages([]);
    setRefPreviews([]);
    setIsBookModalOpen(true);
  };

  const handleRefImageChange = (e) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      setReferenceImages(files);
      const previews = files.map((f) => URL.createObjectURL(f));
      setRefPreviews(previews);
    }
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    setBookingFeedback({ error: '', success: '' });
    setSubmittingBooking(true);

    try {
      const pId =
        selectedService?.provider?._id ||
        selectedService?.provider?.id ||
        selectedService?.providerId ||
        (typeof selectedService?.provider === 'string' ? selectedService.provider : null) ||
        selectedProviderDetails?.userId ||
        selectedProviderDetails?.id;

      if (!pId) {
        throw new Error('Could not resolve provider ID. Please refresh and select the service provider again.');
      }
      if (!bookingDate) {
        throw new Error('Please select an appointment date.');
      }

      const isTransport = /transport|driver|taxi|cab|logistics|chauffeur/i.test(
        selectedService?.title || selectedService?.category?.name || ''
      );

      // Distance-based calculation for transportation: ₹30 (1st KM) + ₹15/additional KM
      let serviceAmount = Number(selectedService?.price) || 500;
      if (isTransport) {
        const dist = Math.max(1, Number(bookingDistance) || 1);
        serviceAmount = 30 + Math.max(0, dist - 1) * 15;
      }

      const catId = selectedService?.category?._id || (typeof selectedService?.category === 'string' ? selectedService.category : '') || selectedProviderDetails?.category?._id || selectedProviderDetails?.category;
      const catName = selectedService?.category?.name || selectedProviderDetails?.serviceCategoryName || selectedService?.title;

      const formData = new FormData();
      formData.append('providerId', pId);
      formData.append('provider', pId);
      if (selectedService?._id) formData.append('serviceId', selectedService._id);
      if (selectedService?.title) formData.append('serviceTitle', selectedService.title);
      if (catId) formData.append('categoryId', catId);
      if (catName) formData.append('categoryName', catName);
      formData.append('bookingDate', bookingDate);
      formData.append('date', bookingDate);
      formData.append('timeSlot', timeSlot || '10:00 AM');
      formData.append('workRequirement', workRequirement || notes || '');
      formData.append('notes', notes || '');
      formData.append('totalAmount', serviceAmount);
      formData.append('distanceKm', bookingDistance || 1);
      formData.append('pickupAddress', pickupAddress || '');
      formData.append('dropoffAddress', dropoffAddress || '');

      referenceImages.forEach((img) => {
        formData.append('referenceImages', img);
      });

      const res = await fetch('/api/customer/bookings', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to place booking request');
      }

      setBookingFeedback({
        success: 'Your booking has been requested! The provider has been notified.',
        error: ''
      });
      setTimeout(() => {
        setIsBookModalOpen(false);
        navigate('/customer/bookings');
      }, 1800);
    } catch (err) {
      setBookingFeedback({ error: err.message, success: '' });
    } finally {
      setSubmittingBooking(false);
    }
  };

  // Start Direct Message Conversation with Provider
  const handleStartMessage = (providerUserId) => {
    setIsProfileModalOpen(false);
    navigate(`/customer/messages?partner=${providerUserId}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F19] flex transition-colors duration-200">
      <Sidebar role="customer" />

      <main className="flex-1 lg:pl-64 min-w-0 pb-16">
        {/* Top Header */}
        <div className="bg-white dark:bg-[#111827] border-b border-slate-200/80 dark:border-[#1F2E45] px-6 py-6 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Local Service Marketplace
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-950 text-[#0071E3] dark:text-[#2997FF] border border-blue-200 dark:border-blue-800">
                  Real Providers Only
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Discover genuine, verified tradespeople & professionals within your exact community
              </p>
            </div>

            {/* GPS Geolocation Button */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleNearMeClick}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition shadow-apple-sm ${geolocationActive
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white dark:bg-[#151F32] border border-slate-200 dark:border-[#1F2E45] text-slate-700 dark:text-slate-200 hover:bg-slate-50'
                  }`}
              >
                <Navigation className={`w-3.5 h-3.5 ${geolocationActive ? 'animate-pulse text-white' : 'text-[#0071E3]'}`} />
                {geolocationActive ? 'GPS Active (Ulikkal/Kannur)' : 'Find Near Me (GPS)'}
              </button>
            </div>
          </div>

          {/* Smart Search, Category, and Sorting Filters */}
          <div className="mt-6 flex flex-col md:flex-row gap-3">
            <div className="flex-1">
              <SmartSearchBar
                initialValue={search}
                placeholder="Search services or professions (e.g. Electrician, Driver, Plumber, Video Editor, Oil Rig Engineer)..."
                onSelectSuggestion={(item) => {
                  if (item.categoryId) {
                    setSelectedCategory(item.categoryId);
                    setSearch('');
                  } else if (item.label) {
                    setSearch(item.label);
                  }
                }}
                onSubmitSearch={(val) => {
                  setSearch(val || '');
                }}
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setSearch('');
              }}
              className="px-4 py-3 rounded-full border border-slate-200/90 dark:border-[#1F2E45] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0071E3] bg-white dark:bg-[#151F32] text-slate-800 dark:text-slate-200 shadow-apple-sm font-medium"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-3 rounded-full border border-slate-200/90 dark:border-[#1F2E45] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0071E3] bg-white dark:bg-[#151F32] text-slate-800 dark:text-slate-200 shadow-apple-sm font-medium"
            >
              {sortOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* EXACT INDUSTRY GROUP TABS (Ordered according to user requirement) */}
          <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {[
              { id: 'all', label: 'All Industries' },
              { id: 'transportation', label: '🚗 Transport & Drivers' },
              { id: 'home_repairs', label: '🛠️ Home & Repairs' },
              { id: 'it_tech', label: '💻 IT & Tech' },
              { id: 'design_media', label: '🎨 Design & Media' },
              { id: 'oil_industry', label: '🛢️ Oil Industry' },
              { id: 'education', label: '📚 Education & Tutors' },
              { id: 'healthcare', label: '🩺 Healthcare & Nursing' },
              { id: 'business_finance', label: '💼 Business & Finance' },
              { id: 'other_services', label: '✨ Other Services' }
            ].map((ind) => (
              <button
                key={ind.id}
                type="button"
                onClick={() => setSelectedIndustry(ind.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${selectedIndustry === ind.id
                    ? 'bg-[#0071E3] text-white shadow-apple-sm'
                    : 'bg-slate-100 dark:bg-[#151F32] text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                  }`}
              >
                {ind.label}
              </button>
            ))}
          </div>

          {/* Engagement Type Filter Pills */}
          <div className="mt-2.5 flex items-center gap-2 overflow-x-auto pb-1">
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Engagement:
            </span>
            {[
              { id: 'all', label: 'Any' },
              { id: 'one_time', label: 'One-Time' },
              { id: 'hourly', label: 'Hourly' },
              { id: 'contract', label: 'Contract' },
              { id: 'freelance', label: 'Freelance' }
            ].map((eng) => (
              <button
                key={eng.id}
                type="button"
                onClick={() => setSelectedEngagement(eng.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${selectedEngagement === eng.id
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-apple-sm'
                    : 'bg-slate-50 dark:bg-[#111827] text-slate-600 dark:text-slate-400 hover:bg-slate-100 border border-slate-200/80 dark:border-[#1F2E45]'
                  }`}
              >
                {eng.label}
              </button>
            ))}
          </div>

          {/* Radius Selector (Default 5 KM Highlighted) & Manual Location */}
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#1F2E45] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-slate-400 font-semibold flex items-center gap-1">
                <Navigation className="w-3.5 h-3.5 text-[#0071E3]" /> Radius:
              </span>
              {radiusOptions.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setSelectedRadius(r.value)}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition ${selectedRadius === r.value
                      ? 'bg-[#0071E3] text-white shadow-apple-sm'
                      : 'bg-slate-100 dark:bg-[#151F32] text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                    }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            {/* Dynamic Registered India Location Inputs */}
            <div className="flex items-center gap-2 flex-wrap">
              {locationParam && (
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-purple-950/40 text-purple-300 border border-purple-500/30 text-xs">
                  <MapPin className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span>Area: {locationParam}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setLocationParam('');
                      setManualCity('');
                      setManualDistrict('');
                      setManualState('all');
                    }}
                    className="ml-1 text-slate-400 hover:text-white font-bold cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              )}
              <input
                type="text"
                placeholder="City/Town (e.g. Ulikkal)"
                value={manualCity}
                onChange={(e) => {
                  setManualCity(e.target.value);
                  setUserCoords(null);
                  setGeolocationActive(false);
                }}
                className="w-32 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
              />
              <input
                type="text"
                placeholder="District (e.g. Kannur)"
                value={manualDistrict}
                onChange={(e) => {
                  setManualDistrict(e.target.value);
                  setUserCoords(null);
                  setGeolocationActive(false);
                }}
                className="w-32 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
              />
              <select
                value={manualState}
                onChange={(e) => {
                  setManualState(e.target.value);
                  setUserCoords(null);
                  setGeolocationActive(false);
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
              >
                <option value="all">All States</option>
                {availableStates.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Services Grid */}
        <div className="px-6 sm:px-8 pt-8">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <Loader2 className="w-8 h-8 text-[#0071E3] animate-spin" />
              <p className="text-xs text-slate-400">Scanning verified providers in your {selectedRadius} km locality...</p>
            </div>
          ) : services.length === 0 ? (
            <div className="text-center py-16 bg-white dark:bg-[#111827] rounded-3xl border border-slate-200/80 dark:border-[#1F2E45] p-8 shadow-apple-sm max-w-xl mx-auto">
              <Compass className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                No verified service providers found in this category and location.
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 max-w-md mx-auto leading-relaxed">
                {search
                  ? `No verified professionals registered under "${search}". Try expanding your radius or searching another skill.`
                  : selectedCategory
                    ? 'No approved service providers registered in this category within this radius. As local providers register and get approved, they will appear here.'
                    : `No verified professionals found within ${selectedRadius} km. Try selecting 10 km, 25 km, or 50 km.`}
              </p>
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setSelectedCategory('');
                    setSelectedIndustry('all');
                    setSelectedRadius(25);
                  }}
                  className="px-5 py-2 rounded-full text-xs font-bold bg-[#0071E3] text-white hover:bg-[#0077ED] shadow-apple-sm transition"
                >
                  Expand Search Radius
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {services.map((svc) => {
                const providerObj = svc.provider || {};
                const providerUserId = providerObj._id || providerObj.id;

                return (
                  <div
                    key={svc._id}
                    className="hover-lift bg-white dark:bg-[#111827] rounded-3xl p-6 border border-slate-200/80 dark:border-[#1F2E45] shadow-apple-sm transition-all flex flex-col justify-between group"
                  >
                    <div>
                      {/* Category & Price Header */}
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/70 text-[#0071E3] dark:text-[#2997FF] border border-blue-200/60 dark:border-blue-900/40">
                          {svc.category?.name || 'General Service'}
                        </span>
                        <div className="text-right">
                          <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                            ₹{svc.price}
                          </span>
                          <span className="text-xs text-slate-400">/{svc.priceUnit}</span>
                        </div>
                      </div>

                      <h3
                        onClick={() => openProviderProfile(providerUserId)}
                        className="font-bold text-slate-900 dark:text-white text-base mb-1.5 group-hover:text-[#0071E3] dark:group-hover:text-[#2997FF] transition cursor-pointer"
                      >
                        {svc.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed mb-3">
                        {svc.description || 'Experienced trade professional offering guaranteed service.'}
                      </p>

                      {/* Skill Tags */}
                      {Array.isArray(providerObj.skills) && providerObj.skills.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-3">
                          {providerObj.skills.slice(0, 3).map((skill, i) => (
                            <span
                              key={i}
                              className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#151F32] text-slate-600 dark:text-slate-300"
                            >
                              {skill}
                            </span>
                          ))}
                          {providerObj.skills.length > 3 && (
                            <span className="text-[10px] font-semibold text-slate-400 self-center">
                              +{providerObj.skills.length - 3} more
                            </span>
                          )}
                        </div>
                      )}

                      {/* Exact Distance Badge & Location */}
                      <div className="flex items-center gap-2 mb-4 flex-wrap">
                        {svc.distanceFormatted && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold border border-emerald-200 dark:border-emerald-800/40">
                            <Navigation className="w-3 h-3" />
                            {svc.distanceFormatted}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                          <MapPin className="w-3 h-3 text-[#0071E3] dark:text-[#2997FF]" />
                          {svc.serviceArea || providerObj.approximateLocation || 'Kerala, India'}
                        </span>
                      </div>

                      {/* Provider Info with Privacy & Verification Badges */}
                      <div
                        onClick={() => openProviderProfile(providerUserId)}
                        className="flex items-center gap-3 py-3 border-t border-slate-100 dark:border-[#1F2E45] cursor-pointer hover:bg-slate-50/50 dark:hover:bg-[#151F32]/50 p-2 rounded-2xl transition"
                      >
                        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#0071E3] to-[#2997FF] text-white font-bold flex items-center justify-center text-xs flex-shrink-0 shadow-apple-sm overflow-hidden">
                          {providerObj.avatar ? (
                            <img src={providerObj.avatar} alt={providerObj.name} className="w-full h-full object-cover" />
                          ) : (
                            providerObj.name?.charAt(0) || 'P'
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {providerObj.name}
                            </p>
                            {providerObj.isVerified && (
                              <ShieldCheck
                                className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 flex-shrink-0"
                                title="Admin Verified Provider"
                              />
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            {providerObj.rating ? (
                              <span className="text-[11px] font-semibold text-amber-500 flex items-center gap-0.5">
                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                {providerObj.rating} ({providerObj.reviewsCount})
                              </span>
                            ) : (
                              <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500">
                                New • No reviews yet
                              </span>
                            )}
                            <span className="text-[11px] text-slate-400">
                              • {providerObj.experienceYears > 0 ? `${providerObj.experienceYears} yrs exp` : 'Entry level'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Dual Action Buttons: View Profile & Book Appointment */}
                    <div className="pt-4 border-t border-slate-100 dark:border-[#1F2E45] grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => openProviderProfile(providerUserId)}
                        className="py-2.5 px-3 rounded-full text-xs font-bold bg-slate-100 dark:bg-[#151F32] hover:bg-slate-200 dark:hover:bg-[#1F2E45] text-slate-800 dark:text-slate-200 transition flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5 text-[#0071E3]" />
                        View Profile
                      </button>

                      <button
                        type="button"
                        onClick={() => openBookModal(svc)}
                        className="py-2.5 px-3 bg-[#0071E3] hover:bg-[#0077ED] text-white rounded-full text-xs font-bold shadow-apple-sm active:scale-95 transition-all flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        Book Now
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* ENHANCED SERVICE PROVIDER PROFILE MODAL */}
      <Modal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        title="Verified Service Provider Profile"
        maxWidth="max-w-3xl lg:max-w-4xl"
      >
        {loadingProfile ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <Loader2 className="w-8 h-8 text-[#0071E3] animate-spin" />
            <p className="text-xs text-slate-400">Loading complete verified provider profile...</p>
          </div>
        ) : profileError ? (
          <div className="p-4 bg-rose-50 text-rose-700 rounded-2xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{profileError}</span>
          </div>
        ) : selectedProviderDetails ? (
          <div className="space-y-6">
            {/* Header / Identity Banner */}
            <div className="flex items-start gap-4 p-4 bg-slate-50 dark:bg-[#151F32] rounded-3xl border border-slate-200/80 dark:border-[#1F2E45]">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-[#0071E3] to-[#2997FF] text-white font-extrabold text-xl flex items-center justify-center flex-shrink-0 shadow-apple-md overflow-hidden">
                {selectedProviderDetails.avatar ? (
                  <img src={selectedProviderDetails.avatar} alt={selectedProviderDetails.name} className="w-full h-full object-cover" />
                ) : (
                  selectedProviderDetails.name?.charAt(0) || 'P'
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {selectedProviderDetails.name}
                  </h3>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" /> Verified Trade Specialist
                  </span>
                </div>

                <p className="text-xs text-[#0071E3] dark:text-[#2997FF] font-semibold mt-0.5">
                  {selectedProviderDetails.serviceCategoryName}
                </p>

                <div className="flex items-center gap-3 mt-2 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                  <span className="flex items-center gap-1 font-semibold text-amber-500">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {selectedProviderDetails.rating || 'New'} ({selectedProviderDetails.reviewsCount || 0} reviews)
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-500" />
                    {selectedProviderDetails.completedJobs || 0} Jobs Completed
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-rose-500" />
                    {selectedProviderDetails.location}
                  </span>
                  {selectedProviderDetails.distanceFormatted && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 text-[10px] font-bold">
                      {selectedProviderDetails.distanceFormatted}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Direct Contact Actions: Call & Message */}
            <div className="grid grid-cols-2 gap-3">
              {selectedProviderDetails.canCall && selectedProviderDetails.phone ? (
                <a
                  href={`tel:${selectedProviderDetails.phone}`}
                  className="py-2.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center justify-center gap-2 shadow-apple-sm"
                >
                  <Phone className="w-4 h-4" />
                  Call: {selectedProviderDetails.phone}
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => handleStartMessage(selectedProviderDetails.userId)}
                  title="Phone sharing protected by provider. Contact directly via message."
                  className="py-2.5 px-4 rounded-2xl bg-slate-100 dark:bg-[#151F32] text-slate-700 dark:text-slate-300 text-xs font-bold transition flex items-center justify-center gap-2 border border-slate-200 dark:border-[#1F2E45]"
                >
                  <Phone className="w-4 h-4 text-slate-400" />
                  In-App Calling / Message
                </button>
              )}

              <button
                type="button"
                onClick={() => handleStartMessage(selectedProviderDetails.userId)}
                className="py-2.5 px-4 rounded-2xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-bold transition flex items-center justify-center gap-2 shadow-apple-sm cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                Message Provider
              </button>
            </div>

            {/* Professional About & Experience */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Professional Overview & Background
              </h4>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-white dark:bg-[#151F32] p-4 rounded-2xl border border-slate-200/80 dark:border-[#1F2E45]">
                {selectedProviderDetails.bio}
              </p>
              {selectedProviderDetails.experienceDescription && (
                <p className="text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-[#111827] p-3 rounded-xl border border-slate-200/60 dark:border-[#1F2E45]/60">
                  <span className="font-bold text-slate-900 dark:text-white">Experience: </span>
                  {selectedProviderDetails.experienceDescription} ({selectedProviderDetails.experienceYears} Years in Service)
                </p>
              )}
            </div>

            {/* Skills Tags */}
            {Array.isArray(selectedProviderDetails.skills) && selectedProviderDetails.skills.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Verified Skills & Capabilities
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedProviderDetails.skills.map((sk, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 text-[#0071E3] dark:text-[#2997FF] border border-blue-200/60 dark:border-blue-900/40"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Portfolio Showcase Gallery (Photos and Videos) */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#0071E3]" />
                  Actual Work Portfolio ({selectedProviderDetails.portfolio?.length || 0})
                </h4>
              </div>

              {!selectedProviderDetails.portfolio || selectedProviderDetails.portfolio.length === 0 ? (
                <p className="text-xs text-slate-400 italic bg-slate-50 dark:bg-[#151F32] p-4 rounded-2xl text-center">
                  Provider has not published project gallery items yet.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {selectedProviderDetails.portfolio.map((item, idx) => {
                    const isVideo = item.mediaType === 'video' || (item.imageUrl && item.imageUrl.match(/\.(mp4|webm|mov)$/i));
                    const mediaSrc = item.imageUrl || item.url;

                    return (
                      <div
                        key={idx}
                        className="rounded-2xl border border-slate-200/80 dark:border-[#1F2E45] overflow-hidden bg-slate-50 dark:bg-[#151F32] group"
                      >
                        <div className="aspect-video w-full bg-slate-900 relative flex items-center justify-center overflow-hidden">
                          {isVideo ? (
                            <video src={mediaSrc} controls className="w-full h-full object-cover" />
                          ) : (
                            <img src={mediaSrc} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                          )}
                        </div>
                        <div className="p-2.5">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {item.title || 'Completed Project'}
                          </p>
                          {item.description && (
                            <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                              {item.description}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Customer Reviews & 5-Star Ratings */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 text-amber-500" />
                Verified Customer Reviews & Feedback
              </h4>

              {!selectedProviderDetails.reviews || selectedProviderDetails.reviews.length === 0 ? (
                <p className="text-xs text-slate-400 italic bg-slate-50 dark:bg-[#151F32] p-4 rounded-2xl text-center">
                  No verified customer reviews yet. Be the first to book and review!
                </p>
              ) : (
                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {selectedProviderDetails.reviews.map((rev) => (
                    <div
                      key={rev._id}
                      className="p-3 bg-white dark:bg-[#151F32] rounded-2xl border border-slate-200/80 dark:border-[#1F2E45]"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 text-[10px] font-bold flex items-center justify-center text-slate-800 dark:text-slate-200">
                            {rev.customer?.name?.charAt(0) || 'C'}
                          </div>
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {rev.customer?.name || 'Verified Customer'}
                          </span>
                        </div>
                        <div className="flex items-center text-amber-500 text-xs font-bold gap-0.5">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3 h-3 ${i < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        "{rev.comment}"
                      </p>
                      <p className="text-[10px] text-slate-400 mt-1">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Bottom Booking CTA */}
            <div className="pt-4 border-t border-slate-200/80 dark:border-[#1F2E45] flex items-center justify-between">
              <div>
                <p className="text-[11px] text-slate-400 font-medium">Standard Service Rate</p>
                <p className="text-base font-extrabold text-slate-900 dark:text-white">
                  {selectedProviderDetails.serviceCharges}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsProfileModalOpen(false);
                  openBookModal({
                    _id: selectedProviderDetails.services?.[0]?._id,
                    title: selectedProviderDetails.services?.[0]?.title || selectedProviderDetails.serviceCategoryName,
                    price: selectedProviderDetails.startingPrice || 500,
                    priceUnit: 'service',
                    category: selectedProviderDetails.category,
                    provider: {
                      _id: selectedProviderDetails.userId,
                      name: selectedProviderDetails.name
                    }
                  });
                }}
                className="py-3 px-6 rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-bold shadow-apple-sm transition flex items-center gap-2 cursor-pointer"
              >
                <Calendar className="w-4 h-4" />
                Schedule Appointment
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* ENHANCED BOOKING MODAL WITH BREAKDOWN & REFERENCE UPLOADS */}
      <Modal
        isOpen={isBookModalOpen}
        onClose={() => setIsBookModalOpen(false)}
        title="Schedule Service Appointment"
        maxWidth="max-w-xl"
      >
        {selectedService && (
          <form onSubmit={handleBookingSubmit} className="space-y-4">
            {(() => {
              const isTransport = /transport|driver|taxi|cab|logistics|chauffeur/i.test(
                selectedService.title || selectedService.category?.name || ''
              );
              const dist = Math.max(1, Number(bookingDistance) || 1);
              const transportFare = 30 + Math.max(0, dist - 1) * 15;
              const providerFare = isTransport ? transportFare : (Number(selectedService.price) || 500);
              const platformFee = 30;
              const totalDue = providerFare + platformFee;

              return (
                <div className="p-3.5 bg-slate-50 dark:bg-[#151F32] rounded-2xl border border-slate-200 dark:border-[#1F2E45]">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    {selectedService.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Provider: <span className="font-semibold text-slate-700 dark:text-slate-200">{selectedService.provider?.name}</span>
                  </p>

                  {isTransport && (
                    <div className="mt-3 p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200/80 dark:border-purple-800/40">
                      <div className="flex items-center justify-between text-xs font-bold text-purple-900 dark:text-purple-200 mb-1.5">
                        <span>Route Distance (KM)</span>
                        <span className="text-purple-600 dark:text-purple-400 font-extrabold">{dist} KM</span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {[1, 2, 3, 4, 5, 10].map((k) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setBookingDistance(k)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${dist === k
                                ? 'bg-purple-600 text-white shadow-sm'
                                : 'bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
                              }`}
                          >
                            {k} KM {k === 1 ? '(₹30)' : k === 2 ? '(₹45)' : k === 5 ? '(₹90)' : k === 10 ? '(₹165)' : ''}
                          </button>
                        ))}
                      </div>
                      <p className="text-[10px] text-purple-700 dark:text-purple-300 mt-2 font-medium">
                        Standard Formula: ₹30 (1st KM) + ₹15/additional KM. Total provider fare: ₹{transportFare}
                      </p>
                    </div>
                  )}

                  <div className="mt-2 pt-2 border-t border-slate-200/60 dark:border-slate-800 text-xs space-y-1">
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>Provider Service Charge:</span>
                      <span className="font-semibold text-slate-900 dark:text-white">₹{providerFare}</span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-400">
                      <span>SkillConnect Platform Fee:</span>
                      <span className="font-semibold text-blue-600 dark:text-blue-400">₹{platformFee}</span>
                    </div>
                    <div className="flex justify-between text-slate-900 dark:text-white font-bold pt-1 border-t border-slate-200/60 dark:border-slate-800">
                      <span>Customer Total Payment:</span>
                      <span className="text-[#0071E3] dark:text-[#2997FF] font-extrabold">₹{totalDue}</span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {bookingFeedback.error && (
              <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{bookingFeedback.error}</span>
              </div>
            )}

            {bookingFeedback.success && (
              <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>{bookingFeedback.success}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Appointment Date *</label>
                <input
                  type="date"
                  required
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F2E45] text-xs focus:outline-none focus:ring-2 focus:ring-[#0071E3] bg-white dark:bg-[#151F32] text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Time Slot *</label>
                <select
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F2E45] text-xs focus:outline-none focus:ring-2 focus:ring-[#0071E3] bg-white dark:bg-[#151F32] text-slate-900 dark:text-white"
                >
                  <option value="09:00 AM">09:00 AM - 11:00 AM</option>
                  <option value="11:00 AM">11:00 AM - 01:00 PM</option>
                  <option value="02:00 PM">02:00 PM - 04:00 PM</option>
                  <option value="04:00 PM">04:00 PM - 06:00 PM</option>
                </select>
              </div>
            </div>

            {/transport|driver|taxi|cab|logistics|chauffeur/i.test(selectedService.title || selectedService.category?.name || '') && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Pickup Location *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ulikkal Town, Kannur"
                    value={pickupAddress}
                    onChange={(e) => setPickupAddress(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F2E45] text-xs focus:outline-none focus:ring-2 focus:ring-[#0071E3] bg-white dark:bg-[#151F32] text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Drop-off Destination *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Iritty Bus Stand"
                    value={dropoffAddress}
                    onChange={(e) => setDropoffAddress(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F2E45] text-xs focus:outline-none focus:ring-2 focus:ring-[#0071E3] bg-white dark:bg-[#151F32] text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Work Requirement Description *</label>
              <textarea
                rows="3"
                required
                value={workRequirement}
                onChange={(e) => setWorkRequirement(e.target.value)}
                placeholder="Describe specific work instructions, repair problem, equipment model, or access directions..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-[#1F2E45] text-xs focus:outline-none focus:ring-2 focus:ring-[#0071E3] bg-white dark:bg-[#151F32] text-slate-900 dark:text-white"
              ></textarea>
            </div>

            {/* Reference Images Upload */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center justify-between">
                <span>Upload Reference Photos (Optional)</span>
                <span className="text-[10px] text-slate-400">Damaged pipes, circuits, blueprints</span>
              </label>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleRefImageChange}
                className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-[#0071E3] hover:file:bg-blue-100 dark:file:bg-blue-950/70 dark:file:text-blue-300"
              />

              {refPreviews.length > 0 && (
                <div className="flex gap-2 mt-2 overflow-x-auto">
                  {refPreviews.map((p, i) => (
                    <img key={i} src={p} alt="preview" className="w-12 h-12 object-cover rounded-xl border border-slate-200" />
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsBookModalOpen(false)}
                className="px-4 py-2 rounded-full border border-slate-200 dark:border-[#1F2E45] text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-[#151F32]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingBooking}
                className="px-6 py-2.5 rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-bold shadow-apple-sm transition flex items-center gap-1.5 cursor-pointer"
              >
                {submittingBooking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Confirm Booking Request'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default CustomerServices;
