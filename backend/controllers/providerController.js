const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Booking = require('../models/Booking');
const Service = require('../models/Service');
const Category = require('../models/Category');
const Review = require('../models/Review');
const VerificationDocument = require('../models/VerificationDocument');
const Notification = require('../models/Notification');
const Payment = require('../models/Payment');
const Document = require('../models/Document');
const VerificationRequest = require('../models/VerificationRequest');
const Settlement = require('../models/Settlement');
const cashfreeService = require('../services/cashfreeService');
const { resolveCoordinates } = require('../utils/geoUtils');
const {
  SECURE_DOCS_DIR,
  ensureSecureDocsDir,
  generateSignedDocumentToken,
  generateSafeFilename,
  calculateSha256,
  verifySignedDocumentToken
} = require('../utils/secureDocumentUtils');
const uploadMiddleware = require('../middleware/uploadMiddleware');
const { persistFileToMongo, getFileBuffer } = require('../utils/fileStorageHelper');
const { haversineDistance } = require('../utils/geoUtils');
const {
  PENDING_STATUSES,
  ACTIVE_STATUSES,
  COMPLETED_STATUSES,
  PRE_OTP_STATUSES,
  buildBookingStatusQuery
} = require('../utils/bookingStatus');
const {
  getKycConfigurationStatus,
  verifyIdentityDocument,
  maskIdentityNumber
} = require('../services/kycVerificationService');
const { analyzeResume } = require('../services/resumeVerificationService');
const { processLiveSelfie } = require('../services/liveSelfieService');

// @desc    Provider Dashboard Stats & Overview
// @route   GET /api/provider/dashboard-stats
// @access  Private (Provider only)
exports.getProviderDashboardStats = async (req, res, next) => {
  try {
    const providerId = req.user._id;

    const profile = await ProviderProfile.findOne({ user: providerId }).populate('category');

    // Counts from Booking collection (canonical + legacy statuses)
    const totalJobs = await Booking.countDocuments({ provider: providerId });
    const pendingRequests = await Booking.countDocuments({
      provider: providerId,
      status: { $in: PENDING_STATUSES }
    });
    const acceptedJobs = await Booking.countDocuments({
      provider: providerId,
      status: { $in: ACTIVE_STATUSES }
    });
    const completedJobs = await Booking.countDocuments({
      provider: providerId,
      status: { $in: COMPLETED_STATUSES }
    });

    // Calculate total earnings from completed/settled bookings
    const completedList = await Booking.find({
      provider: providerId,
      status: { $in: COMPLETED_STATUSES }
    }).lean();
    const totalEarnings = completedList.reduce((acc, curr) => acc + (curr.providerAmount || curr.totalAmount || 0), 0);

    // Calculate average rating
    const reviews = await Review.find({ provider: providerId, moderationStatus: 'approved' }).lean();
    const averageRating =
      reviews.length > 0
        ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1))
        : 0;

    // Recent requests (strip arrival OTP so provider must obtain it directly from customer)
    const recentRequests = await Booking.find({ provider: providerId })
      .select('-serviceOtp -startOtp.plainCode')
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('customer', 'name email phone avatar address')
      .populate('service', 'title price priceUnit')
      .lean();

    res.status(200).json({
      success: true,
      verificationStatus: profile ? profile.verificationStatus : 'pending',
      rejectionReason: profile ? profile.rejectionReason : '',
      isAvailable: profile ? profile.isAvailable : true,
      stats: {
        totalJobs,
        pendingRequests,
        acceptedJobs,
        completedJobs,
        totalEarnings,
        averageRating,
        reviewCount: reviews.length
      },
      recentRequests,
      profile
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get & Update Provider Profile
// @route   GET /api/provider/profile
// @access  Private (Provider)
exports.getProviderProfile = async (req, res, next) => {
  try {
    const profile = await ProviderProfile.findOne({ user: req.user._id })
      .populate('category')
      .populate('user', 'name username email phone avatar address profileType');

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Provider profile not found.' });
    }

    const documents = await VerificationDocument.find({ provider: req.user._id });

    res.status(200).json({
      success: true,
      profile,
      documents
    });
  } catch (error) {
    next(error);
  }
};

exports.updateProviderProfile = async (req, res, next) => {
  try {
    const {
      serviceCategoryName,
      category,
      customCategory,
      skills,
      experienceYears,
      experienceDescription,
      bio,
      hourlyRate,
      averageRate,
      minServiceCharge,
      maxServiceCharge,
      pricingUnit,
      serviceCharges,
      estimatedDuration,
      serviceLocation,
      profileType,
      isAvailable,
      availabilitySchedule
    } = req.body;

    let profile = await ProviderProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Provider profile not found.' });
    }

    // Handle Category & Custom Category
    if (customCategory && customCategory.trim()) {
      const cleanCustom = customCategory.trim();
      let customCat = await Category.findOne({
        name: new RegExp('^' + cleanCustom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i')
      });
      if (!customCat) {
        customCat = await Category.create({
          name: cleanCustom,
          icon: 'Wrench',
          description: 'Custom community service category',
          industryGroup: 'Other Services',
          suggestedBy: req.user._id,
          isActive: true,
          isApproved: true
        });
      }
      profile.category = customCat._id;
      profile.serviceCategoryName = customCat.name;
      profile.isCustomCategory = true;
      profile.customCategoryName = customCat.name;
    } else if (category) {
      profile.category = category;
      const catObj = await Category.findById(category);
      if (catObj) {
        profile.serviceCategoryName = catObj.name;
        profile.isCustomCategory = false;
        profile.customCategoryName = '';
      }
    } else if (serviceCategoryName && serviceCategoryName.toLowerCase() !== 'other') {
      profile.serviceCategoryName = serviceCategoryName;
      const catObj = await Category.findOne({
        $or: [
          { name: new RegExp('^' + serviceCategoryName.trim() + '$', 'i') },
          { slug: serviceCategoryName.toLowerCase().trim() }
        ]
      });
      if (catObj) profile.category = catObj._id;
    }

    if (skills) {
      let parsed = [];
      if (Array.isArray(skills)) parsed = skills;
      else parsed = skills.split(',').map((s) => s.trim()).filter(Boolean);

      const uniqueSkills = [];
      const seen = new Set();
      for (const sk of parsed) {
        const lower = String(sk).trim().toLowerCase();
        if (lower && !seen.has(lower)) {
          seen.add(lower);
          uniqueSkills.push(String(sk).trim());
        }
      }
      profile.skills = uniqueSkills;
    }

    if (experienceYears !== undefined) profile.experienceYears = Number(experienceYears);
    if (experienceDescription !== undefined) profile.experienceDescription = experienceDescription;
    if (bio !== undefined) profile.bio = bio;

    const avgRateNum = averageRate !== undefined ? Number(averageRate) : hourlyRate !== undefined ? Number(hourlyRate) : profile.averageRate;
    profile.averageRate = avgRateNum;
    profile.hourlyRate = avgRateNum;

    if (minServiceCharge !== undefined) profile.minServiceCharge = Number(minServiceCharge);
    if (maxServiceCharge !== undefined) profile.maxServiceCharge = Number(maxServiceCharge);
    if (pricingUnit) profile.pricingUnit = pricingUnit;

    const pUnit = pricingUnit || profile.pricingUnit || 'Per Hour';
    const minCharge = profile.minServiceCharge || 0;
    const maxCharge = profile.maxServiceCharge || 0;
    profile.serviceCharges =
      serviceCharges ||
      (minCharge > 0
        ? `₹${minCharge}${maxCharge ? ' - ₹' + maxCharge : ''} ${pUnit}`
        : avgRateNum > 0
        ? `₹${avgRateNum} ${pUnit}`
        : 'Competitive Rates');

    if (estimatedDuration) profile.estimatedDuration = estimatedDuration;
    if (profileType) {
      profile.profileType = profileType;
      await User.findByIdAndUpdate(req.user._id, { profileType });
    }

    if (isAvailable !== undefined) profile.isAvailable = Boolean(isAvailable);
    if (serviceLocation) {
      if (!profile.serviceLocation) {
        profile.serviceLocation = {
          address: '',
          city: '',
          district: '',
          state: 'Kerala',
          postalCode: '',
          location: { type: 'Point', coordinates: [75.6027, 11.9866] }
        };
      }
      if (serviceLocation.address !== undefined) profile.serviceLocation.address = serviceLocation.address;
      if (serviceLocation.city !== undefined) profile.serviceLocation.city = serviceLocation.city;
      if (serviceLocation.district !== undefined) profile.serviceLocation.district = serviceLocation.district;
      if (serviceLocation.state !== undefined) profile.serviceLocation.state = serviceLocation.state;
      if (serviceLocation.postalCode !== undefined) profile.serviceLocation.postalCode = serviceLocation.postalCode;

      const city = serviceLocation.city || profile.serviceLocation.city || '';
      const district = serviceLocation.district || profile.serviceLocation.district || '';
      const state = serviceLocation.state || profile.serviceLocation.state || 'Kerala';

      if (city || district || state) {
        const coords = await resolveCoordinates({ city, district, state });
        profile.serviceLocation.location = {
          type: 'Point',
          coordinates: coords || (profile.serviceLocation.location?.coordinates?.length ? profile.serviceLocation.location.coordinates : [75.6027, 11.9866])
        };
      }
    }
    if (availabilitySchedule) {
      profile.availabilitySchedule = availabilitySchedule;
    }

    if (req.body.privacySettings !== undefined) {
      profile.privacySettings = {
        ...profile.privacySettings,
        ...req.body.privacySettings
      };
    }
    if (req.body.showPhoneToClients !== undefined) {
      if (!profile.privacySettings) profile.privacySettings = {};
      profile.privacySettings.showPhoneToClients = Boolean(req.body.showPhoneToClients);
      profile.showPhoneToClients = Boolean(req.body.showPhoneToClients);
    }

    await profile.save();

    res.status(200).json({
      success: true,
      message: 'Provider profile updated successfully.',
      profile
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Provider Bookings (Pending, Active, Completed)
// @route   GET /api/provider/bookings
// @access  Private (Provider)
exports.getProviderBookings = async (req, res, next) => {
  try {
    const { status } = req.query;
    let query = { provider: req.user._id };

    const statusCondition = buildBookingStatusQuery(status);
    if (statusCondition) {
      query.status = statusCondition;
    }

    const bookings = await Booking.find(query)
      .select('-serviceOtp -startOtp.plainCode')
      .populate('customer', 'name email phone avatar address')
      .populate('service', 'title price priceUnit durationHours')
      .populate('category', 'name icon')
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      count: bookings.length,
      bookings
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Accept, Reject, On The Way, Arrived, Work Started, Work Completed
// @route   PUT /api/provider/bookings/:id/status
// @access  Private (Provider)
exports.updateBookingStatus = async (req, res, next) => {
  try {
    const { status, cancellationReason, latitude, longitude, etaMinutes } = req.body;
    const allowed = [
      'REQUESTED',
      'ACCEPTED',
      'REJECTED',
      'PROVIDER_ON_THE_WAY',
      'ARRIVED',
      'OTP_VERIFIED',
      'WORK_STARTED',
      'WORK_COMPLETED',
      'CUSTOMER_CONFIRMED',
      'PAYMENT_PENDING',
      'PAYMENT_SUCCESSFUL',
      'COMPLETED',
      'CANCELLED',
      'accepted',
      'rejected',
      'in_progress',
      'completed',
      'cancelled'
    ];

    if (!allowed.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking status.'
      });
    }

    // GATING: Provider MUST be verified to accept bookings!
    const profile = await ProviderProfile.findOne({ user: req.user._id });
    if ((status === 'ACCEPTED' || status === 'accepted') && (!profile || profile.verificationStatus !== 'verified')) {
      return res.status(403).json({
        success: false,
        verificationStatus: profile ? profile.verificationStatus : 'pending',
        message:
          'Your account is not verified. Pending or rejected providers are not allowed to accept customer bookings until approved by an administrator.'
      });
    }

    const booking = await Booking.findOne({
      _id: req.params.id,
      provider: req.user._id
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found.'
      });
    }

    const normalizedStatus = status === 'accepted' ? 'ACCEPTED'
      : status === 'rejected' ? 'REJECTED'
      : status === 'in_progress' ? 'WORK_STARTED'
      : status === 'completed' ? 'COMPLETED'
      : status === 'cancelled' ? 'CANCELLED'
      : status;

    // Enforce Uber-style OTP security gate: Provider CANNOT start or complete work without verified arrival OTP
    if (['WORK_STARTED', 'WORK_COMPLETED', 'COMPLETED'].includes(normalizedStatus) && !booking.isServiceOtpVerified) {
      return res.status(400).json({
        success: false,
        requiresOtpVerification: true,
        message: 'OTP verification required! Enter the customer\'s 6-digit arrival verification code before starting or completing work.'
      });
    }

    booking.status = normalizedStatus;

    if (normalizedStatus === 'ACCEPTED') {
      if (!booking.serviceOtp) {
        booking.serviceOtp = String(Math.floor(100000 + Math.random() * 900000));
      }
      if (!booking.startOtp || !booking.startOtp.plainCode) {
        booking.startOtp = {
          plainCode: booking.serviceOtp,
          codeHash: booking.serviceOtp,
          attempts: 0,
          maxAttempts: 5,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          isVerified: false
        };
      }
      booking.statusHistory.push({
        status: 'ACCEPTED',
        changedBy: req.user._id,
        note: 'Booking accepted by service provider.',
        timestamp: new Date()
      });
    } else if (normalizedStatus === 'PROVIDER_ON_THE_WAY') {
      const hasValidLatLng = latitude !== undefined && longitude !== undefined && !isNaN(Number(latitude)) && !isNaN(Number(longitude));
      const profileCoords = profile?.serviceLocation?.location?.coordinates;
      const lat = hasValidLatLng
        ? Number(latitude)
        : (booking.providerLocation?.latitude ?? (profileCoords?.length === 2 ? profileCoords[1] : null));
      const lng = hasValidLatLng
        ? Number(longitude)
        : (booking.providerLocation?.longitude ?? (profileCoords?.length === 2 ? profileCoords[0] : null));

      let calculatedEta = Number(etaMinutes) || null;
      const custCoords = booking.routeDetails?.pickupCoords;
      if (!calculatedEta && lat && lng && custCoords?.length === 2) {
        const distKm = haversineDistance(lat, lng, custCoords[1], custCoords[0]);
        if (distKm !== null) {
          calculatedEta = Math.max(1, Math.round((distKm / 28) * 60));
        }
      }

      booking.providerLocation = {
        latitude: lat,
        longitude: lng,
        etaMinutes: calculatedEta || 0,
        heading: 0,
        isTrackingActive: true,
        lastUpdated: new Date()
      };
      booking.statusHistory.push({
        status: 'PROVIDER_ON_THE_WAY',
        changedBy: req.user._id,
        note: calculatedEta
          ? `Provider is on the way. Live GPS active (ETA: ~${calculatedEta} mins).`
          : 'Provider is on the way. Live GPS tracking activated.',
        timestamp: new Date()
      });
    } else if (normalizedStatus === 'ARRIVED') {
      booking.providerLocation.etaMinutes = 0;
      booking.providerLocation.lastUpdated = new Date();
      booking.statusHistory.push({
        status: 'ARRIVED',
        changedBy: req.user._id,
        note: 'Provider has arrived at customer service address. Awaiting arrival OTP verification.',
        timestamp: new Date()
      });
    } else if (normalizedStatus === 'WORK_STARTED') {
      booking.providerLocation.isTrackingActive = false;
      booking.statusHistory.push({
        status: 'WORK_STARTED',
        changedBy: req.user._id,
        note: 'Service work is currently in progress.',
        timestamp: new Date()
      });
    } else if (normalizedStatus === 'WORK_COMPLETED') {
      booking.providerLocation.isTrackingActive = false;
      booking.statusHistory.push({
        status: 'WORK_COMPLETED',
        changedBy: req.user._id,
        note: 'Provider marked work as finished. Awaiting customer confirmation and demo payment.',
        timestamp: new Date()
      });
    } else if (normalizedStatus === 'REJECTED' || normalizedStatus === 'CANCELLED') {
      booking.cancellationReason = cancellationReason || `Booking ${normalizedStatus} by provider`;
      booking.cancelledBy = req.user._id;
      booking.providerLocation.isTrackingActive = false;
      booking.statusHistory.push({
        status: normalizedStatus,
        changedBy: req.user._id,
        note: booking.cancellationReason,
        timestamp: new Date()
      });
    } else if (normalizedStatus === 'COMPLETED') {
      booking.completedAt = Date.now();
      booking.paymentStatus = 'paid';
      booking.providerLocation.isTrackingActive = false;
      booking.statusHistory.push({
        status: 'COMPLETED',
        changedBy: req.user._id,
        note: 'Service marked as completed.',
        timestamp: new Date()
      });
    }

    await booking.save();

    // Notify Customer of status update
    let notificationMsg = `Your booking #${booking.bookingNumber} has been updated to ${normalizedStatus}.`;
    if (normalizedStatus === 'ACCEPTED') {
      notificationMsg = `Your booking #${booking.bookingNumber} is ACCEPTED! Your arrival service code is: ${booking.serviceOtp}. Please share this with the professional upon arrival.`;
    } else if (normalizedStatus === 'PROVIDER_ON_THE_WAY') {
      notificationMsg = `Your service provider is on the way! Live tracking is now active. Estimated arrival: ~${booking.providerLocation?.etaMinutes || 15} minutes.`;
    } else if (normalizedStatus === 'ARRIVED') {
      notificationMsg = `Your service provider has arrived! Please give them your 6-digit code (${booking.serviceOtp}) to start work.`;
    } else if (normalizedStatus === 'WORK_COMPLETED') {
      notificationMsg = `Your service provider has completed the work for #${booking.bookingNumber}! Please inspect and confirm completion.`;
    }

    await Notification.create({
      recipient: booking.customer,
      title: `Booking Update: ${normalizedStatus.replace(/_/g, ' ')}`,
      message: notificationMsg,
      type: 'booking',
      link: '/customer/bookings'
    });

    res.status(200).json({
      success: true,
      message: `Booking has been marked as ${normalizedStatus}.`,
      booking
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update live provider GPS location & calculate real Haversine ETA
// @route   PUT /api/provider/bookings/:id/location
// @access  Private (Provider)
exports.updateProviderLocation = async (req, res, next) => {
  try {
    const { latitude, longitude, etaMinutes, heading } = req.body;
    const lat = Number(latitude);
    const lng = Number(longitude);

    if (latitude === undefined || longitude === undefined || isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({ success: false, message: 'Valid latitude and longitude are required.' });
    }

    const booking = await Booking.findOne({
      _id: req.params.id,
      provider: req.user._id
    }).populate('customer', 'address location');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    if (['COMPLETED', 'CANCELLED', 'REJECTED', 'WORK_COMPLETED'].includes(booking.status)) {
      booking.providerLocation.isTrackingActive = false;
      await booking.save();
      return res.status(200).json({
        success: true,
        message: 'Tracking automatically stopped as booking is finished.',
        providerLocation: booking.providerLocation
      });
    }

    // Calculate real distance and ETA using Haversine formula against customer coordinates
    let customerCoords = null;
    if (booking.routeDetails?.pickupCoords?.length === 2) {
      customerCoords = booking.routeDetails.pickupCoords;
    } else if (booking.customer?.location?.coordinates?.length === 2) {
      customerCoords = booking.customer.location.coordinates;
    } else if (booking.customer?.address?.location?.coordinates?.length === 2) {
      customerCoords = booking.customer.address.location.coordinates;
    }

    let distanceKm = null;
    let computedEta = etaMinutes !== undefined && !isNaN(Number(etaMinutes)) ? Number(etaMinutes) : null;
    if (customerCoords && customerCoords.length === 2 && (customerCoords[0] !== 0 || customerCoords[1] !== 0)) {
      distanceKm = haversineDistance(lat, lng, customerCoords[1], customerCoords[0]);
      if (distanceKm !== null && computedEta === null) {
        // Real travel estimate at ~28 km/h average urban speed
        computedEta = distanceKm <= 0.1 ? 0 : Math.max(1, Math.round((distanceKm / 28) * 60));
      }
    }

    booking.providerLocation = {
      latitude: lat,
      longitude: lng,
      etaMinutes: computedEta !== null ? computedEta : (booking.providerLocation?.etaMinutes || 0),
      heading: Number(heading) || 0,
      isTrackingActive: true,
      lastUpdated: new Date()
    };

    await booking.save();

    res.status(200).json({
      success: true,
      message: 'Provider location updated.',
      distanceKm,
      providerLocation: booking.providerLocation
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Provider Services (List, Create, Update, Delete)
// @route   GET /api/provider/services
// @access  Private (Provider)
exports.getProviderServices = async (req, res, next) => {
  try {
    const services = await Service.find({ provider: req.user._id })
      .populate('category', 'name icon')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: services.length,
      services
    });
  } catch (error) {
    next(error);
  }
};

exports.createProviderService = async (req, res, next) => {
  try {
    const {
      title,
      description,
      price,
      priceUnit,
      durationHours,
      category,
      city,
      district,
      locality,
      state,
      pinCode,
      serviceRadiusKm
    } = req.body;

    if (!title || !price || !category) {
      return res.status(400).json({
        success: false,
        message: 'Title, price, and category are required.'
      });
    }

    // Require verified status before publishing services to marketplace
    const profile = await ProviderProfile.findOne({ user: req.user._id });
    if (!profile || profile.verificationStatus !== 'verified') {
      return res.status(403).json({
        success: false,
        verificationStatus: profile ? profile.verificationStatus : 'not_started',
        message: `Only verified service providers can publish services. Your account verification status is currently '${profile ? profile.verificationStatus : 'not_started'}'. Please complete your identity and resume verification first.`
      });
    }

    const targetLocality = locality || '';
    const targetCity = city || req.user.address?.city || '';
    const targetDistrict = district || req.user.address?.district || '';
    const targetState = state || req.user.address?.state || 'Kerala';

    const coords = await resolveCoordinates({
      locality: targetLocality,
      city: targetCity,
      district: targetDistrict,
      state: targetState
    });

    const service = await Service.create({
      provider: req.user._id,
      category,
      title,
      description: description || '',
      price: Number(price),
      priceUnit: priceUnit || 'fixed',
      durationHours: Number(durationHours) || 1,
      city: targetCity,
      district: targetDistrict,
      locality: targetLocality,
      state: targetState,
      pinCode: pinCode || req.user.address?.postalCode || '',
      location: {
        type: 'Point',
        coordinates: coords || [75.6027, 11.9866]
      },
      serviceRadiusKm: Number(serviceRadiusKm) || 25,
      isActive: true,
      moderationStatus: 'approved'
    });

    res.status(201).json({
      success: true,
      message: 'Service created successfully.',
      service
    });
  } catch (error) {
    next(error);
  }
};

exports.updateProviderService = async (req, res, next) => {
  try {
    const service = await Service.findOne({
      _id: req.params.id,
      provider: req.user._id
    });

    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found.' });
    }

    const { title, description, price, priceUnit, durationHours, category, isActive } = req.body;

    if (title) service.title = title;
    if (description !== undefined) service.description = description;
    if (price !== undefined) service.price = Number(price);
    if (priceUnit) service.priceUnit = priceUnit;
    if (durationHours !== undefined) service.durationHours = Number(durationHours);
    if (category) service.category = category;
    if (isActive !== undefined) service.isActive = Boolean(isActive);

    await service.save();

    res.status(200).json({
      success: true,
      message: 'Service updated successfully.',
      service
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteProviderService = async (req, res, next) => {
  try {
    const service = await Service.findOneAndDelete({
      _id: req.params.id,
      provider: req.user._id
    });

    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Service deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Portfolio Management
// @route   POST /api/provider/portfolio
// @access  Private (Provider)
exports.addPortfolioItem = async (req, res, next) => {
  try {
    const { title, description, projectDate, clientName, type } = req.body;
    const fileUrl = req.file ? `/uploads/${req.file.filename}` : (req.body.url || req.body.imageUrl);
    if (req.file) {
      await persistFileToMongo({ file: req.file, owner: req.user._id, category: 'portfolio', isPrivate: false });
    }

    if (!fileUrl) {
      return res.status(400).json({
        success: false,
        message: 'Portfolio media (photo or video) is required.'
      });
    }

    const detectedType = type || (req.file && req.file.mimetype && req.file.mimetype.startsWith('video') ? 'video' : 'image');

    const profile = await ProviderProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Provider profile not found.' });
    }

    profile.portfolio.push({
      title: title || 'Work Showcase',
      description: description || '',
      imageUrl: fileUrl,
      url: fileUrl,
      type: detectedType,
      projectDate: projectDate || '',
      clientName: clientName || '',
      createdAt: new Date()
    });

    await profile.save();

    res.status(201).json({
      success: true,
      message: 'Portfolio item added successfully.',
      portfolio: profile.portfolio
    });
  } catch (error) {
    next(error);
  }
};

exports.deletePortfolioItem = async (req, res, next) => {
  try {
    const profile = await ProviderProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Provider profile not found.' });
    }
    profile.portfolio = profile.portfolio.filter(
      (item) => item._id.toString() !== req.params.itemId
    );

    await profile.save();

    res.status(200).json({
      success: true,
      message: 'Portfolio item deleted successfully.',
      portfolio: profile.portfolio
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Portfolio Item
// @route   PUT /api/provider/portfolio/:itemId
// @access  Private (Provider)
exports.updatePortfolioItem = async (req, res, next) => {
  try {
    const { title, description, projectDate, clientName, type } = req.body;
    const profile = await ProviderProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Provider profile not found.' });
    }
    const item = profile.portfolio.id(req.params.itemId);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Portfolio item not found.' });
    }
    if (title !== undefined) item.title = title;
    if (description !== undefined) item.description = description;
    if (projectDate !== undefined) item.projectDate = projectDate;
    if (clientName !== undefined) item.clientName = clientName;
    if (type !== undefined) item.type = type;

    if (req.file) {
      item.imageUrl = `/uploads/${req.file.filename}`;
      item.url = `/uploads/${req.file.filename}`;
    }

    await profile.save();

    res.status(200).json({
      success: true,
      message: 'Portfolio item updated successfully.',
      portfolio: profile.portfolio
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload / Replace Provider Resume
// @route   POST /api/provider/resume
// @access  Private (Provider)
exports.uploadResume = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please select a resume file (PDF or DOC/DOCX).' });
    }
    const profile = await ProviderProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Provider profile not found.' });
    }

    const rUrl = `/uploads/${req.file.filename}`;
    const baseUploadsDir = uploadMiddleware.uploadsDir || path.join(__dirname, '..', 'uploads');
    const filePath = req.file.path || path.join(baseUploadsDir, req.file.filename);
    let fileBuf = null;
    let fHash = '';
    try {
      if (fs.existsSync(filePath)) {
        fileBuf = fs.readFileSync(filePath);
        fHash = crypto.createHash('sha256').update(fileBuf).digest('hex');
      } else {
        fHash = crypto.createHash('sha256').update(req.file.filename).digest('hex');
      }
    } catch (e) {
      fHash = crypto.createHash('sha256').update(req.file.filename).digest('hex');
    }

    await persistFileToMongo({
      file: req.file,
      buffer: fileBuf,
      owner: req.user._id,
      category: 'resume',
      isPrivate: true
    });

    const resumeDoc = await Document.create({
      owner: req.user._id,
      documentType: 'resume',
      title: (req.file.originalname || 'Resume').replace(/\.[^/.]+$/, ''),
      originalFilename: req.file.originalname || req.file.filename,
      storageFilename: req.file.filename,
      storagePath: filePath,
      mimeType: req.file.mimetype || 'application/pdf',
      fileSize: req.file.size || 1024,
      fileHash: fHash,
      ...(fileBuf ? { fileData: fileBuf } : {}),
      magicBytesValidated: true,
      isPrivate: true,
      status: 'pending_review'
    });

    profile.resume = resumeDoc._id;
    profile.resumeDocument = {
      url: rUrl,
      filename: req.file.filename,
      originalName: req.file.originalname,
      fileType: req.file.mimetype,
      fileSize: req.file.size,
      uploadedAt: new Date(),
      status: 'uploaded'
    };

    await profile.save();

    res.status(200).json({
      success: true,
      message: 'Resume uploaded successfully.',
      resumeDocument: profile.resumeDocument
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Download / View Provider's Own Resume
// @route   GET /api/provider/resume/download
// @access  Private (Provider)
exports.downloadResume = async (req, res, next) => {
  try {
    const profile = await ProviderProfile.findOne({ user: req.user._id });
    if (!profile || (!profile.resumeDocument?.filename && !profile.resume)) {
      return res.status(404).json({ success: false, message: 'No resume found for this profile.' });
    }
    const filename = profile.resumeDocument?.filename;
    const baseUploadsDir = uploadMiddleware.uploadsDir || path.join(__dirname, '..', 'uploads');
    const filePath = filename ? path.join(baseUploadsDir, filename) : '';
    if (filePath && fs.existsSync(filePath)) {
      return res.download(filePath, profile.resumeDocument.originalName || 'resume.pdf');
    }

    // Fallback to Document.fileData or MongoDB StoredFile
    if (profile.resume) {
      const docWithData = await Document.findById(profile.resume).select('+fileData');
      if (docWithData && docWithData.fileData) {
        res.setHeader('Content-Type', docWithData.mimeType || 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${docWithData.originalFilename || 'resume.pdf'}"`);
        return res.send(docWithData.fileData);
      }
    }
    const stored = await getFileBuffer(filename, [
      filename ? path.join(__dirname, '..', 'uploads', filename) : ''
    ]);
    if (stored && stored.buffer) {
      res.setHeader('Content-Type', stored.mimeType || 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${profile.resumeDocument?.originalName || 'resume.pdf'}"`);
      return res.send(stored.buffer);
    }

    return res.status(404).json({ success: false, message: 'Resume file not found in storage.' });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove Provider Resume
// @route   DELETE /api/provider/resume
// @access  Private (Provider)
exports.deleteResume = async (req, res, next) => {
  try {
    const profile = await ProviderProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Provider profile not found.' });
    }
    profile.resume = undefined;
    profile.resumeDocument = {
      url: '',
      filename: '',
      originalName: '',
      fileType: '',
      fileSize: 0,
      status: 'not_uploaded'
    };
    await profile.save();

    res.status(200).json({
      success: true,
      message: 'Resume removed successfully.'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload / Replace Government ID Documents
// @route   POST /api/provider/government-id
// @access  Private (Provider)
exports.uploadGovernmentId = async (req, res, next) => {
  try {
    const { idType, idNumber, dpdpConsentGiven } = req.body;
    const profile = await ProviderProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Provider profile not found.' });
    }

    let frontUrl = profile.governmentId?.frontUrl || '';
    let backUrl = profile.governmentId?.backUrl || '';

    if (req.files) {
      if (req.files.front && req.files.front[0]) {
        frontUrl = `/uploads/${req.files.front[0].filename}`;
        await persistFileToMongo({ file: req.files.front[0], owner: req.user._id, category: 'govt_id', isPrivate: true });
      }
      if (req.files.back && req.files.back[0]) {
        backUrl = `/uploads/${req.files.back[0].filename}`;
        await persistFileToMongo({ file: req.files.back[0], owner: req.user._id, category: 'govt_id', isPrivate: true });
      }
    }

    if (!frontUrl && !req.file && (!req.files || !req.files.front)) {
      return res.status(400).json({ success: false, message: 'Front side of Government ID is required.' });
    }

    let maskedId = profile.governmentId?.idNumberMasked || '';
    if (idNumber && idNumber.trim()) {
      maskedId = maskIdentityNumber(idNumber.trim());
    }

    profile.governmentId = {
      idType: idType || profile.governmentId?.idType || 'Aadhaar Card',
      idNumberMasked: maskedId,
      frontUrl,
      backUrl,
      status: 'Pending',
      rejectionReason: '',
      submittedAt: new Date(),
      dpdpConsentGiven: dpdpConsentGiven === true || dpdpConsentGiven === 'true',
      dpdpConsentTimestamp: new Date()
    };

    await profile.save();

    // Create VerificationDocument records
    if (req.files?.front?.[0]) {
      await VerificationDocument.create({
        provider: req.user._id,
        documentType: 'id_proof',
        documentName: `${idType || 'Government ID'} (Front)`,
        documentUrl: frontUrl,
        status: 'pending'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Government ID submitted for verification.',
      governmentId: profile.governmentId
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add Custom Category with Duplicate Prevention
// @route   POST /api/provider/custom-category
// @access  Private (Provider)
exports.createCustomCategory = async (req, res, next) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Category name is required.' });
    }
    const cleanName = name.trim();
    // Check if category already exists (case-insensitive)
    let category = await Category.findOne({
      name: new RegExp('^' + cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i')
    });

    if (category) {
      return res.status(200).json({
        success: true,
        message: 'Category already exists; selected existing category.',
        category,
        isExisting: true
      });
    }

    category = await Category.create({
      name: cleanName,
      icon: 'Wrench',
      description: 'Custom community service category',
      industryGroup: 'Other Services',
      suggestedBy: req.user._id,
      isActive: true,
      isApproved: true
    });

    res.status(201).json({
      success: true,
      message: 'Custom category created successfully.',
      category,
      isExisting: false
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload Verification Document
// @route   POST /api/provider/verification-documents
// @access  Private (Provider)
exports.uploadVerificationDoc = async (req, res, next) => {
  try {
    const { documentType, documentName } = req.body;
    const documentUrl = req.file ? `/uploads/${req.file.filename}` : '';
    if (req.file) {
      await persistFileToMongo({ file: req.file, owner: req.user._id, category: documentType || 'verification', isPrivate: true });
    }

    if (!documentUrl) {
      return res.status(400).json({
        success: false,
        message: 'Please attach a document file.'
      });
    }

    const doc = await VerificationDocument.create({
      provider: req.user._id,
      documentType: documentType || 'id_proof',
      documentName: documentName || (req.file ? req.file.originalname : 'Document'),
      documentUrl,
      status: 'pending'
    });

    // Reset status to pending if previously rejected
    await ProviderProfile.findOneAndUpdate(
      { user: req.user._id, verificationStatus: 'rejected' },
      { verificationStatus: 'pending', rejectionReason: '' }
    );

    res.status(201).json({
      success: true,
      message: 'Document uploaded for verification.',
      document: doc
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Provider Earnings & Payouts
// @route   GET /api/provider/earnings
// @access  Private (Provider)
exports.getProviderEarnings = async (req, res, next) => {
  try {
    const payments = await Payment.find({
      provider: req.user._id,
      status: 'successful'
    })
      .populate('booking', 'bookingNumber serviceTitle completedAt')
      .populate('customer', 'name email')
      .sort({ createdAt: -1 });

    const totalGross = payments.reduce((acc, p) => acc + p.amount, 0);
    const totalPlatformFee = payments.reduce((acc, p) => acc + (p.platformFee || 0), 0);
    const totalNetEarnings = payments.reduce((acc, p) => acc + (p.providerPayout || p.amount), 0);

    const completedJobsCount = await Booking.countDocuments({
      provider: req.user._id,
      status: 'completed'
    });

    const pendingSettlements = await Settlement.find({
      provider: req.user._id,
      status: 'pending'
    });
    const pendingSettlementAmount = pendingSettlements.reduce(
      (acc, s) => acc + (s.netAmount || s.amount || 0),
      0
    );

    const profile = await ProviderProfile.findOne({ user: req.user._id });

    res.status(200).json({
      success: true,
      totalGross,
      totalPlatformFee,
      totalNetEarnings,
      completedJobsCount,
      pendingSettlementAmount,
      payoutDetails: profile?.payoutDetails || {
        accountHolderName: req.user.name,
        accountNumberMasked: '',
        ifsc: '',
        bankName: '',
        upiId: '',
        vendorId: `CF_VND_${req.user._id.toString().slice(-8)}`,
        vendorStatus: 'active',
        settlementMode: 'upi'
      },
      transactions: payments
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Provider Bank & UPI Settlement Payout Details
// @route   GET /api/provider/payout-details
// @access  Private (Provider)
exports.getProviderPayoutDetails = async (req, res, next) => {
  try {
    const profile = await ProviderProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Provider profile not found.' });
    }

    const defaultVendorId = `CF_VND_${req.user._id.toString().slice(-8)}`;

    res.status(200).json({
      success: true,
      payoutDetails: profile.payoutDetails || {
        accountHolderName: req.user.name,
        accountNumberMasked: '',
        ifsc: '',
        bankName: '',
        upiId: '',
        vendorId: defaultVendorId,
        vendorStatus: 'unregistered',
        settlementMode: 'upi'
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Provider Bank Account / UPI Details for Easy Split
// @route   PUT /api/provider/payout-details
// @access  Private (Provider)
exports.updateProviderPayoutDetails = async (req, res, next) => {
  try {
    const {
      accountHolderName,
      accountNumber,
      ifsc,
      bankName,
      upiId,
      settlementMode = 'upi'
    } = req.body;

    const profile = await ProviderProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Provider profile not found.' });
    }

    if (!profile.payoutDetails) {
      profile.payoutDetails = {};
    }

    if (accountHolderName) profile.payoutDetails.accountHolderName = accountHolderName;
    if (accountNumber) {
      profile.payoutDetails.accountNumber = accountNumber;
      profile.payoutDetails.accountNumberMasked = `••••••••${accountNumber.slice(-4)}`;
    }
    if (ifsc) profile.payoutDetails.ifsc = ifsc.toUpperCase();
    if (bankName) profile.payoutDetails.bankName = bankName;
    if (upiId) profile.payoutDetails.upiId = upiId;
    if (settlementMode) profile.payoutDetails.settlementMode = settlementMode;

    const vendorId = `CF_VND_${req.user._id.toString().slice(-8)}`;
    profile.payoutDetails.vendorId = vendorId;
    profile.payoutDetails.vendorStatus = 'active';
    profile.payoutDetails.updatedAt = new Date();

    await profile.save();

    // Call service adapter to simulate / register vendor in Cashfree Easy Split
    await cashfreeService.registerVendor({
      providerId: req.user._id,
      name: accountHolderName || req.user.name,
      email: req.user.email,
      phone: req.user.phone || '',
      bankDetails: {
        accountNumber,
        accountHolderName: accountHolderName || req.user.name,
        ifsc
      },
      upiId
    });

    res.status(200).json({
      success: true,
      message: 'Settlement payout details updated successfully. Ready for Cashfree Easy Split payouts.',
      payoutDetails: profile.payoutDetails
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify Arrival / Service OTP Code provided by Customer
// @route   POST /api/provider/bookings/:id/verify-service-otp
// @access  Private (Provider)
exports.verifyServiceOtp = async (req, res, next) => {
  try {
    const rawOtp = req.body.otp || req.body.serviceOtp || req.body.code;
    const otp = rawOtp ? String(rawOtp).trim() : '';
    if (!otp || otp.length !== 6) {
      return res.status(400).json({ success: false, message: 'Please provide a valid 6-digit customer verification code.' });
    }

    const booking = await Booking.findOne({
      _id: req.params.id,
      provider: req.user._id
    });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found or not assigned to your account.' });
    }

    if (booking.isServiceOtpVerified || booking.status === 'WORK_STARTED' || booking.status === 'OTP_VERIFIED') {
      return res.status(400).json({ success: false, message: 'Customer arrival code is already verified for this booking.' });
    }

    if (!PRE_OTP_STATUSES.includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: `OTP cannot be verified while booking is in '${booking.status}' status. Accept the booking first.`
      });
    }

    if (booking.startOtp?.expiresAt && new Date(booking.startOtp.expiresAt) < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Verification OTP has expired. Please contact support or recreate the booking.'
      });
    }

    // Initialize attempts tracking
    if (!booking.startOtp) {
      booking.startOtp = { attempts: 0, maxAttempts: 5, isVerified: false };
    }
    const maxAttempts = booking.startOtp.maxAttempts || 5;
    if ((booking.startOtp.attempts || 0) >= maxAttempts) {
      return res.status(429).json({
        success: false,
        message: 'Maximum OTP verification attempts (5) reached. Please contact customer support.'
      });
    }

    const validCode = String(booking.serviceOtp || booking.startOtp?.plainCode || '').trim();

    if (!validCode || validCode !== otp) {
      booking.startOtp.attempts = (booking.startOtp.attempts || 0) + 1;
      await booking.save();
      const remaining = Math.max(0, maxAttempts - booking.startOtp.attempts);
      return res.status(400).json({
        success: false,
        attemptsRemaining: remaining,
        message: `Invalid service verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
      });
    }

    // Success - reset attempts and advance status
    booking.startOtp.attempts = 0;
    booking.startOtp.isVerified = true;
    booking.startOtp.verifiedAt = new Date();
    booking.isServiceOtpVerified = true;
    booking.serviceOtpVerifiedAt = new Date();
    booking.status = 'WORK_STARTED';

    booking.statusHistory.push({
      status: 'OTP_VERIFIED',
      changedBy: req.user._id,
      note: 'Customer verified arrival OTP. Authenticated on-site.',
      timestamp: new Date()
    });
    booking.statusHistory.push({
      status: 'WORK_STARTED',
      changedBy: req.user._id,
      note: 'Job started and officially in progress.',
      timestamp: new Date()
    });

    await booking.save();

    // Notify Customer
    await Notification.create({
      recipient: booking.customer,
      title: 'Service Started (Arrival Code Verified)',
      message: `${req.user.name} has verified your arrival code and started the service.`,
      type: 'booking',
      link: '/customer/bookings'
    });

    res.status(200).json({
      success: true,
      message: 'Arrival code verified successfully! Service work has started.',
      status: 'WORK_STARTED',
      booking
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Complete Job with Customer's Completion OTP Code
// @route   POST /api/provider/bookings/:id/complete-with-otp
// @access  Private (Provider)
exports.completeWithOtp = async (req, res, next) => {
  try {
    const otp = req.body.otp || req.body.completionOtp || req.body.code;
    if (!otp) {
      return res.status(400).json({ success: false, message: 'Please provide the customer completion code.' });
    }

    const booking = await Booking.findOne({
      _id: req.params.id,
      provider: req.user._id
    });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    if (booking.status === 'completed') {
      return res.status(400).json({ success: false, message: 'This booking is already marked as completed.' });
    }

    if (String(booking.completionOtp).trim() !== String(otp).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid completion verification code. The customer can find this code in their booking details.'
      });
    }

    booking.status = 'completed';
    booking.isCompletionOtpVerified = true;
    booking.completionOtpVerifiedAt = new Date();
    booking.completedAt = new Date();
    booking.paymentStatus = 'paid';
    booking.statusHistory.push({
      status: 'completed',
      changedBy: req.user._id,
      note: 'Job completed and verified via customer completion code.',
      timestamp: new Date()
    });

    await booking.save();

    // Create payment transaction
    await Payment.create({
      booking: booking._id,
      customer: booking.customer,
      provider: booking.provider,
      amount: booking.totalAmount || 150,
      status: 'successful',
      paymentMethod: booking.paymentMethod || 'cash'
    });

    // Notify Customer
    await Notification.create({
      recipient: booking.customer,
      title: 'Job Completed! Please rate your experience',
      message: `Your service #${booking.bookingNumber} is completed. Please take a moment to leave a review.`,
      type: 'booking',
      link: '/customer/reviews'
    });

    res.status(200).json({
      success: true,
      message: 'Job completed and verified with completion code!',
      booking
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Dedicated Completed Jobs History for Provider
// @route   GET /api/provider/completed-jobs
// @access  Private (Provider)
exports.getCompletedJobs = async (req, res, next) => {
  try {
    const providerId = req.user._id;

    const completedBookings = await Booking.find({
      provider: providerId,
      status: 'completed'
    })
      .populate('customer', 'name avatar address')
      .populate('service', 'title price priceUnit')
      .populate('category', 'name icon')
      .sort({ completedAt: -1, updatedAt: -1 })
      .lean();

    // Fetch reviews for these bookings
    const bookingIds = completedBookings.map((b) => b._id);
    const reviews = await Review.find({ booking: { $in: bookingIds } }).lean();
    const reviewMap = new Map();
    reviews.forEach((r) => reviewMap.set(String(r.booking), r));

    const totalEarnings = completedBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);

    const formattedJobs = completedBookings.map((job) => {
      const review = reviewMap.get(String(job._id));
      return {
        _id: job._id,
        bookingNumber: job.bookingNumber,
        serviceTitle: job.serviceTitle || job.service?.title || 'Service Delivery',
        categoryName: job.categoryName || job.category?.name || 'General',
        bookingDate: job.bookingDate,
        completedAt: job.completedAt || job.updatedAt,
        totalAmount: job.totalAmount || 0,
        paymentStatus: job.paymentStatus || 'paid',
        paymentMethod: job.paymentMethod || 'cash',
        customer: {
          name: job.customer?.name || 'Customer',
          avatar: job.customer?.avatar || '',
          city: job.customer?.address?.city || job.serviceAddress?.city || 'Local'
        },
        review: review
          ? {
              rating: review.rating,
              comment: review.comment,
              createdAt: review.createdAt
            }
          : null
      };
    });

    res.status(200).json({
      success: true,
      count: formattedJobs.length,
      totalEarnings,
      completedJobs: formattedJobs
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Provider suggests a new category or skill
// @route   POST /api/provider/suggest-category
// @access  Private (Provider)
exports.suggestCategory = async (req, res, next) => {
  try {
    const { name, industryGroup, description } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Please provide a category name.' });
    }

    const category = await Category.create({
      name: name.trim(),
      industryGroup: industryGroup || 'Other',
      description: description || '',
      suggestedBy: req.user._id,
      isApproved: false, // Requires admin approval
      isActive: false
    });

    res.status(201).json({
      success: true,
      message: 'Category suggestion submitted! Administrators will review it.',
      category
    });
  } catch (error) {
    next(error);
  }
};

// ==================== ADVANCED IDENTITY & RESUME VERIFICATION SYSTEM ====================

/**
 * @desc    Get complete Provider Verification Center overview, status across all 5 stages,
 *          and KYC provider configuration status.
 * @route   GET /api/provider/verification-center
 * @access  Private (Provider only)
 */
exports.getProviderVerificationCenter = async (req, res, next) => {
  try {
    const profile = await ProviderProfile.findOne({ user: req.user._id })
      .populate('category', 'name icon slug')
      .populate('user', 'name email phone avatar address');

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Provider profile not found.' });
    }

    const kycConfig = getKycConfigurationStatus();

    // Generate short-lived HMAC signed URL for resume inspection
    let signedResumeUrl = null;
    if (profile.resume) {
      signedResumeUrl = `/api/documents/${profile.resume}/view?token=${generateSignedDocumentToken(profile.resume, req.user._id, 3600)}`;
    }

    // Generate short-lived HMAC signed URL for selfie preview
    let signedSelfieUrl = null;
    if (profile.liveSelfieVerification?.storageFilename) {
      signedSelfieUrl = `/api/provider/selfie-preview?token=${generateSignedDocumentToken(req.user._id, req.user._id, 3600)}`;
    }

    // Determine completion flags
    const stage1Complete = Boolean(profile.user?.name && profile.category);
    const stage2Complete = ['resume_verified', 'resume_uploaded', 'resume_under_review'].includes(
      profile.resumeVerification?.status
    );
    const stage3Complete = profile.identityVerification?.status === 'verified';
    const stage4Complete = ['verified', 'inconsistent'].includes(
      profile.liveSelfieVerification?.status
    );
    const stage5Complete = profile.verificationStatus === 'verified';

    res.status(200).json({
      success: true,
      verificationStatus: profile.verificationStatus || 'not_started',
      rejectionReason: profile.rejectionReason || '',
      additionalInfoRequested: profile.additionalInfoRequested || '',
      verifiedAt: profile.verifiedAt,
      identityVerification: profile.identityVerification || {},
      resumeVerification: profile.resumeVerification || {},
      liveSelfieVerification: profile.liveSelfieVerification || {},
      consistencyReview: profile.consistencyReview || {},
      stages: {
        stage1: {
          name: 'Basic Registration Details',
          isComplete: stage1Complete,
          details: { name: profile.user?.name, category: profile.serviceCategoryName }
        },
        stage2: {
          name: 'Resume Security & Qualification Upload',
          isComplete: stage2Complete,
          status: profile.resumeVerification?.status || 'not_uploaded',
          completenessScore: profile.resumeVerification?.completenessScore || 0,
          detectedSkills: profile.resumeVerification?.detectedSkills || [],
          experienceYears: profile.resumeVerification?.experienceYears || 0,
          education: profile.resumeVerification?.education || [],
          viewUrl: signedResumeUrl
        },
        stage3: {
          name: 'Authorized Identity Verification (UIDAI / KYC)',
          isComplete: stage3Complete,
          status: profile.identityVerification?.status || 'not_started',
          maskedIdNumber: profile.identityVerification?.maskedIdNumber || '',
          idType: profile.identityVerification?.idType || 'none',
          provider: profile.identityVerification?.provider || 'cashfree',
          referenceId: profile.identityVerification?.referenceId || '',
          verifiedName: profile.identityVerification?.verifiedName || ''
        },
        stage4: {
          name: 'Live Device Camera Selfie',
          isComplete: stage4Complete,
          status: profile.liveSelfieVerification?.status || 'not_started',
          livenessScore: profile.liveSelfieVerification?.livenessScore || 0,
          faceMatchConfidence: profile.liveSelfieVerification?.faceMatchConfidence || 0,
          viewUrl: signedSelfieUrl
        },
        stage5: {
          name: 'Consistency & Administrative Review',
          isComplete: stage5Complete,
          overallConsistencyScore: profile.consistencyReview?.overallConsistencyScore || 0,
          automatedRecommendation: profile.consistencyReview?.automatedRecommendation || 'PENDING_REVIEW'
        }
      },
      kycConfig
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Upload, scan, parse, and analyze Service Provider resume (PDF & DOCX)
 * @route   POST /api/provider/upload-resume
 * @access  Private (Provider only)
 */
exports.uploadProviderResume = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please attach a resume file.' });
    }

    const fileBuffer = req.file.buffer;
    const mimeType = req.file.mimetype;
    const originalFilename = req.file.originalname;

    const profile = await ProviderProfile.findOne({ user: req.user._id }).populate('category');
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Provider profile not found.' });
    }

    // Run deep resume security scan and content extraction
    const analysis = await analyzeResume({
      fileBuffer,
      mimeType,
      originalFilename,
      applicantName: req.user.name,
      verifiedKycName: profile.identityVerification?.verifiedName || req.user.name,
      providerCategory: profile.serviceCategoryName
    });

    if (!analysis.isValid) {
      return res.status(400).json({
        success: false,
        message: analysis.failureReason || 'Resume validation failed.'
      });
    }

    // Save document to secure private storage
    const fileHash = calculateSha256(fileBuffer);
    const safeFilename = generateSafeFilename(originalFilename);
    const docsDir = ensureSecureDocsDir ? ensureSecureDocsDir() : SECURE_DOCS_DIR;
    const destinationPath = path.join(docsDir, safeFilename);

    fs.writeFileSync(destinationPath, fileBuffer);

    await persistFileToMongo({
      buffer: fileBuffer,
      filename: safeFilename,
      originalName: originalFilename,
      mimeType,
      owner: req.user._id,
      category: 'resume',
      isPrivate: true
    });

    // Create or update Document record
    const document = await Document.create({
      owner: req.user._id,
      documentType: 'resume',
      title: originalFilename.replace(/\.[^/.]+$/, ''),
      originalFilename,
      storageFilename: safeFilename,
      storagePath: destinationPath,
      mimeType,
      fileSize: fileBuffer.length,
      fileHash,
      fileData: fileBuffer,
      magicBytesValidated: true,
      isPrivate: true,
      status: analysis.status === 'resume_verified' ? 'verified' : 'under_manual_review',
      aiVerificationReport: {
        analyzedAt: new Date(),
        extractedTextLength: analysis.textLength,
        detectedName: analysis.extractedName,
        nameMatchScore: analysis.nameMatchScore,
        nameMatchStatus: analysis.nameMatchScore >= 60 ? 'matched' : 'partial',
        extractedSkills: analysis.detectedSkills,
        detectedSections: ['Skills', 'Experience', 'Education'],
        confidenceScore: analysis.completenessScore,
        recommendation:
          analysis.status === 'resume_verified'
            ? 'LOW_RISK_MANUAL_REVIEW_RECOMMENDED'
            : 'REQUIRES_ADDITIONAL_DOCUMENTS'
      }
    });

    // Update ProviderProfile
    profile.resume = document._id;
    if (!profile.documents) profile.documents = [];
    if (!profile.documents.includes(document._id)) {
      profile.documents.push(document._id);
    }

    profile.resumeVerification = {
      documentId: document._id,
      status: analysis.status,
      uploadedAt: new Date(),
      extractedName: analysis.extractedName,
      nameMatchScore: analysis.nameMatchScore,
      detectedSkills: analysis.detectedSkills,
      experienceYears: analysis.experienceYears || profile.experienceYears,
      education: analysis.education,
      integrityPassed: true,
      malwareScanPassed: true,
      completenessScore: analysis.completenessScore,
      reviewNotes: analysis.reviewNotes
    };

    // If skills extracted and profile has few, append them
    if (analysis.detectedSkills.length > 0) {
      const mergedSkills = Array.from(new Set([...(profile.skills || []), ...analysis.detectedSkills]));
      profile.skills = mergedSkills;
    }

    if (profile.verificationStatus === 'not_started' || profile.verificationStatus === 'not_submitted') {
      profile.verificationStatus = 'resume_under_review';
    }

    await profile.save();

    // Upsert VerificationRequest
    let verReq = await VerificationRequest.findOne({ provider: req.user._id });
    if (!verReq) {
      verReq = new VerificationRequest({
        provider: req.user._id,
        status: 'resume_under_review',
        documents: [document._id],
        resumeReviewStatus: analysis.status,
        overallConfidenceScore: analysis.completenessScore
      });
    } else {
      if (!verReq.documents.includes(document._id)) {
        verReq.documents.push(document._id);
      }
      verReq.resumeReviewStatus = analysis.status;
      verReq.status = 'resume_under_review';
    }
    await verReq.save();

    const signedUrl = `/api/documents/${document._id}/view?token=${generateSignedDocumentToken(document._id, req.user._id, 3600)}`;

    res.status(200).json({
      success: true,
      message: 'Resume uploaded, scanned, and analyzed successfully.',
      resumeVerification: profile.resumeVerification,
      viewUrl: signedUrl
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Execute authorized Indian Identity Verification (UIDAI / DigiLocker / Cashfree / Surepass)
 * @route   POST /api/provider/verify-identity
 * @access  Private (Provider only)
 */
exports.verifyProviderIdentity = async (req, res, next) => {
  try {
    const { idType = 'pan', idNumber, consentGiven } = req.body;

    if (!consentGiven) {
      return res.status(400).json({
        success: false,
        message: 'Applicant consent is required under Indian DPDP Act 2023 before initiating identity verification.'
      });
    }

    if (!idNumber || !idNumber.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid document identification number.'
      });
    }

    const profile = await ProviderProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Provider profile not found.' });
    }

    const verificationResult = await verifyIdentityDocument({
      user: req.user,
      idType,
      idNumber: idNumber.trim(),
      applicantName: req.user.name,
      consentGiven: Boolean(consentGiven),
      clientIp: req.ip || req.headers['x-forwarded-for'] || '127.0.0.1',
      userAgent: req.headers['user-agent']
    });

    // Update ProviderProfile identity verification record
    profile.identityVerification = {
      provider: verificationResult.provider || 'cashfree',
      referenceId: verificationResult.referenceId || '',
      idType,
      maskedIdNumber: verificationResult.maskedIdNumber || maskIdentityNumber(idNumber, idType),
      verifiedName: verificationResult.verifiedName || req.user.name,
      nameMatchScore: verificationResult.nameMatchScore || 85,
      status: verificationResult.status || 'failed',
      consentGiven: true,
      consentTimestamp: verificationResult.consentTimestamp || new Date(),
      consentIp: verificationResult.consentIp || req.ip || '127.0.0.1',
      verifiedAt: verificationResult.status === 'verified' ? new Date() : undefined,
      failureReason: verificationResult.failureReason || '',
      rawProviderResponseSanitized: verificationResult.rawSanitized || {}
    };

    if (verificationResult.status === 'verified') {
      profile.verificationBadges.identityVerified = true;
      if (profile.verificationStatus === 'not_started' || profile.verificationStatus === 'identity_in_progress') {
        profile.verificationStatus = 'pending';
      }
    } else {
      profile.verificationStatus = 'additional_info_required';
    }

    await profile.save();

    // Update VerificationRequest
    let verReq = await VerificationRequest.findOne({ provider: req.user._id });
    if (verReq) {
      verReq.identityReference = verificationResult.referenceId || '';
      verReq.idType = idType;
      verReq.maskedIdNumber = profile.identityVerification.maskedIdNumber;
      verReq.identityStatus = verificationResult.status;
      await verReq.save();
    }

    if (!verificationResult.success) {
      return res.status(400).json({
        success: false,
        message: verificationResult.failureReason || 'Identity verification could not be completed.',
        identityVerification: profile.identityVerification,
        missingCredentials: verificationResult.missingCredentials
      });
    }

    res.status(200).json({
      success: true,
      message: 'Identity verification completed successfully through authorized KYC provider.',
      identityVerification: profile.identityVerification
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Submit fresh live camera selfie with device camera verification
 * @route   POST /api/provider/submit-selfie
 * @access  Private (Provider only)
 */
exports.submitProviderLiveSelfie = async (req, res, next) => {
  try {
    const { imagePayload } = req.body;
    let fileBuffer = null;

    if (req.file) {
      fileBuffer = req.file.buffer;
    } else if (imagePayload) {
      fileBuffer = imagePayload;
    }

    if (!fileBuffer) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a live camera selfie photograph.'
      });
    }

    const profile = await ProviderProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Provider profile not found.' });
    }

    const selfieResult = await processLiveSelfie({
      userId: req.user._id,
      imagePayload: fileBuffer,
      identityProfile: profile.identityVerification,
      resumeData: profile.resumeVerification
    });

    if (!selfieResult.success) {
      return res.status(400).json({
        success: false,
        message: selfieResult.reason || 'Selfie verification failed.'
      });
    }

    // Update ProviderProfile
    profile.liveSelfieVerification = {
      status: selfieResult.status,
      submittedAt: new Date(),
      livenessScore: selfieResult.livenessScore,
      faceMatchConfidence: selfieResult.faceMatchConfidence,
      reviewNotes: selfieResult.notes || '',
      capturedViaCamera: true,
      temporarySelfieStored: true,
      storageFilename: selfieResult.storageFilename
    };

    // Update Consistency Review
    profile.consistencyReview = {
      overallConsistencyScore: Math.round(
        (selfieResult.faceMatchConfidence +
          (profile.resumeVerification?.nameMatchScore || 80) +
          (profile.identityVerification?.nameMatchScore || 85)) /
          3
      ),
      photoConsistencySignal: selfieResult.consistencySignal,
      nameConsistencySignal:
        profile.resumeVerification?.nameMatchScore >= 60 ? 'match' : 'fuzzy_match',
      skillConsistencySignal: 'aligned',
      automatedRecommendation: selfieResult.manualReviewRequired
        ? 'MANUAL_REVIEW_REQUIRED'
        : 'RECOMMENDED_FOR_APPROVAL',
      manualReviewRequired: selfieResult.manualReviewRequired,
      reviewNotes: 'Automated signals calculated. Forwarded for administrative review.'
    };

    await profile.save();

    // Update VerificationRequest
    let verReq = await VerificationRequest.findOne({ provider: req.user._id });
    if (verReq) {
      verReq.selfieStatus = selfieResult.status;
      verReq.consistencyScore = profile.consistencyReview.overallConsistencyScore;
      await verReq.save();
    }

    const signedSelfieUrl = `/api/provider/selfie-preview?token=${generateSignedDocumentToken(req.user._id, req.user._id, 3600)}`;

    res.status(200).json({
      success: true,
      message: 'Live selfie captured and consistency verified.',
      liveSelfieVerification: profile.liveSelfieVerification,
      consistencyReview: profile.consistencyReview,
      viewUrl: signedSelfieUrl
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Finalize and submit complete verification package for administrative review
 * @route   POST /api/provider/submit-verification
 * @access  Private (Provider only)
 */
exports.finalizeVerificationSubmission = async (req, res, next) => {
  try {
    const profile = await ProviderProfile.findOne({ user: req.user._id })
      .populate('category')
      .populate('user', 'name email');

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Provider profile not found.' });
    }

    // Verify minimum required stages
    if (!profile.resume) {
      return res.status(400).json({
        success: false,
        message: 'Mandatory verification check missing: Please upload your professional resume.'
      });
    }

    if (profile.identityVerification?.status !== 'verified') {
      return res.status(400).json({
        success: false,
        message: 'Mandatory verification check missing: Please complete authorized identity verification.'
      });
    }

    if (!profile.liveSelfieVerification?.storageFilename) {
      return res.status(400).json({
        success: false,
        message: 'Mandatory verification check missing: Please submit your live camera selfie.'
      });
    }

    profile.verificationStatus = 'pending';
    profile.rejectionReason = '';
    profile.additionalInfoRequested = '';
    await profile.save();

    // Upsert VerificationRequest
    let verReq = await VerificationRequest.findOne({ provider: req.user._id });
    if (!verReq) {
      verReq = new VerificationRequest({
        provider: req.user._id,
        status: 'pending',
        documents: profile.documents || [],
        identityReference: profile.identityVerification.referenceId,
        idType: profile.identityVerification.idType,
        maskedIdNumber: profile.identityVerification.maskedIdNumber,
        identityStatus: 'verified',
        resumeReviewStatus: profile.resumeVerification?.status || 'resume_under_review',
        selfieStatus: profile.liveSelfieVerification?.status || 'verified',
        consistencyScore: profile.consistencyReview?.overallConsistencyScore || 85
      });
    } else {
      verReq.status = 'pending';
      verReq.identityReference = profile.identityVerification.referenceId;
      verReq.idType = profile.identityVerification.idType;
      verReq.maskedIdNumber = profile.identityVerification.maskedIdNumber;
      verReq.identityStatus = 'verified';
      verReq.resumeReviewStatus = profile.resumeVerification?.status || 'resume_under_review';
      verReq.selfieStatus = profile.liveSelfieVerification?.status || 'verified';
      verReq.consistencyScore = profile.consistencyReview?.overallConsistencyScore || 85;
    }
    await verReq.save();

    // Send Notification to Admins
    const admins = await User.find({ role: 'admin' });
    for (const adm of admins) {
      await Notification.create({
        recipient: adm._id,
        title: 'New Provider Verification Package Submitted',
        message: `Provider ${req.user.name} (${req.user.email}) has submitted all credentials for review.`,
        type: 'verification',
        link: '/admin/verifications'
      });
    }

    res.status(200).json({
      success: true,
      message: 'All verification credentials submitted successfully. Your profile is now under administrative review.',
      verificationStatus: 'pending'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Stream private live selfie securely via HMAC signed URL
 * @route   GET /api/provider/selfie-preview
 * @access  Private / Authorized HMAC signed token
 */
exports.getProviderSelfiePreview = async (req, res, next) => {
  try {
    const { token, providerId } = req.query;
    const targetUserId = providerId || (req.user && req.user._id);

    if (!targetUserId) {
      return res.status(401).json({ success: false, message: 'Unauthorized access to private selfie.' });
    }

    // Verify signed token if present
    if (token) {
      const isValid = verifySignedDocumentToken(token, targetUserId);
      if (!isValid && (!req.user || (req.user.role !== 'admin' && String(req.user._id) !== String(targetUserId)))) {
        return res.status(403).json({ success: false, message: 'Invalid or expired secure signed token.' });
      }
    } else if (!req.user || (req.user.role !== 'admin' && String(req.user._id) !== String(targetUserId))) {
      return res.status(403).json({ success: false, message: 'Unauthorized access to private photograph.' });
    }

    const profile = await ProviderProfile.findOne({ user: targetUserId });
    if (!profile || !profile.liveSelfieVerification?.storageFilename) {
      return res.status(404).json({ success: false, message: 'Selfie not found.' });
    }

    const docsDir = ensureSecureDocsDir ? ensureSecureDocsDir() : SECURE_DOCS_DIR;
    const filePath = path.join(docsDir, profile.liveSelfieVerification.storageFilename);
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');

    if (fs.existsSync(filePath)) {
      const readStream = fs.createReadStream(filePath);
      return readStream.pipe(res);
    }

    const stored = await getFileBuffer(profile.liveSelfieVerification.storageFilename, []);
    if (stored && stored.buffer) {
      return res.send(stored.buffer);
    }

    return res.status(404).json({ success: false, message: 'Selfie file not found in secure storage.' });
  } catch (error) {
    next(error);
  }
};


