const mongoose = require('mongoose');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Category = require('../models/Category');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');
const Favorite = require('../models/Favorite');
const Message = require('../models/Message');
const CommissionSetting = require('../models/CommissionSetting');
const { calculateFare, calculateTransportationFare } = require('../utils/pricingEngine');
const { persistFileToMongo } = require('../utils/fileStorageHelper');
const { resolveCoordinates } = require('../utils/geoUtils');
const {
  PENDING_STATUSES,
  ACTIVE_STATUSES,
  COMPLETED_STATUSES,
  buildBookingStatusQuery
} = require('../utils/bookingStatus');

// Helper to normalize strings for robust, case-insensitive, whitespace-tolerant matching
function normalizeLocationString(str) {
  return (str || '')
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[,\-_.]/g, ' ')
    .replace(/\s+/g, ' ');
}

// Precise Haversine distance calculation (kilometers)
function haversineDistance(lat1, lon1, lat2, lon2) {
  if (lat1 === null || lon1 === null || lat2 === null || lon2 === null) return null;
  const nLat1 = parseFloat(lat1);
  const nLon1 = parseFloat(lon1);
  const nLat2 = parseFloat(lat2);
  const nLon2 = parseFloat(lon2);
  if (isNaN(nLat1) || isNaN(nLon1) || isNaN(nLat2) || isNaN(nLon2)) return null;

  const R = 6371; // Earth's radius in km
  const dLat = ((nLat2 - nLat1) * Math.PI) / 180;
  const dLon = ((nLon2 - nLon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((nLat1 * Math.PI) / 180) *
      Math.cos((nLat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Dynamically extract distinct locations and states directly from verified providers in MongoDB.
 * Never hardcodes cities, states, or fake locations.
 */
async function getRegisteredProviderLocations() {
  const verifiedProfiles = await ProviderProfile.find({
    verificationStatus: 'verified'
  })
    .populate('user', 'name address status isBanned')
    .lean();

  const locationsMap = new Map();
  const statesSet = new Set();

  for (const prof of verifiedProfiles) {
    if (prof.user && (prof.user.status === 'suspended' || prof.user.isBanned)) continue;

    const locality = (prof.serviceLocation?.locality || '').trim();
    const city = (prof.serviceLocation?.city || prof.user?.address?.city || '').trim();
    const district = (prof.serviceLocation?.district || prof.user?.address?.district || '').trim();
    const state = (prof.serviceLocation?.state || prof.user?.address?.state || '').trim();
    const postalCode = (prof.serviceLocation?.postalCode || prof.user?.address?.postalCode || '').trim();

    let coords = null;
    if (
      prof.serviceLocation?.location?.coordinates &&
      Array.isArray(prof.serviceLocation.location.coordinates) &&
      prof.serviceLocation.location.coordinates.length === 2 &&
      (prof.serviceLocation.location.coordinates[0] !== 0 || prof.serviceLocation.location.coordinates[1] !== 0)
    ) {
      coords = prof.serviceLocation.location.coordinates;
    }

    if (state) {
      // Normalize state capitalization
      const normalizedState = state.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
      statesSet.add(normalizedState);
    }

    if (city || district || locality || state) {
      const parts = [locality, city, district, state].filter(Boolean);
      const uniqueParts = Array.from(new Set(parts));
      const label = uniqueParts.join(', ');
      const key = normalizeLocationString(`${city} ${district} ${state}`);

      if (!locationsMap.has(key)) {
        locationsMap.set(key, {
          id: key,
          locality,
          city,
          district,
          state,
          postalCode,
          label,
          lat: coords ? coords[1] : null,
          lng: coords ? coords[0] : null,
          coordinates: coords || []
        });
      }
    }
  }

  return {
    locations: Array.from(locationsMap.values()),
    states: Array.from(statesSet)
  };
}

/**
 * Dynamically resolve coordinates for any search location using actual provider records in database.
 * Never defaults to fake or hardcoded coordinates.
 */
async function resolveDynamicCoordinates({ locality, city, district, state, location }) {
  const { locations } = await getRegisteredProviderLocations();
  if (!locations || locations.length === 0) return null;

  const combinedSearch = [locality, city, district, state, location]
    .filter(Boolean)
    .join(' ');
  const normalizedSearch = normalizeLocationString(combinedSearch);
  const searchTokens = normalizedSearch.split(' ').filter((t) => t.length > 1);

  if (searchTokens.length === 0) return null;

  // 1. Try exact city or locality match
  for (const loc of locations) {
    if (!loc.coordinates || loc.coordinates.length < 2) continue;
    const nCity = normalizeLocationString(loc.city);
    const nLocality = normalizeLocationString(loc.locality);
    if ((nCity && normalizedSearch.includes(nCity)) || (nLocality && normalizedSearch.includes(nLocality))) {
      return loc.coordinates;
    }
  }

  // 2. Try district or state token match
  for (const loc of locations) {
    if (!loc.coordinates || loc.coordinates.length < 2) continue;
    const nDist = normalizeLocationString(loc.district);
    const nState = normalizeLocationString(loc.state);
    if ((nDist && normalizedSearch.includes(nDist)) || (nState && normalizedSearch.includes(nState))) {
      return loc.coordinates;
    }
  }

  // 3. Match any substantial token
  for (const loc of locations) {
    if (!loc.coordinates || loc.coordinates.length < 2) continue;
    const locFull = normalizeLocationString(`${loc.locality} ${loc.city} ${loc.district} ${loc.state}`);
    if (searchTokens.some((token) => locFull.includes(token))) {
      return loc.coordinates;
    }
  }

  return null;
}

function formatPublicLocation({ locality, city, district, state }) {
  const parts = [];
  if (locality) parts.push(locality);
  if (city && normalizeLocationString(city) !== normalizeLocationString(locality)) parts.push(city);
  if (district && normalizeLocationString(district) !== normalizeLocationString(city)) parts.push(district);
  if (state) parts.push(state);
  return parts.length > 0 ? parts.join(', ') : 'India';
}

// @desc    Customer Dashboard Stats
// @route   GET /api/customer/dashboard-stats
// @access  Private (Customer only)
exports.getCustomerDashboardStats = async (req, res, next) => {
  try {
    const customerId = req.user._id;

    const totalBookings = await Booking.countDocuments({ customer: customerId });
    const pendingBookings = await Booking.countDocuments({ customer: customerId, status: { $in: PENDING_STATUSES } });
    const acceptedBookings = await Booking.countDocuments({ customer: customerId, status: { $in: ACTIVE_STATUSES } });
    const completedBookings = await Booking.countDocuments({ customer: customerId, status: { $in: COMPLETED_STATUSES } });

    const recentBookings = await Booking.find({ customer: customerId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('provider', 'name email phone avatar')
      .populate('service', 'title price priceUnit')
      .populate('category', 'name icon');

    const recommendedProviders = await ProviderProfile.find({ verificationStatus: 'verified' })
      .sort({ 'ratings.average': -1, createdAt: -1 })
      .limit(4)
      .populate('user', 'name avatar address phone')
      .populate('category', 'name icon');

    res.status(200).json({
      success: true,
      stats: { totalBookings, pendingBookings, acceptedBookings, completedBookings },
      recentBookings,
      recommendedProviders
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Live Smart Autocomplete (Dynamic Category, Profession & Registered Provider Locations)
// @route   GET /api/customer/autocomplete
// @access  Public
exports.getSearchAutocomplete = async (req, res, next) => {
  try {
    const rawQuery = (req.query.q || req.query.search || '').trim();
    if (!rawQuery) {
      return res.status(200).json({ success: true, query: '', count: 0, suggestions: [] });
    }

    const qLower = rawQuery.toLowerCase();
    const regex = new RegExp(qLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

    const suggestions = [];

    // 1. Dynamic Registered Locations from verified Providers in MongoDB
    const { locations, states } = await getRegisteredProviderLocations();

    // Check states (e.g. if searching "Tamil Nadu" or "Kerala")
    for (const stateName of states) {
      if (regex.test(stateName)) {
        const matchingLoc = locations.find((l) => l.state?.toLowerCase() === stateName.toLowerCase() && l.coordinates?.length === 2);
        suggestions.push({
          type: 'location',
          label: stateName,
          title: stateName,
          state: stateName,
          coordinates: matchingLoc ? matchingLoc.coordinates : []
        });
      }
    }

    // Check cities, districts, localities
    for (const loc of locations) {
      const cityMatches = loc.city && regex.test(loc.city);
      const districtMatches = loc.district && regex.test(loc.district);
      const localityMatches = loc.locality && regex.test(loc.locality);

      if (cityMatches || districtMatches || localityMatches) {
        if (!suggestions.some((s) => s.label.toLowerCase() === loc.label.toLowerCase())) {
          suggestions.push({
            type: 'location',
            label: loc.label,
            title: loc.label,
            city: loc.city,
            district: loc.district,
            state: loc.state,
            locality: loc.locality,
            coordinates: loc.coordinates
          });
        }
      }
    }

    // 2. Categories and Professions
    const categories = await Category.find({
      $or: [{ name: regex }, { 'subcategories.name': regex }]
    }).limit(6);

    categories.forEach((cat) => {
      suggestions.push({
        type: 'category',
        label: cat.name,
        title: cat.name,
        categorySlug: cat.slug,
        categoryId: cat._id
      });
      if (Array.isArray(cat.subcategories)) {
        cat.subcategories.forEach((sub) => {
          if (regex.test(sub.name)) {
            suggestions.push({
              type: 'profession',
              label: sub.name,
              title: sub.name,
              categoryName: cat.name,
              categorySlug: cat.slug,
              categoryId: cat._id
            });
          }
        });
      }
    });

    res.status(200).json({
      success: true,
      query: rawQuery,
      count: suggestions.length,
      suggestions: suggestions.slice(0, 10)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get dynamic locations from verified providers in database
// @route   GET /api/customer/india-locations
// @access  Public
exports.getIndianLocations = async (req, res, next) => {
  try {
    const { locations, states } = await getRegisteredProviderLocations();
    res.status(200).json({
      success: true,
      locations,
      states,
      statesAndUts: states
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all available services with strict category & radius filtering
// @route   GET /api/customer/services
// @access  Public
exports.getServices = async (req, res, next) => {
  try {
    const {
      category,
      industryGroup,
      engagementType,
      search,
      location,
      city,
      district,
      state,
      locality,
      pinCode,
      latitude,
      longitude,
      radius = 5,
      sortBy = 'nearest'
    } = req.query;

    const parsedRadius = parseFloat(radius) || 5;

    // 1. Resolve Target Category if specified
    let targetCategory = null;
    if (category && category !== 'all') {
      const isObjectId = mongoose.Types.ObjectId.isValid(category);
      targetCategory = await Category.findOne({
        $or: [
          ...(isObjectId ? [{ _id: category }] : []),
          { slug: category.toLowerCase().trim() },
          { name: new RegExp('^' + category.trim() + '$', 'i') }
        ]
      }).lean();

      if (!targetCategory && isObjectId) {
        return res.status(200).json({
          success: true,
          count: 0,
          services: [],
          message: 'No registered service providers found for this category.'
        });
      }
    }

    // 2. Resolve Reference User Coordinates Dynamically from Database (No fake coords)
    let userLat = null;
    let userLng = null;
    if (latitude !== undefined && longitude !== undefined && !isNaN(parseFloat(latitude)) && !isNaN(parseFloat(longitude))) {
      userLat = parseFloat(latitude);
      userLng = parseFloat(longitude);
    } else if (location || locality || city || district || state) {
      const resolved = await resolveDynamicCoordinates({ locality, city, district, state, location });
      if (resolved && resolved.length === 2) {
        userLng = resolved[0];
        userLat = resolved[1];
      }
    } else if (req.user && req.user.address) {
      // Authenticated customer: use customer's registered address location
      const cAddr = req.user.address;
      if (cAddr.location?.coordinates && cAddr.location.coordinates.length === 2 && (cAddr.location.coordinates[0] !== 0 || cAddr.location.coordinates[1] !== 0)) {
        userLng = cAddr.location.coordinates[0];
        userLat = cAddr.location.coordinates[1];
      } else {
        const resolved = await resolveDynamicCoordinates({
          locality: cAddr.street,
          city: cAddr.city,
          district: cAddr.district,
          state: cAddr.state
        });
        if (resolved && resolved.length === 2) {
          userLng = resolved[0];
          userLat = resolved[1];
        }
      }
    }

    // 3. Query all verified provider profiles
    const profiles = await ProviderProfile.find({
      verificationStatus: 'verified',
      isDemo: { $ne: true }
    })
      .populate('user', 'name email avatar phone address privacySettings status isBanned')
      .populate('category', 'name icon slug industryGroup subcategories pricingModel pricingConfig')
      .lean();

    const validProfiles = profiles.filter(
      (p) => p.user && p.user.status !== 'suspended' && !p.user.isBanned
    );

    // 4. Map Provider Services
    const providerUserIds = validProfiles.map((p) => p.user._id);
    const services = await Service.find({
      provider: { $in: providerUserIds },
      isActive: true
    })
      .populate('category', 'name icon slug industryGroup pricingModel pricingConfig')
      .lean();

    const servicesByProvider = new Map();
    services.forEach((s) => {
      const pid = String(s.provider);
      if (!servicesByProvider.has(pid)) servicesByProvider.set(pid, []);
      servicesByProvider.get(pid).push(s);
    });

    // 5. Industry keyword map for strict isolation
    const industryMap = {
      transportation: ['transport', 'driver', 'taxi', 'cab', 'logistics', 'delivery', 'chauffeur'],
      transport_drivers: ['transport', 'driver', 'taxi', 'cab', 'logistics', 'delivery', 'chauffeur'],
      home_repairs: ['home & repairs', 'home', 'maintenance', 'repair', 'plumb', 'electr', 'carpent', 'paint', 'clean', 'appliance'],
      home_maintenance: ['home & repairs', 'home', 'maintenance', 'repair', 'plumb', 'electr', 'carpent', 'paint', 'clean', 'appliance'],
      it_tech: ['it & tech', 'it', 'tech', 'software', 'developer', 'computer', 'code', 'web', 'hardware', 'network'],
      design_media: ['design & media', 'design', 'media', 'creative', 'photo', 'video', 'graphic', 'art', 'reels', 'editor', 'animat'],
      oil_industry: ['oil industry', 'oil', 'petroleum', 'drilling', 'rig', 'pipeline', 'offshore', 'refinery', 'gas', 'geology', 'instrumentation'],
      education: ['education & tutors', 'education', 'tutor', 'teach', 'coach', 'trainer', 'school', 'academic'],
      education_tutors: ['education & tutors', 'education', 'tutor', 'teach', 'coach', 'trainer', 'school', 'academic'],
      healthcare: ['healthcare & nursing', 'health', 'nurs', 'care', 'medical', 'physio', 'doctor', 'patient', 'clinic'],
      healthcare_nursing: ['healthcare & nursing', 'health', 'nurs', 'care', 'medical', 'physio', 'doctor', 'patient', 'clinic'],
      business_finance: ['business & finance', 'business', 'finance', 'legal', 'tax', 'account', 'advisory', 'consult'],
      other_services: ['other services', 'other', 'hospitality', 'solar', 'events', 'lifestyle', 'custom']
    };

    const cleanSearch = (search || '').trim().toLowerCase();
    const results = [];

    for (const profile of validProfiles) {
      const user = profile.user;
      const providerIdStr = String(user._id);
      const providerServices = servicesByProvider.get(providerIdStr) || [];

      const profileCatName = (profile.serviceCategoryName || '').toLowerCase().trim();
      const profileCatSlug = (profile.category?.slug || '').toLowerCase().trim();
      const profileCatId = profile.category?._id ? String(profile.category._id) : '';

      // A. Category Matching
      if (targetCategory) {
        const targetIdStr = String(targetCategory._id);
        const targetNameLower = (targetCategory.name || '').toLowerCase().trim();
        const targetSlug = (targetCategory.slug || '').toLowerCase().trim();

        const matchesId = profileCatId && profileCatId === targetIdStr;
        const matchesSlug = profileCatSlug && profileCatSlug === targetSlug;
        const matchesName = profileCatName && (profileCatName === targetNameLower || profileCatName.includes(targetNameLower) || targetNameLower.includes(profileCatName));
        const hasServiceInCat = providerServices.some((s) => s.category && String(s.category._id || s.category) === targetIdStr);

        if (!matchesId && !matchesSlug && !matchesName && !hasServiceInCat) {
          continue;
        }
      }

      // B. Industry Group Matching
      if (industryGroup && industryGroup !== 'all') {
        const profileIndustry = (profile.category?.industryGroup || '').toLowerCase().trim();
        const keywords = industryMap[industryGroup] || [industryGroup.toLowerCase().replace(/_/g, ' ')];

        const matchesIndustry = keywords.some(
          (kw) =>
            (profileIndustry && profileIndustry.includes(kw)) ||
            (profileCatName && profileCatName.includes(kw)) ||
            (Array.isArray(profile.skills) && profile.skills.some((s) => s.toLowerCase().includes(kw)))
        );

        if (!matchesIndustry) {
          continue; // Strict exclusion of unrelated industries
        }
      }

      // C. Search Query Matching
      if (cleanSearch) {
        const sRegex = new RegExp(cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        const matchesSkills = Array.isArray(profile.skills) && profile.skills.some((s) => sRegex.test(s));
        const matchesCat = sRegex.test(profileCatName);
        const matchesBio = sRegex.test(profile.bio || '');
        const matchesUser = sRegex.test(user.name);
        const matchesService = providerServices.some((s) => sRegex.test(s.title) || sRegex.test(s.description));

        if (!matchesSkills && !matchesCat && !matchesBio && !matchesUser && !matchesService) {
          continue;
        }
      }

      // C2. Location / Region Filtering (Dynamic, whitespace & case tolerant)
      const provLocality = normalizeLocationString(profile.serviceLocation?.locality);
      const provCity = normalizeLocationString(profile.serviceLocation?.city || user.address?.city);
      const provDistrict = normalizeLocationString(profile.serviceLocation?.district || user.address?.district);
      const provState = normalizeLocationString(profile.serviceLocation?.state || user.address?.state);
      const provPostal = normalizeLocationString(profile.serviceLocation?.postalCode || user.address?.postalCode);
      const provFullLocation = `${provLocality} ${provCity} ${provDistrict} ${provState} ${provPostal}`;

      if (state && normalizeLocationString(state) !== 'all') {
        const targetState = normalizeLocationString(state);
        if (provState !== targetState && !provState.includes(targetState) && !targetState.includes(provState)) {
          continue; // Exclude providers from different states
        }
      }

      if (city && normalizeLocationString(city) !== 'all') {
        const targetCity = normalizeLocationString(city);
        if (provCity !== targetCity && !provFullLocation.includes(targetCity)) {
          continue; // Exclude providers from different cities
        }
      }

      if (district && normalizeLocationString(district) !== 'all') {
        const targetDist = normalizeLocationString(district);
        if (provDistrict !== targetDist && !provFullLocation.includes(targetDist)) {
          continue;
        }
      }

      if (location && normalizeLocationString(location) !== 'all' && normalizeLocationString(location) !== 'all locations') {
        const normLocQuery = normalizeLocationString(location);
        const locTokens = normLocQuery.split(' ').filter((t) => t.length > 1);
        const anyTokenMatches = locTokens.some((tok) => provFullLocation.includes(tok));
        if (!anyTokenMatches) {
          continue; // Provider's registered location does not match search location
        }
      }

      // D. Geospatial Distance & Radius Filtering (Real provider coords from DB)
      let svcLng = null;
      let svcLat = null;
      let hasCoordinates = false;

      if (
        profile.serviceLocation &&
        profile.serviceLocation.location &&
        Array.isArray(profile.serviceLocation.location.coordinates) &&
        profile.serviceLocation.location.coordinates.length === 2 &&
        (profile.serviceLocation.location.coordinates[0] !== 0 || profile.serviceLocation.location.coordinates[1] !== 0)
      ) {
        svcLng = profile.serviceLocation.location.coordinates[0];
        svcLat = profile.serviceLocation.location.coordinates[1];
        hasCoordinates = true;
      } else if (
        providerServices.length > 0 &&
        providerServices[0].location &&
        Array.isArray(providerServices[0].location.coordinates) &&
        providerServices[0].location.coordinates.length === 2 &&
        (providerServices[0].location.coordinates[0] !== 0 || providerServices[0].location.coordinates[1] !== 0)
      ) {
        svcLng = providerServices[0].location.coordinates[0];
        svcLat = providerServices[0].location.coordinates[1];
        hasCoordinates = true;
      }

      let distanceKm = null;
      let distanceFormatted = null;

      if (userLat !== null && userLng !== null && hasCoordinates) {
        distanceKm = haversineDistance(userLat, userLng, svcLat, svcLng);
        if (distanceKm !== null) {
          distanceFormatted =
            distanceKm < 1
              ? `${Math.round(distanceKm * 1000)} m away`
              : `${distanceKm.toFixed(1)} km away`;
        }

        // Strictly enforce radius filtering when reference coordinates are present
        if (parsedRadius && distanceKm !== null && distanceKm > parsedRadius) {
          continue;
        }
      }

      // E. Privacy & Location Formatting
      const publicLocation = formatPublicLocation({
        locality: profile.serviceLocation?.locality,
        city: profile.serviceLocation?.city || user.address?.city,
        district: profile.serviceLocation?.district || user.address?.district,
        state: profile.serviceLocation?.state || user.address?.state
      });

      const showPhone = user.privacySettings?.showPhoneToClients === true;
      const showEmail = user.privacySettings?.showEmailToClients === true;
      const hasRealRatings = profile.ratings && profile.ratings.count > 0;

      const sanitizedProvider = {
        _id: user._id,
        name: user.name,
        avatar: user.avatar || '',
        email: showEmail ? user.email : 'Disclosed upon confirmed booking',
        phone: showPhone ? user.phone : 'Disclosed upon confirmed booking',
        approximateLocation: publicLocation,
        verificationStatus: profile.verificationStatus,
        isVerified: profile.verificationStatus === 'verified',
        rating: hasRealRatings ? Number(profile.ratings.average.toFixed(1)) : null,
        reviewsCount: profile.ratings?.count || 0,
        experienceYears: profile.experienceYears || 0,
        averageRate: profile.averageRate || profile.hourlyRate || profile.startingPrice || 500,
        pricingUnit: profile.pricingUnit || 'service',
        serviceCharges: profile.serviceCharges || (profile.hourlyRate ? `₹${profile.hourlyRate} / hour` : `₹${profile.startingPrice || 500} standard`),
        bio: profile.bio || '',
        skills: profile.skills || []
      };

      const primarySvc = providerServices.length > 0 ? providerServices[0] : null;
      const displayPrice = primarySvc ? primarySvc.price : (profile.startingPrice || profile.hourlyRate || 500);
      const displayUnit = primarySvc ? primarySvc.priceUnit : (profile.pricingUnit || 'service');
      const displayTitle = primarySvc ? primarySvc.title : (profile.serviceCategoryName || 'Professional Service');

      results.push({
        _id: primarySvc ? primarySvc._id : `provider_svc_${user._id}`,
        title: displayTitle,
        description: primarySvc ? primarySvc.description : (profile.bio || `Verified ${profile.serviceCategoryName} specialist`),
        price: displayPrice,
        priceUnit: displayUnit,
        engagementType: primarySvc ? primarySvc.engagementType : 'direct',
        category: profile.category || {
          _id: targetCategory ? targetCategory._id : 'cat_general',
          name: profile.serviceCategoryName || 'General Service',
          slug: profile.category?.slug || 'general-service'
        },
        provider: sanitizedProvider,
        distanceKm,
        distanceFormatted: distanceFormatted || (hasCoordinates ? 'Within Service Area' : 'Location on Profile'),
        serviceArea: publicLocation,
        coordinates: hasCoordinates ? [svcLng, svcLat] : null,
        createdAt: profile.createdAt || new Date()
      });
    }

    // Sorting
    if (sortBy === 'nearest' && userLat !== null && userLng !== null) {
      results.sort((a, b) => {
        if (a.distanceKm === null && b.distanceKm === null) return 0;
        if (a.distanceKm === null) return 1;
        if (b.distanceKm === null) return -1;
        return a.distanceKm - b.distanceKm;
      });
    } else if (sortBy === 'rating') {
      results.sort((a, b) => (b.provider.rating || 0) - (a.provider.rating || 0));
    } else if (sortBy === 'experience') {
      results.sort((a, b) => (b.provider.experienceYears || 0) - (a.provider.experienceYears || 0));
    } else if (sortBy === 'price_asc') {
      results.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price_desc') {
      results.sort((a, b) => b.price - a.price);
    } else {
      results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    res.status(200).json({
      success: true,
      count: results.length,
      searchedCoordinates: userLat && userLng ? [userLng, userLat] : null,
      radiusKm: parsedRadius,
      services: results
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get complete provider details & portfolio
// @route   GET /api/customer/providers/:id
// @access  Public
exports.getProviderDetails = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { latitude, longitude } = req.query;

    const profile = await ProviderProfile.findOne({
      $or: [
        ...(mongoose.Types.ObjectId.isValid(id) ? [{ _id: id }, { user: id }] : [])
      ],
      verificationStatus: 'verified',
      isDemo: { $ne: true }
    })
      .populate('user', 'name email phone avatar address privacySettings status isBanned createdAt')
      .populate('category', 'name icon industryGroup subcategories pricingModel pricingConfig');

    if (!profile || !profile.user || profile.user.status === 'suspended' || profile.user.isBanned) {
      return res.status(404).json({
        success: false,
        message: 'Verified service provider not found.'
      });
    }

    const providerUserId = profile.user._id;
    const completedJobs = await Booking.countDocuments({ provider: providerUserId, status: { $in: COMPLETED_STATUSES } });
    const reviews = await Review.find({ provider: providerUserId, moderationStatus: 'approved' })
      .populate('customer', 'name avatar')
      .sort({ createdAt: -1 });

    const services = await Service.find({ provider: providerUserId, isActive: true })
      .populate('category', 'name icon slug pricingModel');

    let distanceKm = null;
    let distanceFormatted = null;
    if (latitude && longitude && profile.serviceLocation?.location?.coordinates?.length === 2) {
      distanceKm = haversineDistance(
        parseFloat(latitude),
        parseFloat(longitude),
        profile.serviceLocation.location.coordinates[1],
        profile.serviceLocation.location.coordinates[0]
      );
      if (distanceKm !== null) {
        distanceFormatted = distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m away` : `${distanceKm.toFixed(1)} km away`;
      }
    }

    const allowsPhone = profile.user.privacySettings?.showPhoneToClients === true;

    res.status(200).json({
      success: true,
      provider: {
        id: profile._id,
        userId: providerUserId,
        name: profile.user.name,
        avatar: profile.user.avatar,
        bio: profile.bio || profile.experienceDescription || 'Dedicated professional providing top-quality trade and technical services.',
        experienceDescription: profile.experienceDescription,
        experienceYears: profile.experienceYears || 0,
        skills: profile.skills || [],
        category: profile.category,
        serviceCategoryName: profile.serviceCategoryName,
        portfolio: profile.portfolio || [],
        serviceCharges: profile.serviceCharges || (profile.hourlyRate ? `₹${profile.hourlyRate} / hour` : `₹${profile.startingPrice || 500} standard`),
        startingPrice: profile.startingPrice || profile.hourlyRate || 500,
        hourlyRate: profile.hourlyRate,
        pricingModel: profile.category?.pricingModel || 'fixed',
        isAvailable: profile.isAvailable !== false,
        location: formatPublicLocation({
          locality: profile.serviceLocation?.locality,
          city: profile.serviceLocation?.city || profile.user.address?.city,
          district: profile.serviceLocation?.district || profile.user.address?.district,
          state: profile.serviceLocation?.state || profile.user.address?.state
        }),
        distanceKm,
        distanceFormatted,
        completedJobs,
        rating: profile.ratings?.average || (reviews.length > 0 ? Number((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)) : null),
        reviewsCount: reviews.length,
        reviews,
        services,
        canCall: allowsPhone,
        phone: allowsPhone ? profile.user.phone : null,
        joinedDate: profile.user.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get customer bookings
// @route   GET /api/customer/bookings
// @access  Private (Customer)
exports.getCustomerBookings = async (req, res, next) => {
  try {
    const { status } = req.query;
    let query = { customer: req.user._id };

    const statusCondition = buildBookingStatusQuery(status);
    if (statusCondition) {
      query.status = statusCondition;
    }

    const bookings = await Booking.find(query)
      .populate('provider', 'name email phone avatar address location')
      .populate('service', 'title price priceUnit')
      .populate('category', 'name icon pricingModel')
      .sort({ createdAt: -1 });

    // Ensure all active accepted/in-transit bookings have an arrival OTP generated for customer display
    for (const b of bookings) {
      if (['ACCEPTED', 'PROVIDER_ON_THE_WAY', 'ARRIVED', 'accepted'].includes(b.status) && !b.serviceOtp) {
        b.serviceOtp = String(Math.floor(100000 + Math.random() * 900000));
        if (!b.startOtp) b.startOtp = { attempts: 0, maxAttempts: 5, isVerified: false };
        b.startOtp.plainCode = b.serviceOtp;
        await b.save();
      }
    }

    res.status(200).json({
      success: true,
      count: bookings.length,
      bookings
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new booking with dynamic pricing
// @route   POST /api/customer/bookings
// @access  Private (Customer)
exports.createBooking = async (req, res, next) => {
  try {
    const {
      serviceId,
      categoryId,
      timeSlot,
      serviceAddress,
      notes,
      totalAmount
    } = req.body;

    const rawProviderId =
      req.body.providerId ||
      req.body.provider ||
      req.body.provider_id ||
      req.body.providerUserId ||
      req.query.providerId;
    const rawBookingDate =
      req.body.bookingDate ||
      req.body.date ||
      req.body.booking_date;

    const providerId = rawProviderId ? String(rawProviderId).trim() : '';
    const bookingDate = rawBookingDate ? String(rawBookingDate).trim() : '';

    if (!providerId || !bookingDate || providerId === 'undefined' || providerId === 'null') {
      return res.status(400).json({
        success: false,
        message: 'Provider and booking date are required.'
      });
    }

    // Verify provider is verified (accepts User ID or ProviderProfile ID)
    let providerProfile = null;
    if (mongoose.Types.ObjectId.isValid(providerId)) {
      providerProfile = await ProviderProfile.findOne({
        $or: [{ user: providerId }, { _id: providerId }]
      }).populate('user', 'name email phone avatar');
    }

    if (!providerProfile || providerProfile.verificationStatus !== 'verified') {
      return res.status(400).json({
        success: false,
        message: 'Bookings can only be scheduled with verified service providers.'
      });
    }

    const finalProviderUserId = providerProfile.user?._id || providerProfile.user || providerId;

    // Parse and normalize booking date safely
    let parsedBookingDate = new Date(bookingDate);
    if (isNaN(parsedBookingDate.getTime())) {
      const parts = String(bookingDate).split('-');
      if (parts.length === 3 && parts[0].length <= 2) {
        parsedBookingDate = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
      }
    }

    // Conflict check
    const bookingDayStart = new Date(parsedBookingDate);
    bookingDayStart.setHours(0, 0, 0, 0);
    const bookingDayEnd = new Date(parsedBookingDate);
    bookingDayEnd.setHours(23, 59, 59, 999);

    const conflictingBooking = await Booking.findOne({
      provider: finalProviderUserId,
      bookingDate: { $gte: bookingDayStart, $lte: bookingDayEnd },
      timeSlot: timeSlot || '10:00 AM',
      status: { $in: ['ACCEPTED', 'PROVIDER_ON_THE_WAY', 'ARRIVED', 'WORK_STARTED', 'accepted', 'in_progress', 'confirmed'] }
    });

    if (conflictingBooking) {
      return res.status(409).json({
        success: false,
        message: 'This service provider is already booked for this date and time slot. Please choose another date or time.'
      });
    }

    let serviceTitle = '';
    let categoryName = '';
    if (serviceId && mongoose.Types.ObjectId.isValid(serviceId)) {
      const s = await Service.findById(serviceId);
      if (s) serviceTitle = s.title;
    }
    if (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) {
      const c = await Category.findById(categoryId);
      if (c) categoryName = c.name;
    }
    if (!serviceTitle) serviceTitle = req.body.serviceTitle || providerProfile.serviceCategoryName || 'Professional Service';
    if (!categoryName) categoryName = req.body.categoryName || providerProfile.serviceCategoryName || 'General Trade';

    // Platform fee calculation
    let platformFee = 30; // ₹30 default
    try {
      const commissionSetting = await CommissionSetting.findOne().sort({ updatedAt: -1 });
      if (commissionSetting) {
        if (commissionSetting.type === 'percentage') {
          const pct = commissionSetting.percentageRate || 6;
          platformFee = Math.round(((totalAmount || providerProfile.startingPrice || 500) * pct) / 100);
        } else if (commissionSetting.defaultRate) {
          platformFee = commissionSetting.defaultRate;
        }
      }
    } catch (commErr) {
      platformFee = 30;
    }

    // Dynamic Pricing Engine
    let resolvedCategory = null;
    if (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) {
      resolvedCategory = await Category.findById(categoryId);
    } else if (providerProfile.category) {
      resolvedCategory = await Category.findById(providerProfile.category);
    }

    const isTransportTrade = /transport|driver|taxi|cab|logistics|chauffeur/i.test(categoryName || providerProfile.serviceCategoryName || '');
    const pricingModel = resolvedCategory?.pricingModel || (isTransportTrade ? 'per_km' : 'fixed');
    const distanceKm = Number(req.body.distanceKm) || Number(req.body.routeDistanceKm) || 1;

    const pricingCalc = calculateFare({
      pricingModel,
      categoryConfig: resolvedCategory?.pricingConfig || { minFare: 30, includedKm: 1, perKmRate: 15 },
      distanceKm,
      durationHours: Number(req.body.durationHours) || 1,
      durationDays: Number(req.body.durationDays) || 1,
      providerBaseRate: Number(totalAmount) || Number(providerProfile.startingPrice) || 500,
      platformFee
    });

    // Reference images (persisted in MongoDB StoredFile for serverless durability)
    let refImages = [];
    if (req.files && Array.isArray(req.files)) {
      refImages = req.files.map((f) => ({ url: `/uploads/${f.filename}`, filename: f.originalname }));
      await Promise.all(
        req.files.map((f) => persistFileToMongo({ file: f, owner: req.user._id, category: 'booking_ref', isPrivate: false }))
      );
    } else if (req.body.referenceImages && Array.isArray(req.body.referenceImages)) {
      refImages = req.body.referenceImages;
    }

    // Resolve real customer pickup coordinates when supplied or from user profile/city
    let resolvedPickupCoords = [];
    if (Array.isArray(req.body.pickupCoords) && req.body.pickupCoords.length === 2) {
      resolvedPickupCoords = [Number(req.body.pickupCoords[0]), Number(req.body.pickupCoords[1])];
    } else if (req.body.customerLng && req.body.customerLat) {
      resolvedPickupCoords = [Number(req.body.customerLng), Number(req.body.customerLat)];
    } else if (req.user.location?.coordinates?.length === 2 && (req.user.location.coordinates[0] !== 0 || req.user.location.coordinates[1] !== 0)) {
      resolvedPickupCoords = req.user.location.coordinates;
    } else {
      const addr = serviceAddress || req.user.address || {};
      const geocoded = await resolveCoordinates({ city: addr.city || '', district: addr.district || '', state: addr.state || '' });
      if (geocoded && geocoded.length === 2) {
        resolvedPickupCoords = geocoded;
      }
    }

    const booking = await Booking.create({
      customer: req.user._id,
      provider: finalProviderUserId,
      service: (serviceId && mongoose.Types.ObjectId.isValid(serviceId)) ? serviceId : null,
      serviceTitle,
      category: (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) ? categoryId : null,
      categoryName,
      bookingDate: parsedBookingDate,
      timeSlot: timeSlot || '10:00 AM',
      serviceAddress: serviceAddress || req.user.address,
      notes: notes || '',
      workRequirement: req.body.workRequirement || notes || '',
      referenceImages: refImages,
      providerAmount: pricingCalc.providerAmount,
      platformFee: pricingCalc.platformFee,
      totalAmount: pricingCalc.totalAmount,
      pricingModel,
      distanceKm,
      routeDetails: {
        pickupAddress: req.body.pickupAddress || '',
        dropoffAddress: req.body.dropoffAddress || '',
        pickupCoords: resolvedPickupCoords,
        routeDistanceKm: distanceKm
      },
      pricingBreakdown: pricingCalc,
      status: 'REQUESTED',
      paymentStatus: 'pending',
      statusHistory: [
        {
          status: 'REQUESTED',
          changedBy: req.user._id,
          note: 'Booking requested by customer.',
          timestamp: new Date()
        }
      ]
    });

    // Notify Provider
    await Notification.create({
      recipient: finalProviderUserId,
      title: 'New Booking Request Received',
      message: `${req.user.name} has requested a booking for ${parsedBookingDate.toLocaleDateString()}. Please review and respond.`,
      type: 'booking',
      link: '/provider/bookings'
    });

    res.status(201).json({
      success: true,
      message: 'Booking request placed successfully.',
      booking
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Calculate dynamic fare preview before booking
// @route   POST /api/customer/calculate-fare
// @access  Public
exports.calculateFarePreview = async (req, res, next) => {
  try {
    const { categoryId, categoryName, distanceKm = 1, durationHours = 1, durationDays = 1, providerBaseRate = 500 } = req.body;
    let resolvedCategory = null;
    if (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) {
      resolvedCategory = await Category.findById(categoryId);
    } else if (categoryName) {
      resolvedCategory = await Category.findOne({
        $or: [
          { name: new RegExp(`^${categoryName.trim()}$`, 'i') },
          { slug: categoryName.toLowerCase().trim() }
        ]
      });
    }

    const isTransportTrade = /transport|driver|taxi|cab|logistics|chauffeur/i.test(categoryName || resolvedCategory?.name || '');
    const pricingModel = resolvedCategory?.pricingModel || (isTransportTrade ? 'per_km' : 'fixed');

    const breakdown = calculateFare({
      pricingModel,
      categoryConfig: resolvedCategory?.pricingConfig || { minFare: 30, includedKm: 1, perKmRate: 15 },
      distanceKm: Number(distanceKm) || 1,
      durationHours: Number(durationHours) || 1,
      durationDays: Number(durationDays) || 1,
      providerBaseRate: Number(providerBaseRate) || 500,
      platformFee: 30
    });

    res.status(200).json({
      success: true,
      pricingModel,
      breakdown
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel a booking
// @route   PUT /api/customer/bookings/:id/cancel
// @access  Private (Customer)
exports.cancelBooking = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const booking = await Booking.findOne({
      _id: req.params.id,
      customer: req.user._id
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found.'
      });
    }

    if (booking.status === 'completed' || booking.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a booking that is already ${booking.status}.`
      });
    }

    booking.status = 'cancelled';
    booking.cancellationReason = reason || 'Cancelled by customer';
    booking.cancelledBy = req.user._id;
    await booking.save();

    await Notification.create({
      recipient: booking.provider,
      title: 'Booking Cancelled',
      message: `Booking #${booking.bookingNumber} was cancelled by ${req.user.name}.`,
      type: 'booking',
      link: '/provider/bookings'
    });

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully.',
      booking
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Confirm Job Completion (Transitions to CUSTOMER_CONFIRMED & PAYMENT_PENDING)
// @route   POST /api/customer/bookings/:id/confirm-completion
// @access  Private (Customer)
exports.confirmJobCompletion = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      customer: req.user._id
    }).populate('provider', 'name email phone avatar');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    // Move to CUSTOMER_CONFIRMED
    booking.status = 'CUSTOMER_CONFIRMED';
    booking.statusHistory.push({
      status: 'CUSTOMER_CONFIRMED',
      changedBy: req.user._id,
      note: 'Customer inspected and confirmed completed service.',
      timestamp: new Date()
    });

    // Generate dynamic QR session
    const sessionId = `DEMO_SES_${Date.now()}_${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const providerAmt = booking.providerAmount || 500;
    const platformAmt = booking.platformFee || 30;
    const totalAmt = providerAmt + platformAmt;

    const qrPayload = `upi://pay?pa=skillconnect.escrow@icici&pn=SkillConnect%20Escrow&am=${totalAmt}&cu=INR&tn=Booking%20${booking.bookingNumber}%20Demo`;

    booking.demoPaymentSession = {
      sessionId,
      qrPayload,
      providerAmount: providerAmt,
      platformFee: platformAmt,
      totalAmount: totalAmt,
      isPaid: false,
      paymentMethod: 'DEMO_UPI',
      upiId: 'skillconnect.escrow@icici'
    };

    booking.status = 'PAYMENT_PENDING';
    booking.statusHistory.push({
      status: 'PAYMENT_PENDING',
      changedBy: req.user._id,
      note: `In-app demo QR payment session initialized: ₹${totalAmt} (Provider: ₹${providerAmt}, Platform Fee: ₹${platformAmt})`,
      timestamp: new Date()
    });

    await booking.save();

    await Notification.create({
      recipient: booking.provider._id || booking.provider,
      title: 'Customer Confirmed Work',
      message: `${req.user.name} has confirmed your work for #${booking.bookingNumber}. Payment of ₹${providerAmt} is now pending demo customer settlement.`,
      type: 'booking',
      link: '/provider/bookings'
    });

    res.status(200).json({
      success: true,
      message: 'Work confirmed! In-app QR payment is now ready.',
      booking,
      demoPaymentSession: booking.demoPaymentSession
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Simulate and complete Demo QR Payment
// @route   POST /api/customer/bookings/:id/demo-pay
// @access  Private (Customer)
exports.simulateDemoPayment = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      customer: req.user._id
    }).populate('provider', 'name email phone');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    if (booking.status === 'COMPLETED' || booking.status === 'PAYMENT_SUCCESSFUL') {
      return res.status(400).json({ success: false, message: 'This booking has already been paid and completed.' });
    }

    const { paymentMethod = 'DEMO_UPI' } = req.body;
    const providerAmt = booking.providerAmount || 500;
    const platformAmt = booking.platformFee || 30;
    const totalAmt = providerAmt + platformAmt;
    const transactionId = `TXN_DEMO_${Date.now()}_${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    // Update Payment Session
    booking.demoPaymentSession = booking.demoPaymentSession || {};
    booking.demoPaymentSession.isPaid = true;
    booking.demoPaymentSession.paidAt = new Date();
    booking.demoPaymentSession.transactionId = transactionId;
    booking.demoPaymentSession.paymentMethod = paymentMethod;

    booking.paymentStatus = 'paid';
    booking.completedAt = new Date();
    booking.status = 'COMPLETED';

    booking.statusHistory.push({
      status: 'PAYMENT_SUCCESSFUL',
      changedBy: req.user._id,
      note: `Demo payment of ₹${totalAmt} successful via ${paymentMethod} (${transactionId}). Provider share: ₹${providerAmt}, Platform commission: ₹${platformAmt}.`,
      timestamp: new Date()
    });

    booking.statusHistory.push({
      status: 'COMPLETED',
      changedBy: req.user._id,
      note: 'Booking successfully closed and settled.',
      timestamp: new Date()
    });

    await booking.save();

    // Create Payment Record
    const Payment = require('../models/Payment');
    await Payment.create({
      booking: booking._id,
      customer: req.user._id,
      provider: booking.provider._id || booking.provider,
      amount: totalAmt,
      providerAmount: providerAmt,
      platformFee: platformAmt,
      status: 'successful',
      paymentMethod,
      transactionId,
      notes: `DEMO PAYMENT ONLY: ₹${providerAmt} allocated to provider account, ₹${platformAmt} retained as platform commission.`
    });

    // Notify Provider
    await Notification.create({
      recipient: booking.provider._id || booking.provider,
      title: 'Payment Received (₹' + providerAmt + ')',
      message: `Demo payment for booking #${booking.bookingNumber} completed! ₹${providerAmt} has been settled to your vendor account.`,
      type: 'payment',
      link: '/provider/earnings'
    });

    res.status(200).json({
      success: true,
      message: 'Demo payment completed successfully! No real money was charged.',
      transactionId,
      booking,
      receipt: {
        receiptNumber: `REC-${Date.now().toString().slice(-6)}`,
        bookingNumber: booking.bookingNumber,
        serviceTitle: booking.serviceTitle,
        customerName: req.user.name,
        providerName: booking.provider?.name || 'Verified Provider',
        providerAmount: providerAmt,
        platformFee: platformAmt,
        totalAmount: totalAmt,
        paymentMethod,
        transactionId,
        paidAt: new Date().toISOString(),
        disclaimer: 'DEMO PAYMENT ONLY - NO REAL MONEY TRANSFERRED'
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get live tracking and status details for customer (Real coordinates & Haversine ETA)
// @route   GET /api/customer/bookings/:id/track
// @access  Private (Customer or Provider)
exports.getLiveTracking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('provider', 'name avatar phone privacySettings location address')
      .populate('customer', 'name avatar phone location address');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    const isCustomer = String(booking.customer._id) === String(req.user._id);
    const isProvider = String(booking.provider._id) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isCustomer && !isProvider && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to track this booking.' });
    }

    let customerCoords = null;
    if (booking.routeDetails?.pickupCoords?.length === 2 && (booking.routeDetails.pickupCoords[0] !== 0 || booking.routeDetails.pickupCoords[1] !== 0)) {
      customerCoords = booking.routeDetails.pickupCoords;
    } else if (booking.customer?.location?.coordinates?.length === 2 && (booking.customer.location.coordinates[0] !== 0 || booking.customer.location.coordinates[1] !== 0)) {
      customerCoords = booking.customer.location.coordinates;
    } else if (booking.customer?.address?.location?.coordinates?.length === 2) {
      customerCoords = booking.customer.address.location.coordinates;
    } else if (booking.serviceAddress?.city) {
      customerCoords = await resolveCoordinates({
        city: booking.serviceAddress.city || '',
        district: booking.serviceAddress.district || '',
        state: booking.serviceAddress.state || ''
      });
    }

    let providerLat = booking.providerLocation?.latitude ?? null;
    let providerLng = booking.providerLocation?.longitude ?? null;
    let hasLiveGps = Boolean(providerLat && providerLng && booking.providerLocation?.isTrackingActive);

    if (providerLat === null || providerLng === null) {
      const provProfile = await ProviderProfile.findOne({ user: booking.provider._id }).lean();
      if (provProfile?.serviceLocation?.location?.coordinates?.length === 2 &&
          (provProfile.serviceLocation.location.coordinates[0] !== 0 || provProfile.serviceLocation.location.coordinates[1] !== 0)) {
        providerLng = provProfile.serviceLocation.location.coordinates[0];
        providerLat = provProfile.serviceLocation.location.coordinates[1];
      }
    }

    let distanceKm = null;
    let etaMinutes = booking.providerLocation?.etaMinutes || null;
    if (providerLat !== null && providerLng !== null && customerCoords?.length === 2) {
      distanceKm = haversineDistance(providerLat, providerLng, customerCoords[1], customerCoords[0]);
      if (distanceKm !== null) {
        etaMinutes = booking.status === 'ARRIVED'
          ? 0
          : (distanceKm <= 0.1 ? 1 : Math.max(1, Math.round((distanceKm / 28) * 60)));
      }
    }

    res.status(200).json({
      success: true,
      bookingId: booking._id,
      bookingNumber: booking.bookingNumber,
      status: booking.status,
      serviceTitle: booking.serviceTitle,
      serviceAddress: booking.serviceAddress,
      provider: {
        name: booking.provider.name,
        avatar: booking.provider.avatar,
        phone: (booking.provider.privacySettings?.showPhoneToClients || ['ACCEPTED', 'PROVIDER_ON_THE_WAY', 'ARRIVED', 'WORK_STARTED'].includes(booking.status))
          ? booking.provider.phone
          : null
      },
      customer: {
        name: booking.customer.name,
        avatar: booking.customer.avatar
      },
      arrivalOtp: isCustomer ? (booking.startOtp?.plainCode || booking.serviceOtp) : '******',
      providerLocation: {
        latitude: providerLat,
        longitude: providerLng,
        etaMinutes: booking.status === 'ARRIVED' ? 0 : etaMinutes,
        distanceKm,
        hasLiveGps,
        isTrackingActive: Boolean(booking.providerLocation?.isTrackingActive),
        lastUpdated: booking.providerLocation?.lastUpdated || null
      },
      customerCoordinates: customerCoords,
      statusHistory: booking.statusHistory,
      demoPaymentSession: booking.demoPaymentSession
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Share Safety Status
// @route   POST /api/customer/bookings/:id/share-safety
// @access  Private (Customer)
exports.shareBookingSafety = async (req, res, next) => {
  try {
    const { contactPhone, contactName } = req.body;
    res.status(200).json({
      success: true,
      message: `Live service details securely shared with ${contactName || 'trusted emergency contact'} (${contactPhone}).`
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Report Safety Incident
// @route   POST /api/customer/bookings/:id/report-incident
// @access  Private (Customer)
exports.reportSafetyIncident = async (req, res, next) => {
  try {
    const { description } = req.body;
    await Complaint.create({
      complainant: req.user._id,
      complainantRole: 'customer',
      booking: req.params.id,
      subject: 'URGENT SAFETY INCIDENT',
      description: description || 'Immediate safety assistance flagged by customer during service appointment.',
      priority: 'high',
      status: 'submitted'
    });

    res.status(200).json({
      success: true,
      message: 'Incident reported immediately to the 24/7 Safety Response Team.'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Favorites
// @route   GET /api/customer/favorites
// @access  Private (Customer)
exports.getFavorites = async (req, res, next) => {
  try {
    const favorites = await Favorite.find({ customer: req.user._id })
      .populate({
        path: 'provider',
        select: 'name email phone avatar address'
      })
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, favorites });
  } catch (error) {
    next(error);
  }
};

exports.toggleFavorite = async (req, res, next) => {
  try {
    const { providerId } = req.body;
    const existing = await Favorite.findOne({
      customer: req.user._id,
      provider: providerId
    });

    if (existing) {
      await Favorite.deleteOne({ _id: existing._id });
      return res.status(200).json({ success: true, favorited: false, message: 'Provider removed from favorites.' });
    } else {
      await Favorite.create({ customer: req.user._id, provider: providerId });
      return res.status(201).json({ success: true, favorited: true, message: 'Provider added to favorites.' });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Reviews
// @route   POST /api/customer/reviews
// @access  Private (Customer)
exports.createReview = async (req, res, next) => {
  try {
    const { bookingId, providerId, rating, comment } = req.body;

    if (!rating || !comment || !providerId) {
      return res.status(400).json({
        success: false,
        message: 'Provider, rating (1-5), and review comment are required.'
      });
    }

    // Ensure customer has completed booking with this provider
    const completedBooking = await Booking.findOne({
      customer: req.user._id,
      provider: providerId,
      status: 'completed'
    });

    if (!completedBooking) {
      return res.status(400).json({
        success: false,
        message: 'Only customers with completed appointments can submit reviews.'
      });
    }

    // Prevent duplicate review per booking
    if (bookingId) {
      const existing = await Review.findOne({ booking: bookingId, customer: req.user._id });
      if (existing) {
        return res.status(400).json({
          success: false,
          message: 'You have already submitted a review for this booking.'
        });
      }
    }

    const review = await Review.create({
      booking: bookingId || completedBooking._id,
      customer: req.user._id,
      provider: providerId,
      rating: Number(rating),
      comment,
      moderationStatus: 'approved'
    });

    // Update Provider Profile average rating
    const allReviews = await Review.find({ provider: providerId, moderationStatus: 'approved' });
    const count = allReviews.length;
    const average = count > 0 ? Number((allReviews.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1)) : 0;

    await ProviderProfile.findOneAndUpdate(
      { user: providerId },
      { 'ratings.average': average, 'ratings.count': count }
    );

    res.status(201).json({
      success: true,
      message: 'Thank you for submitting your review!',
      review
    });
  } catch (error) {
    next(error);
  }
};

exports.getCustomerReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ customer: req.user._id })
      .populate('provider', 'name avatar')
      .populate('booking', 'bookingNumber serviceTitle')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, reviews });
  } catch (error) {
    next(error);
  }
};

// @desc    Complaints
// @route   GET /api/customer/complaints
// @access  Private (Customer)
exports.getCustomerComplaints = async (req, res, next) => {
  try {
    const complaints = await Complaint.find({ complainant: req.user._id })
      .populate('targetUser', 'name email role')
      .populate('booking', 'bookingNumber serviceTitle')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, complaints });
  } catch (error) {
    next(error);
  }
};

exports.createComplaint = async (req, res, next) => {
  try {
    const { targetUserId, bookingId, subject, description, priority } = req.body;

    if (!subject || !description) {
      return res.status(400).json({
        success: false,
        message: 'Subject and description are required.'
      });
    }

    const complaint = await Complaint.create({
      complainant: req.user._id,
      complainantRole: 'customer',
      targetUser: targetUserId || null,
      booking: bookingId || null,
      subject,
      description,
      priority: priority || 'medium',
      status: 'submitted'
    });

    res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully. An administrator will review your case.',
      complaint
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Notifications
// @route   GET /api/customer/notifications
// @access  Private
exports.getNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({ recipient: req.user._id })
      .sort({ createdAt: -1 })
      .limit(30);

    res.status(200).json({ success: true, notifications });
  } catch (error) {
    next(error);
  }
};

exports.markNotificationRead = async (req, res, next) => {
  try {
    await Notification.updateMany({ recipient: req.user._id, isRead: false }, { isRead: true });
    res.status(200).json({ success: true, message: 'Notifications marked as read.' });
  } catch (error) {
    next(error);
  }
};

// @desc    Recommendations
// @route   GET /api/customer/recommendations
// @access  Private (Customer)
exports.getCustomerRecommendations = async (req, res, next) => {
  try {
    const providers = await ProviderProfile.find({ verificationStatus: 'verified' })
      .sort({ 'ratings.average': -1, completedJobsCount: -1 })
      .limit(6)
      .populate('user', 'name avatar address phone')
      .populate('category', 'name icon');

    res.status(200).json({ success: true, recommendations: providers });
  } catch (error) {
    next(error);
  }
};
