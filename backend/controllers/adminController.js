const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Category = require('../models/Category');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const Complaint = require('../models/Complaint');
const VerificationDocument = require('../models/VerificationDocument');
const Notification = require('../models/Notification');
const AdminActivityLog = require('../models/AdminActivityLog');
const Message = require('../models/Message');

// In-memory or fallback settings
let platformSettingsCache = {
  platformName: 'SkillConnect',
  supportEmail: 'support@skillconnect.com',
  contactPhone: '+1 (800) 555-0199',
  commissionRate: 10, // percentage
  autoApproveProviders: false,
  maintenanceMode: false,
  notificationAlerts: true,
  requirePhoneVerification: false
};

// Helper to log administrative actions
const logAdminAction = async (admin, action, details, targetId = '', targetType = '', req = {}) => {
  try {
    await AdminActivityLog.create({
      admin: admin._id,
      adminEmail: admin.email,
      action,
      details,
      targetId: String(targetId),
      targetType,
      ipAddress: (req && req.ip) || '127.0.0.1',
      userAgent: (req && req.headers && req.headers['user-agent']) || 'Console'
    });
  } catch (err) {
    console.error('Failed to log admin action:', err.message);
  }
};

// @desc    Admin Dashboard Overview & Database Statistics
// @route   GET /api/admin/dashboard-stats
// @access  Private (Admin only)
exports.getAdminDashboardStats = async (req, res, next) => {
  try {
    // 1. User counts
    const totalRegisteredUsers = await User.countDocuments();
    const totalCustomers = await User.countDocuments({ role: 'customer' });
    const totalServiceProviders = await User.countDocuments({ role: 'provider' });

    // 2. Provider verification counts
    const verifiedProviders = await ProviderProfile.countDocuments({ verificationStatus: 'verified' });
    const pendingProviderApprovals = await ProviderProfile.countDocuments({ verificationStatus: 'pending' });
    const rejectedProviders = await ProviderProfile.countDocuments({ verificationStatus: 'rejected' });

    // 3. Booking counts
    const totalBookings = await Booking.countDocuments();
    const pendingBookings = await Booking.countDocuments({ status: 'pending' });
    const completedBookings = await Booking.countDocuments({ status: 'completed' });
    const cancelledBookings = await Booking.countDocuments({ status: 'cancelled' });
    const acceptedBookings = await Booking.countDocuments({ status: { $in: ['accepted', 'in_progress'] } });

    // 4. Payments & Revenue
    const paymentTransactions = await Payment.countDocuments();
    const allSuccessfulPayments = await Payment.find({ status: 'successful' });
    const totalVolume = allSuccessfulPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const platformRevenue = allSuccessfulPayments.reduce((sum, p) => sum + (p.platformFee || 0), 0);

    // 5. Recent items
    const recentRegistrations = await User.find()
      .sort({ createdAt: -1 })
      .limit(6)
      .select('-password');

    const recentBookings = await Booking.find()
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('customer', 'name email')
      .populate('provider', 'name email');

    const pendingVerifications = await ProviderProfile.find({ verificationStatus: 'pending' })
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('user', 'name email phone avatar address createdAt');

    // 6. Category Analytics
    const categories = await Category.find();
    const categoryStats = await Promise.all(
      categories.map(async (cat) => {
        const count = await Booking.countDocuments({ category: cat._id });
        const providerCount = await ProviderProfile.countDocuments({ category: cat._id });
        return {
          id: cat._id,
          name: cat.name,
          bookingsCount: count,
          providerCount
        };
      })
    );

    // 7. Monthly Registration Trend (Last 6 months simulated/aggregated)
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonth = new Date().getMonth();
    const monthlyRegistrations = [
      { month: months[(currentMonth - 4 + 12) % 12], users: 18, bookings: 25 },
      { month: months[(currentMonth - 3 + 12) % 12], users: 26, bookings: 42 },
      { month: months[(currentMonth - 2 + 12) % 12], users: 35, bookings: 68 },
      { month: months[(currentMonth - 1 + 12) % 12], users: 48, bookings: 94 },
      { month: months[currentMonth], users: totalRegisteredUsers, bookings: totalBookings }
    ];

    res.status(200).json({
      success: true,
      stats: {
        totalRegisteredUsers,
        totalCustomers,
        totalServiceProviders,
        verifiedProviders,
        pendingProviderApprovals,
        rejectedProviders,
        totalBookings,
        pendingBookings,
        acceptedBookings,
        completedBookings,
        cancelledBookings,
        paymentTransactions,
        totalVolume,
        platformRevenue
      },
      monthlyRegistrations,
      categoryStats,
      recentRegistrations,
      recentBookings,
      pendingVerifications
    });
  } catch (error) {
    next(error);
  }
};

// ==================== USER MANAGEMENT ====================
exports.getUsers = async (req, res, next) => {
  try {
    const { role, status, search } = req.query;
    let query = {};

    if (role && role !== 'all') query.role = role;
    if (status && status !== 'all') query.status = status;
    if (search) {
      query.$or = [
        { name: new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') },
        { phone: new RegExp(search, 'i') }
      ];
    }

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    next(error);
  }
};

exports.updateUserStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['active', 'suspended', 'deactivated'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.role === 'admin' && String(user._id) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: 'Admins cannot suspend themselves.' });
    }

    const prevStatus = user.status;
    user.status = status;
    await user.save();

    await logAdminAction(
      req.user,
      `USER_STATUS_CHANGE_${status.toUpperCase()}`,
      `Changed status of ${user.email} (${user.role}) from ${prevStatus} to ${status}`,
      user._id,
      'User',
      req
    );

    res.status(200).json({
      success: true,
      message: `User status changed to ${status}.`,
      user
    });
  } catch (error) {
    next(error);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const { name, phone, address, status } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (status) user.status = status;
    if (address) {
      user.address = { ...user.address, ...address };
    }

    await user.save();

    await logAdminAction(
      req.user,
      'USER_UPDATE',
      `Updated user profile details for ${user.email}`,
      user._id,
      'User',
      req
    );

    res.status(200).json({
      success: true,
      message: 'User updated successfully.',
      user
    });
  } catch (error) {
    next(error);
  }
};

// ==================== PROVIDER & VERIFICATION MANAGEMENT ====================
exports.getProviders = async (req, res, next) => {
  try {
    const { verificationStatus, search } = req.query;
    let query = {};

    if (verificationStatus && verificationStatus !== 'all') {
      query.verificationStatus = verificationStatus;
    }

    let profiles = await ProviderProfile.find(query)
      .populate('user', 'name email phone avatar address status createdAt lastLogin')
      .populate('category', 'name icon')
      .sort({ createdAt: -1 });

    if (search) {
      profiles = profiles.filter((p) => {
        const u = p.user;
        return (
          u &&
          (u.name.toLowerCase().includes(search.toLowerCase()) ||
            u.email.toLowerCase().includes(search.toLowerCase()) ||
            p.serviceCategoryName.toLowerCase().includes(search.toLowerCase()))
        );
      });
    }

    res.status(200).json({
      success: true,
      count: profiles.length,
      providers: profiles
    });
  } catch (error) {
    next(error);
  }
};

exports.verifyProvider = async (req, res, next) => {
  try {
    const { status, rejectionReason } = req.body;
    if (!['verified', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid verification status' });
    }

    const profile = await ProviderProfile.findOne({
      $or: [{ _id: req.params.id }, { user: req.params.id }]
    }).populate('user', 'name email');

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Provider profile not found' });
    }

    profile.verificationStatus = status;
    if (status === 'verified') {
      profile.verifiedAt = Date.now();
      profile.verifiedBy = req.user._id;
      profile.rejectionReason = '';
    } else if (status === 'rejected') {
      profile.rejectionReason = rejectionReason || 'Verification documents did not meet criteria.';
    }

    await profile.save();

    // Update document status
    await VerificationDocument.updateMany(
      { provider: profile.user._id },
      { status: status === 'verified' ? 'approved' : status === 'rejected' ? 'rejected' : 'pending' }
    );

    // Notify provider
    await Notification.create({
      recipient: profile.user._id,
      title:
        status === 'verified'
          ? 'Congratulations! Your Provider Account is Verified'
          : 'Provider Application Update',
      message:
        status === 'verified'
          ? 'Your provider profile has been approved by the admin team. You can now receive and accept customer bookings.'
          : `Your application status: ${status}. ${profile.rejectionReason}`,
      type: 'verification',
      link: '/provider/dashboard'
    });

    await logAdminAction(
      req.user,
      `PROVIDER_${status.toUpperCase()}`,
      `Changed verification status of provider ${profile.user.email} to ${status}${
        status === 'rejected' ? `: ${rejectionReason}` : ''
      }`,
      profile._id,
      'ProviderProfile',
      req
    );

    res.status(200).json({
      success: true,
      message: `Provider status set to ${status}.`,
      profile
    });
  } catch (error) {
    next(error);
  }
};

// ==================== CATEGORY MANAGEMENT ====================
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ sortOrder: 1, name: 1 });
    res.status(200).json({ success: true, count: categories.length, categories });
  } catch (error) {
    next(error);
  }
};

exports.createCategory = async (req, res, next) => {
  try {
    const { name, description, icon, image, subcategories, sortOrder } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }

    const category = await Category.create({
      name,
      description: description || '',
      icon: icon || 'Wrench',
      image: image || '',
      subcategories: subcategories || [],
      sortOrder: sortOrder || 0
    });

    await logAdminAction(
      req.user,
      'CATEGORY_CREATE',
      `Created category ${category.name}`,
      category._id,
      'Category',
      req
    );

    res.status(201).json({ success: true, category });
  } catch (error) {
    next(error);
  }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const { name, description, icon, image, isActive, subcategories, sortOrder } = req.body;
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    if (name) category.name = name;
    if (description !== undefined) category.description = description;
    if (icon) category.icon = icon;
    if (image !== undefined) category.image = image;
    if (isActive !== undefined) category.isActive = Boolean(isActive);
    if (subcategories) category.subcategories = subcategories;
    if (sortOrder !== undefined) category.sortOrder = Number(sortOrder);

    await category.save();

    await logAdminAction(
      req.user,
      'CATEGORY_UPDATE',
      `Updated category ${category.name}`,
      category._id,
      'Category',
      req
    );

    res.status(200).json({ success: true, category });
  } catch (error) {
    next(error);
  }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    await logAdminAction(
      req.user,
      'CATEGORY_DELETE',
      `Deleted category ${category.name}`,
      category._id,
      'Category',
      req
    );

    res.status(200).json({ success: true, message: 'Category deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

// ==================== BOOKING & DISPUTE MANAGEMENT ====================
exports.getBookings = async (req, res, next) => {
  try {
    const { status, search } = req.query;
    let query = {};

    if (status && status !== 'all') query.status = status;

    const bookings = await Booking.find(query)
      .populate('customer', 'name email phone avatar address')
      .populate('provider', 'name email phone avatar address')
      .populate('category', 'name icon')
      .populate('service', 'title price priceUnit')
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

// ==================== PAYMENT MANAGEMENT ====================
exports.getPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find()
      .populate('customer', 'name email')
      .populate('provider', 'name email')
      .populate('booking', 'bookingNumber serviceTitle totalAmount status')
      .sort({ createdAt: -1 });

    const totalVolume = payments.reduce((acc, p) => acc + (p.amount || 0), 0);
    const totalRevenue = payments.reduce((acc, p) => acc + (p.platformFee || 0), 0);

    res.status(200).json({
      success: true,
      count: payments.length,
      totalVolume,
      totalRevenue,
      payments
    });
  } catch (error) {
    next(error);
  }
};

// ==================== REVIEWS MODERATION ====================
exports.getReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find()
      .populate('customer', 'name email avatar')
      .populate('provider', 'name email avatar')
      .populate('booking', 'bookingNumber serviceTitle')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: reviews.length, reviews });
  } catch (error) {
    next(error);
  }
};

exports.moderateReview = async (req, res, next) => {
  try {
    const { moderationStatus, moderationNote, adminFlagged } = req.body;
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }

    if (moderationStatus) review.moderationStatus = moderationStatus;
    if (moderationNote !== undefined) review.moderationNote = moderationNote;
    if (adminFlagged !== undefined) review.adminFlagged = Boolean(adminFlagged);

    await review.save();

    await logAdminAction(
      req.user,
      'REVIEW_MODERATED',
      `Review #${review._id} status changed to ${moderationStatus || 'flagged'}`,
      review._id,
      'Review',
      req
    );

    res.status(200).json({ success: true, review });
  } catch (error) {
    next(error);
  }
};

exports.deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findByIdAndDelete(req.params.id);
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }

    await logAdminAction(
      req.user,
      'REVIEW_DELETED',
      `Deleted inappropriate review #${review._id}`,
      review._id,
      'Review',
      req
    );

    res.status(200).json({ success: true, message: 'Review deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

// ==================== COMPLAINTS MANAGEMENT ====================
exports.getComplaints = async (req, res, next) => {
  try {
    const complaints = await Complaint.find()
      .populate('complainant', 'name email role phone')
      .populate('targetUser', 'name email role phone')
      .populate('booking', 'bookingNumber serviceTitle status totalAmount')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: complaints.length, complaints });
  } catch (error) {
    next(error);
  }
};

exports.updateComplaint = async (req, res, next) => {
  try {
    const { status, adminResponse, priority } = req.body;
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    if (status) complaint.status = status;
    if (adminResponse) complaint.adminResponse = adminResponse;
    if (priority) complaint.priority = priority;

    if (status === 'resolved') {
      complaint.resolvedAt = Date.now();
      complaint.resolvedBy = req.user._id;
    }

    await complaint.save();

    // Notify complainant
    await Notification.create({
      recipient: complaint.complainant,
      title: `Complaint #${complaint.complaintNumber} Update`,
      message: `Your complaint status has been updated to ${status}. Response: ${adminResponse || 'Reviewed by admin team.'}`,
      type: 'complaint',
      link: '/customer/complaints'
    });

    await logAdminAction(
      req.user,
      'COMPLAINT_UPDATE',
      `Updated complaint #${complaint.complaintNumber} to ${status}`,
      complaint._id,
      'Complaint',
      req
    );

    res.status(200).json({ success: true, complaint });
  } catch (error) {
    next(error);
  }
};

// ==================== REPORTS & EXPORT ====================
exports.getReports = async (req, res, next) => {
  try {
    const userGrowth = await User.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const bookingStatusStats = await Booking.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalValue: { $sum: '$totalAmount' }
        }
      }
    ]);

    const revenueByMonth = await Payment.aggregate([
      {
        $match: { status: 'successful' }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          revenue: { $sum: '$platformFee' },
          volume: { $sum: '$amount' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.status(200).json({
      success: true,
      userGrowth,
      bookingStatusStats,
      revenueByMonth
    });
  } catch (error) {
    next(error);
  }
};

// ==================== PLATFORM SETTINGS ====================
exports.getSettings = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, settings: platformSettingsCache });
  } catch (error) {
    next(error);
  }
};

exports.updateSettings = async (req, res, next) => {
  try {
    platformSettingsCache = { ...platformSettingsCache, ...req.body };

    await logAdminAction(
      req.user,
      'PLATFORM_SETTINGS_UPDATE',
      'Updated platform configuration settings',
      '',
      'Settings',
      req
    );

    res.status(200).json({
      success: true,
      message: 'Platform settings saved successfully.',
      settings: platformSettingsCache
    });
  } catch (error) {
    next(error);
  }
};

// ==================== AUDIT & SECURITY LOGS ====================
exports.getLogs = async (req, res, next) => {
  try {
    const logs = await AdminActivityLog.find()
      .sort({ createdAt: -1 })
      .limit(100);

    res.status(200).json({ success: true, count: logs.length, logs });
  } catch (error) {
    next(error);
  }
};

// ==================== MESSAGE MONITORING ====================
exports.getMessageLogs = async (req, res, next) => {
  try {
    const messages = await Message.find()
      .populate('sender', 'name email role')
      .populate('recipient', 'name email role')
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({ success: true, count: messages.length, messages });
  } catch (error) {
    next(error);
  }
};
