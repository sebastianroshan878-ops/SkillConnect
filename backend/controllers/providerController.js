const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Booking = require('../models/Booking');
const Service = require('../models/Service');
const Category = require('../models/Category');
const Review = require('../models/Review');
const VerificationDocument = require('../models/VerificationDocument');
const Notification = require('../models/Notification');
const Payment = require('../models/Payment');

// @desc    Provider Dashboard Stats & Overview
// @route   GET /api/provider/dashboard-stats
// @access  Private (Provider only)
exports.getProviderDashboardStats = async (req, res, next) => {
  try {
    const providerId = req.user._id;

    const profile = await ProviderProfile.findOne({ user: providerId }).populate('category');

    // Counts from Booking collection
    const totalJobs = await Booking.countDocuments({ provider: providerId });
    const pendingRequests = await Booking.countDocuments({
      provider: providerId,
      status: 'pending'
    });
    const acceptedJobs = await Booking.countDocuments({
      provider: providerId,
      status: { $in: ['accepted', 'in_progress'] }
    });
    const completedJobs = await Booking.countDocuments({
      provider: providerId,
      status: 'completed'
    });

    // Calculate total earnings from completed bookings
    const completedList = await Booking.find({
      provider: providerId,
      status: 'completed'
    });
    const totalEarnings = completedList.reduce((acc, curr) => acc + (curr.totalAmount || 0), 0);

    // Calculate average rating
    const reviews = await Review.find({ provider: providerId, moderationStatus: 'approved' });
    const averageRating =
      reviews.length > 0
        ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1))
        : 0;

    // Recent requests
    const recentRequests = await Booking.find({ provider: providerId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('customer', 'name email phone avatar address')
      .populate('service', 'title price priceUnit');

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
      .populate('user', 'name email phone avatar address');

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
      skills,
      experienceYears,
      bio,
      hourlyRate,
      startingPrice,
      serviceCharges,
      serviceLocation,
      isAvailable,
      availabilitySchedule
    } = req.body;

    let profile = await ProviderProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Provider profile not found.' });
    }

    if (serviceCategoryName) profile.serviceCategoryName = serviceCategoryName;
    if (category) profile.category = category;
    if (skills) {
      profile.skills = Array.isArray(skills)
        ? skills
        : skills.split(',').map((s) => s.trim()).filter(Boolean);
    }
    if (experienceYears !== undefined) profile.experienceYears = Number(experienceYears);
    if (bio !== undefined) profile.bio = bio;
    if (hourlyRate !== undefined) profile.hourlyRate = Number(hourlyRate);
    if (startingPrice !== undefined) profile.startingPrice = Number(startingPrice);
    if (serviceCharges !== undefined) profile.serviceCharges = serviceCharges;
    if (isAvailable !== undefined) profile.isAvailable = Boolean(isAvailable);
    if (serviceLocation) {
      profile.serviceLocation = {
        ...profile.serviceLocation,
        ...serviceLocation
      };
    }
    if (availabilitySchedule) {
      profile.availabilitySchedule = availabilitySchedule;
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

    if (status && status !== 'all') {
      if (status === 'active') {
        query.status = { $in: ['accepted', 'in_progress'] };
      } else {
        query.status = status;
      }
    }

    const bookings = await Booking.find(query)
      .populate('customer', 'name email phone avatar address')
      .populate('service', 'title price priceUnit durationHours')
      .populate('category', 'name icon')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: bookings.length,
      bookings
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Accept, Reject, or Complete Booking
// @route   PUT /api/provider/bookings/:id/status
// @access  Private (Provider)
exports.updateBookingStatus = async (req, res, next) => {
  try {
    const { status, cancellationReason } = req.body;
    const allowed = ['accepted', 'rejected', 'in_progress', 'completed', 'cancelled'];

    if (!allowed.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking status.'
      });
    }

    // GATING: Provider MUST be verified to accept bookings!
    const profile = await ProviderProfile.findOne({ user: req.user._id });
    if (status === 'accepted' && (!profile || profile.verificationStatus !== 'verified')) {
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

    booking.status = status;
    if (status === 'rejected' || status === 'cancelled') {
      booking.cancellationReason = cancellationReason || `Booking ${status} by provider`;
      booking.cancelledBy = req.user._id;
    }

    if (status === 'completed') {
      booking.completedAt = Date.now();
      booking.paymentStatus = 'paid';

      // Record payment automatically for completed job
      await Payment.create({
        booking: booking._id,
        customer: booking.customer,
        provider: booking.provider,
        amount: booking.totalAmount || 150,
        status: 'successful',
        paymentMethod: booking.paymentMethod || 'cash'
      });
    }

    await booking.save();

    // Notify Customer of status update
    await Notification.create({
      recipient: booking.customer,
      title: `Booking Update: Status is now ${status.toUpperCase()}`,
      message: `Your booking #${booking.bookingNumber} has been updated to ${status}.`,
      type: 'booking',
      link: '/customer/bookings'
    });

    res.status(200).json({
      success: true,
      message: `Booking has been marked as ${status}.`,
      booking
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
    const { title, description, price, priceUnit, durationHours, category, city, district } = req.body;

    if (!title || !price || !category) {
      return res.status(400).json({
        success: false,
        message: 'Title, price, and category are required.'
      });
    }

    const service = await Service.create({
      provider: req.user._id,
      category,
      title,
      description: description || '',
      price: Number(price),
      priceUnit: priceUnit || 'fixed',
      durationHours: Number(durationHours) || 1,
      city: city || req.user.address.city || '',
      district: district || req.user.address.district || '',
      isActive: true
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
    const { title, description } = req.body;
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : req.body.imageUrl;

    if (!imageUrl) {
      return res.status(400).json({
        success: false,
        message: 'Portfolio image is required.'
      });
    }

    const profile = await ProviderProfile.findOne({ user: req.user._id });
    profile.portfolio.push({
      title: title || 'Work Showcase',
      description: description || '',
      imageUrl,
      createdAt: new Date()
    });

    await profile.save();

    res.status(201).json({
      success: true,
      message: 'Portfolio item added.',
      portfolio: profile.portfolio
    });
  } catch (error) {
    next(error);
  }
};

exports.deletePortfolioItem = async (req, res, next) => {
  try {
    const profile = await ProviderProfile.findOne({ user: req.user._id });
    profile.portfolio = profile.portfolio.filter(
      (item) => item._id.toString() !== req.params.itemId
    );

    await profile.save();

    res.status(200).json({
      success: true,
      message: 'Portfolio item deleted.',
      portfolio: profile.portfolio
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

    res.status(200).json({
      success: true,
      totalGross,
      totalPlatformFee,
      totalNetEarnings,
      transactions: payments
    });
  } catch (error) {
    next(error);
  }
};
