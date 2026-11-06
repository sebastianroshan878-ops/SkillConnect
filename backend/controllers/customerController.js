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

// @desc    Customer Dashboard Stats and overview data
// @route   GET /api/customer/dashboard-stats
// @access  Private (Customer only)
exports.getCustomerDashboardStats = async (req, res, next) => {
  try {
    const customerId = req.user._id;

    // Aggregate booking counts
    const totalBookings = await Booking.countDocuments({ customer: customerId });
    const pendingBookings = await Booking.countDocuments({
      customer: customerId,
      status: 'pending'
    });
    const acceptedBookings = await Booking.countDocuments({
      customer: customerId,
      status: { $in: ['accepted', 'in_progress'] }
    });
    const completedBookings = await Booking.countDocuments({
      customer: customerId,
      status: 'completed'
    });

    // Recent booking activity
    const recentBookings = await Booking.find({ customer: customerId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('provider', 'name email phone avatar')
      .populate('service', 'title price priceUnit')
      .populate('category', 'name icon');

    // Recommended service providers (only verified and active ones)
    const recommendedProviders = await ProviderProfile.find({
      verificationStatus: 'verified'
    })
      .sort({ 'ratings.average': -1, createdAt: -1 })
      .limit(4)
      .populate('user', 'name avatar address phone')
      .populate('category', 'name icon');

    res.status(200).json({
      success: true,
      stats: {
        totalBookings,
        pendingBookings,
        acceptedBookings,
        completedBookings
      },
      recentBookings,
      recommendedProviders
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all available services with search & filter
// @route   GET /api/customer/services
// @access  Private (Customer) or Public
exports.getServices = async (req, res, next) => {
  try {
    const { category, search, city, district } = req.query;
    let query = { isActive: true };

    if (category) {
      query.category = category;
    }
    if (city) {
      query.city = new RegExp(city, 'i');
    }
    if (district) {
      query.district = new RegExp(district, 'i');
    }
    if (search) {
      query.$or = [
        { title: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') }
      ];
    }

    const services = await Service.find(query)
      .populate('provider', 'name email avatar phone address')
      .populate('category', 'name icon slug')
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

// @desc    Get customer bookings
// @route   GET /api/customer/bookings
// @access  Private (Customer)
exports.getCustomerBookings = async (req, res, next) => {
  try {
    const { status } = req.query;
    let query = { customer: req.user._id };

    if (status && status !== 'all') {
      query.status = status;
    }

    const bookings = await Booking.find(query)
      .populate('provider', 'name email phone avatar address')
      .populate('service', 'title price priceUnit')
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

// @desc    Create a new booking
// @route   POST /api/customer/bookings
// @access  Private (Customer)
exports.createBooking = async (req, res, next) => {
  try {
    const {
      providerId,
      serviceId,
      categoryId,
      bookingDate,
      timeSlot,
      serviceAddress,
      notes,
      totalAmount
    } = req.body;

    if (!providerId || !bookingDate) {
      return res.status(400).json({
        success: false,
        message: 'Provider and booking date are required.'
      });
    }

    // Verify provider is verified
    const providerProfile = await ProviderProfile.findOne({ user: providerId });
    if (!providerProfile || providerProfile.verificationStatus !== 'verified') {
      return res.status(400).json({
        success: false,
        message: 'Bookings can only be scheduled with verified service providers.'
      });
    }

    let serviceTitle = '';
    let categoryName = '';
    if (serviceId) {
      const s = await Service.findById(serviceId);
      if (s) serviceTitle = s.title;
    }
    if (categoryId) {
      const c = await Category.findById(categoryId);
      if (c) categoryName = c.name;
    }

    const booking = await Booking.create({
      customer: req.user._id,
      provider: providerId,
      service: serviceId || null,
      serviceTitle,
      category: categoryId || null,
      categoryName,
      bookingDate,
      timeSlot: timeSlot || '10:00 AM',
      serviceAddress: serviceAddress || req.user.address,
      notes: notes || '',
      totalAmount: totalAmount || providerProfile.startingPrice || 100,
      status: 'pending',
      paymentStatus: 'pending'
    });

    // Notify Provider
    await Notification.create({
      recipient: providerId,
      title: 'New Booking Request Received',
      message: `${req.user.name} has requested a booking for ${bookingDate}. Please review and respond.`,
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

    // Notify Provider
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

// @desc    Customer Favorites (List and Toggle)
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

    res.status(200).json({
      success: true,
      favorites
    });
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
      return res.status(200).json({
        success: true,
        favorited: false,
        message: 'Provider removed from favorites.'
      });
    } else {
      await Favorite.create({
        customer: req.user._id,
        provider: providerId
      });
      return res.status(201).json({
        success: true,
        favorited: true,
        message: 'Provider added to favorites.'
      });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Create Review for Provider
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

    const review = await Review.create({
      booking: bookingId || null,
      customer: req.user._id,
      provider: providerId,
      rating: Number(rating),
      comment
    });

    // Update Provider Profile average rating
    const allReviews = await Review.find({ provider: providerId, moderationStatus: 'approved' });
    const count = allReviews.length;
    const average = count > 0 ? (allReviews.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1) : 0;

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

// @desc    Get Customer Reviews
// @route   GET /api/customer/reviews
// @access  Private (Customer)
exports.getCustomerReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ customer: req.user._id })
      .populate('provider', 'name avatar')
      .populate('booking', 'bookingNumber serviceTitle')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      reviews
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Customer Complaints (Submit and List)
// @route   GET /api/customer/complaints
// @access  Private (Customer)
exports.getCustomerComplaints = async (req, res, next) => {
  try {
    const complaints = await Complaint.find({ complainant: req.user._id })
      .populate('targetUser', 'name email role')
      .populate('booking', 'bookingNumber serviceTitle')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      complaints
    });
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

    res.status(200).json({
      success: true,
      notifications
    });
  } catch (error) {
    next(error);
  }
};

exports.markNotificationRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { isRead: true }
    );
    res.status(200).json({ success: true, message: 'Notifications marked as read.' });
  } catch (error) {
    next(error);
  }
};
