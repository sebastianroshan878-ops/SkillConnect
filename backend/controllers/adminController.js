const mongoose = require('mongoose');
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
const Document = require('../models/Document');
const VerificationRequest = require('../models/VerificationRequest');
const Report = require('../models/Report');
const CommissionSetting = require('../models/CommissionSetting');
const Settlement = require('../models/Settlement');
const Refund = require('../models/Refund');
const {
  PENDING_STATUSES,
  ACTIVE_STATUSES,
  COMPLETED_STATUSES,
  CANCELLED_STATUSES
} = require('../utils/bookingStatus');
const { generateSignedDocumentToken } = require('../utils/secureDocumentUtils');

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
    const [
      totalRegisteredUsers,
      totalCustomers,
      totalServiceProviders,
      verifiedProviders,
      pendingProviderApprovals,
      rejectedProviders,
      totalBookings,
      pendingBookings,
      completedBookings,
      cancelledBookings,
      acceptedBookings,
      paymentTransactions,
      allSuccessfulPayments,
      recentRegistrations,
      recentBookings,
      pendingVerifications,
      categories,
      bookingByCategoryAgg,
      providerByCategoryAgg
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'customer' }),
      User.countDocuments({ role: 'provider' }),
      ProviderProfile.countDocuments({ verificationStatus: 'verified' }),
      ProviderProfile.countDocuments({ verificationStatus: 'pending' }),
      ProviderProfile.countDocuments({ verificationStatus: 'rejected' }),
      Booking.countDocuments(),
      Booking.countDocuments({ status: { $in: PENDING_STATUSES } }),
      Booking.countDocuments({ status: { $in: COMPLETED_STATUSES } }),
      Booking.countDocuments({ status: { $in: CANCELLED_STATUSES } }),
      Booking.countDocuments({ status: { $in: ACTIVE_STATUSES } }),
      Payment.countDocuments(),
      Payment.find({ status: 'successful' }).select('amount platformFee').lean(),
      User.find().sort({ createdAt: -1 }).limit(6).select('-password').lean(),
      Booking.find()
        .sort({ createdAt: -1 })
        .limit(6)
        .populate('customer', 'name email')
        .populate('provider', 'name email')
        .lean(),
      ProviderProfile.find({ verificationStatus: 'pending' })
        .sort({ createdAt: -1 })
        .limit(6)
        .populate('user', 'name email phone avatar address createdAt')
        .lean(),
      Category.find().select('name').lean(),
      Booking.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
      ProviderProfile.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }])
    ]);

    const totalVolume = allSuccessfulPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const platformRevenue = allSuccessfulPayments.reduce((sum, p) => sum + (p.platformFee || 0), 0);

    const bookingCatMap = new Map(bookingByCategoryAgg.map((r) => [String(r._id), r.count]));
    const providerCatMap = new Map(providerByCategoryAgg.map((r) => [String(r._id), r.count]));

    const categoryStats = categories.map((cat) => ({
      id: cat._id,
      name: cat.name,
      bookingsCount: bookingCatMap.get(String(cat._id)) || 0,
      providerCount: providerCatMap.get(String(cat._id)) || 0
    }));

    // 7. Real Monthly Registration & Booking Trend (Grouped from MongoDB)
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const userTrendAgg = await User.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      }
    ]);

    const bookingTrendAgg = await Booking.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      }
    ]);

    const monthlyRegistrations = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const mIdx = d.getMonth();
      const yr = d.getFullYear();

      const uMatch = userTrendAgg.find((u) => u._id.year === yr && u._id.month === mIdx + 1);
      const bMatch = bookingTrendAgg.find((b) => b._id.year === yr && b._id.month === mIdx + 1);

      monthlyRegistrations.push({
        month: months[mIdx],
        year: yr,
        users: uMatch ? uMatch.count : (i === 0 ? totalRegisteredUsers : 0),
        bookings: bMatch ? bMatch.count : (i === 0 ? totalBookings : 0)
      });
    }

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
    const { role, status, kycStatus, search } = req.query;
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

    const allProfiles = await ProviderProfile.find({}).lean();
    const profileMap = new Map();
    allProfiles.forEach((p) => {
      profileMap.set(String(p.user), p);
    });

    const enrichedUsers = await Promise.all(
      users.map(async (u) => {
        const bookingsCount = await Booking.countDocuments({ customer: u._id });
        const paymentsAgg = await Payment.aggregate([
          { $match: { customer: u._id, status: 'successful' } },
          { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);
        const totalPaid = paymentsAgg.length > 0 ? paymentsAgg[0].total : 0;

        const profile = profileMap.get(String(u._id));
        const providerKycStatus = profile?.verificationStatus || (u.role === 'provider' ? 'not_submitted' : 'verified');
        const isVerified = providerKycStatus === 'verified';

        return {
          ...u.toObject(),
          customerId: `CUST-${u._id.toString().slice(-6).toUpperCase()}`,
          totalBookings: bookingsCount,
          totalPayments: totalPaid,
          verificationStatus: providerKycStatus,
          kycStatus: providerKycStatus,
          isVerified,
          serviceCategoryName: profile?.serviceCategoryName || '',
          experienceYears: profile?.experienceYears || 0,
          resumeUrl: profile?.resume?.url || '',
          providerProfileId: profile?._id || null,
          isEmailVerified: Boolean(u.isEmailVerified)
        };
      })
    );

    // Optional KYC status filtering
    let filteredUsers = enrichedUsers;
    if (kycStatus && kycStatus !== 'all') {
      filteredUsers = enrichedUsers.filter((u) => {
        if (kycStatus === 'verified') return u.kycStatus === 'verified';
        if (kycStatus === 'pending') return u.kycStatus === 'pending';
        if (kycStatus === 'unverified') return u.kycStatus !== 'verified';
        return u.kycStatus === kycStatus;
      });
    }

    // Devze Mart 6 KPI Summary Stats
    const stats = {
      total: enrichedUsers.length,
      active: enrichedUsers.filter((u) => u.status === 'active').length,
      banned: enrichedUsers.filter((u) => u.status === 'suspended' || u.isBanned).length,
      kycVerified: enrichedUsers.filter((u) => u.kycStatus === 'verified').length,
      kycUnverified: enrichedUsers.filter((u) => u.kycStatus !== 'verified').length,
      emailVerified: enrichedUsers.filter((u) => u.isEmailVerified).length,
      emailUnverified: enrichedUsers.filter((u) => !u.isEmailVerified).length
    };

    res.status(200).json({
      success: true,
      count: filteredUsers.length,
      stats,
      users: filteredUsers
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

    const enrichedProviders = await Promise.all(
      profiles.map(async (p) => {
        const userId = p.user?._id;
        let completedJobs = 0;
        let totalEarnings = 0;
        if (userId) {
          completedJobs = await Booking.countDocuments({ provider: userId, status: 'completed' });
          const earningsAgg = await Payment.aggregate([
            { $match: { provider: userId, status: 'successful' } },
            { $group: { _id: null, total: { $sum: '$providerPayout' } } }
          ]);
          totalEarnings = earningsAgg.length > 0 ? earningsAgg[0].total : 0;
        }
        return {
          ...p.toObject(),
          providerId: `PROV-${p._id.toString().slice(-6).toUpperCase()}`,
          completedJobs,
          totalEarnings
        };
      })
    );

    res.status(200).json({
      success: true,
      count: enrichedProviders.length,
      providers: enrichedProviders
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
    const {
      name,
      description,
      icon,
      image,
      subcategories,
      sortOrder,
      industryGroup,
      requiresResume,
      pricingModel,
      pricingConfig,
      requiredDocuments,
      requiresVehicleDetails
    } = req.body;
    if (!name) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }

    const category = await Category.create({
      name,
      description: description || '',
      icon: icon || 'Wrench',
      image: image || '',
      industryGroup: industryGroup || 'home_maintenance',
      subcategories: subcategories || [],
      sortOrder: sortOrder || 0,
      requiresResume: Boolean(requiresResume),
      pricingModel: pricingModel || 'fixed',
      pricingConfig: pricingConfig || { minFare: 30, includedKm: 1, perKmRate: 15, defaultHourlyRate: 150, defaultFixedPrice: 500 },
      requiredDocuments: requiredDocuments || [],
      requiresVehicleDetails: Boolean(requiresVehicleDetails)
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
    const {
      name,
      description,
      icon,
      image,
      isActive,
      subcategories,
      sortOrder,
      industryGroup,
      requiresResume,
      pricingModel,
      pricingConfig,
      requiredDocuments,
      requiresVehicleDetails
    } = req.body;
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    if (name) category.name = name;
    if (description !== undefined) category.description = description;
    if (icon) category.icon = icon;
    if (image !== undefined) category.image = image;
    if (industryGroup !== undefined) category.industryGroup = industryGroup;
    if (isActive !== undefined) category.isActive = Boolean(isActive);
    if (subcategories) category.subcategories = subcategories;
    if (sortOrder !== undefined) category.sortOrder = Number(sortOrder);
    if (requiresResume !== undefined) category.requiresResume = Boolean(requiresResume);
    if (pricingModel) category.pricingModel = pricingModel;
    if (pricingConfig) category.pricingConfig = { ...category.pricingConfig, ...pricingConfig };
    if (requiredDocuments) category.requiredDocuments = requiredDocuments;
    if (requiresVehicleDetails !== undefined) category.requiresVehicleDetails = Boolean(requiresVehicleDetails);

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
    const totalDemoVolume = payments.filter((p) => p.isDemo).reduce((acc, p) => acc + (p.amount || 0), 0);
    const totalDemoRevenue = payments.filter((p) => p.isDemo).reduce((acc, p) => acc + (p.platformFee || 0), 0);

    res.status(200).json({
      success: true,
      count: payments.length,
      totalVolume,
      totalRevenue,
      totalDemoVolume,
      totalDemoRevenue,
      payments
    });
  } catch (error) {
    next(error);
  }
};

// ==================== COMMISSION & MARKETPLACE SETTINGS ====================
exports.getCommissionSettings = async (req, res, next) => {
  try {
    let setting = await CommissionSetting.findOne().sort({ updatedAt: -1 });
    if (!setting) {
      setting = await CommissionSetting.create({
        type: 'fixed',
        defaultRate: 30, // ₹30 platform fee per booking
        percentageRate: 6,
        description: 'SkillConnect Platform Service & Marketplace Commission'
      });
    }

    res.status(200).json({
      success: true,
      setting,
      settings: {
        ...setting.toObject(),
        fixedAmount: setting.defaultRate
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.updateCommissionSettings = async (req, res, next) => {
  try {
    const { type, defaultRate, fixedAmount, percentageRate, description, categoryRates } = req.body;
    let setting = await CommissionSetting.findOne().sort({ updatedAt: -1 });

    if (!setting) {
      setting = new CommissionSetting();
    }

    if (type && ['fixed', 'percentage'].includes(type)) setting.type = type;
    const resolvedRate = defaultRate !== undefined ? defaultRate : fixedAmount;
    if (resolvedRate !== undefined) setting.defaultRate = Number(resolvedRate);
    if (percentageRate !== undefined) setting.percentageRate = Number(percentageRate);
    if (description) setting.description = description;
    if (Array.isArray(categoryRates)) setting.categoryRates = categoryRates;
    setting.updatedBy = req.user._id;

    await setting.save();

    await logAdminAction(
      req.user,
      'COMMISSION_SETTINGS_UPDATE',
      `Updated platform commission: type=${setting.type}, rate=${setting.type === 'fixed' ? '₹' + setting.defaultRate : setting.percentageRate + '%'}`,
      setting._id,
      'CommissionSetting',
      req
    );

    res.status(200).json({
      success: true,
      message: 'Platform commission settings updated successfully.',
      setting,
      settings: {
        ...setting.toObject(),
        fixedAmount: setting.defaultRate
      }
    });
  } catch (error) {
    next(error);
  }
};

// ==================== SETTLEMENTS & PAYOUTS ====================
exports.getSettlements = async (req, res, next) => {
  try {
    const { status } = req.query;
    let query = {};
    if (status && status !== 'all') query.status = status;

    const settlements = await Settlement.find(query)
      .populate('provider', 'name email phone avatar address')
      .populate('processedBy', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: settlements.length,
      settlements
    });
  } catch (error) {
    next(error);
  }
};

exports.processSettlement = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status = 'settled', notes, remarks, payoutTransactionId, utrNumber } = req.body;

    const settlement = await Settlement.findById(id).populate('provider', 'name email');
    if (!settlement) {
      return res.status(404).json({ success: false, message: 'Settlement record not found.' });
    }

    settlement.status = status;
    settlement.notes = remarks || notes || settlement.notes;
    settlement.utrNumber = utrNumber || settlement.utrNumber || `UTR${Date.now().toString().slice(-8)}`;
    settlement.payoutTransactionId = payoutTransactionId || settlement.utrNumber || `PO-${Date.now()}`;
    settlement.settledAt = status === 'settled' ? new Date() : undefined;
    settlement.processedBy = req.user._id;
    await settlement.save();

    await logAdminAction(
      req.user,
      'SETTLEMENT_PROCESSED',
      `Processed settlement #${settlement.settlementId} of ₹${settlement.amount} for ${settlement.provider?.email} (Status: ${status})`,
      settlement._id,
      'Settlement',
      req
    );

    res.status(200).json({
      success: true,
      message: `Settlement successfully marked as ${status}.`,
      settlement
    });
  } catch (error) {
    next(error);
  }
};

// ==================== REVENUE ANALYTICS ====================
exports.getRevenueAnalytics = async (req, res, next) => {
  try {
    const now = new Date();

    // Start of Today
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // Start of This Week (7 days ago)
    const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Start of This Month
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    // Aggregations from Payment
    const successfulPayments = await Payment.find({ status: 'successful' });
    const failedPayments = await Payment.find({ status: 'failed' });
    const refundedPayments = await Payment.find({ status: 'refunded' });

    // Revenue calculations
    const totalVolume = successfulPayments.reduce((s, p) => s + (p.amount || 0), 0);
    const totalPlatformCommission = successfulPayments.reduce((s, p) => s + (p.platformFee || 0), 0);
    const totalProviderEarnings = successfulPayments.reduce((s, p) => s + (p.providerPayout || (p.amount - p.platformFee) || 0), 0);

    const todayPayments = successfulPayments.filter((p) => new Date(p.createdAt) >= todayStart);
    const todayRevenue = todayPayments.reduce((s, p) => s + (p.platformFee || 0), 0);
    const todayVolume = todayPayments.reduce((s, p) => s + (p.amount || 0), 0);

    const weekPayments = successfulPayments.filter((p) => new Date(p.createdAt) >= weekStart);
    const weeklyRevenue = weekPayments.reduce((s, p) => s + (p.platformFee || 0), 0);

    const monthPayments = successfulPayments.filter((p) => new Date(p.createdAt) >= monthStart);
    const monthlyRevenue = monthPayments.reduce((s, p) => s + (p.platformFee || 0), 0);

    const pendingSettlementsCount = await Settlement.countDocuments({ status: 'pending' });
    const pendingSettlementsAmount = (await Settlement.find({ status: 'pending' })).reduce((s, st) => s + (st.amount || 0), 0);

    const refundAmount = refundedPayments.reduce((s, p) => s + (p.amount || 0), 0);

    // Daily breakdown for last 7 days (Real MongoDB calculation)
    const dailyTrend = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const dEnd = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

      const dayPayments = successfulPayments.filter((p) => {
        const pt = new Date(p.createdAt);
        return pt >= dStart && pt <= dEnd;
      });

      const dayFee = dayPayments.reduce((s, p) => s + (p.platformFee || 0), 0);
      const dayVol = dayPayments.reduce((s, p) => s + (p.amount || 0), 0);

      dailyTrend.push({
        day: dayNames[d.getDay()],
        date: d.toISOString().split('T')[0],
        revenue: dayFee,
        volume: dayVol,
        count: dayPayments.length
      });
    }

    res.status(200).json({
      success: true,
      todayRevenue,
      todayVolume,
      weeklyRevenue,
      monthlyRevenue,
      totalPlatformCommission,
      totalProviderEarnings,
      totalVolume,
      pendingSettlementsCount,
      pendingSettlementsAmount,
      successfulPaymentsCount: successfulPayments.length,
      failedPaymentsCount: failedPayments.length,
      refundCount: refundedPayments.length,
      refundAmount,
      dailyTrend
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

// ==================== ADVANCED VERIFICATION CENTER ====================

// @desc    Get all document verification requests & queue
// @route   GET /api/admin/verifications
// @access  Private (Admin only)
exports.getVerificationQueue = async (req, res, next) => {
  try {
    const { status } = req.query;
    let query = {};
    if (status && status !== 'all') {
      query.status = status;
    }

    // 1. Fetch from VerificationRequest collection
    let requests = await VerificationRequest.find(query)
      .populate('provider', 'name email phone avatar address createdAt')
      .populate('documents')
      .sort({ createdAt: -1 })
      .lean();

    // 2. Fallback/Sync from ProviderProfile if any pending provider lacks a VerificationRequest
    if (requests.length === 0 || (!status || status === 'pending_review' || status === 'all' || status === 'pending')) {
      const pendingProfiles = await ProviderProfile.find({
        verificationStatus: {
          $in: [
            'pending',
            'pending_review',
            'under_manual_review',
            'identity_in_progress',
            'resume_under_review',
            'additional_info_required'
          ]
        }
      })
        .populate('user', 'name email phone avatar address createdAt')
        .populate('documents')
        .lean();

      for (const prof of pendingProfiles) {
        if (!prof.user) continue;
        const exists = requests.find((r) => String(r.provider?._id) === String(prof.user._id));
        if (!exists) {
          // Find any documents uploaded by this user
          const userDocs = await Document.find({ owner: prof.user._id }).lean();
          requests.push({
            _id: prof._id,
            provider: prof.user,
            status: prof.verificationStatus,
            documents: userDocs,
            overallConfidenceScore: prof.consistencyReview?.overallConsistencyScore || (userDocs.length > 0 ? 80 : 50),
            hasDuplicateAlert: userDocs.some((d) => d.aiVerificationReport?.isDuplicate),
            hasInconsistencyAlert: userDocs.some(
              (d) => d.aiVerificationReport?.inconsistencyWarnings?.length > 0
            ),
            createdAt: prof.createdAt
          });
        }
      }
    }

    // Attach signed URLs and ProviderProfile verification metadata for secure administrator inspection
    const enrichedRequests = await Promise.all(
      requests.map(async (reqItem) => {
        const providerId = reqItem.provider?._id || reqItem.provider;
        const profile = await ProviderProfile.findOne({ user: providerId })
          .populate('category', 'name icon slug')
          .lean();

        const docsWithUrls = (reqItem.documents || []).map((doc) => {
          const token = generateSignedDocumentToken(doc._id, req.user._id, 3600);
          return {
            ...doc,
            viewUrl: `/api/documents/${doc._id}/view?token=${token}`
          };
        });

        let signedSelfieUrl = null;
        if (profile?.liveSelfieVerification?.storageFilename) {
          const token = generateSignedDocumentToken(providerId, req.user._id, 3600);
          signedSelfieUrl = `/api/provider/selfie-preview?providerId=${providerId}&token=${token}`;
        }

        let signedResumeUrl = null;
        if (profile?.resume) {
          const token = generateSignedDocumentToken(profile.resume, req.user._id, 3600);
          signedResumeUrl = `/api/documents/${profile.resume}/view?token=${token}`;
        }

        return {
          ...reqItem,
          status: profile?.verificationStatus || reqItem.status,
          providerProfileId: profile?._id,
          categoryName: profile?.serviceCategoryName || profile?.category?.name || 'General Trades',
          identityVerification: profile?.identityVerification || {
            provider: 'cashfree',
            maskedIdNumber: reqItem.maskedIdNumber || 'Not submitted',
            status: reqItem.identityStatus || 'not_started',
            referenceId: reqItem.identityReference || ''
          },
          resumeVerification: {
            ...(profile?.resumeVerification || {}),
            viewUrl: signedResumeUrl
          },
          liveSelfieVerification: {
            ...(profile?.liveSelfieVerification || {}),
            viewUrl: signedSelfieUrl
          },
          consistencyReview: profile?.consistencyReview || {
            overallConsistencyScore: reqItem.overallConfidenceScore || 80,
            photoConsistencySignal: 'pending',
            nameConsistencySignal: 'pending'
          },
          governmentId: profile?.governmentId || null,
          resumeDocument: profile?.resumeDocument || null,
          additionalInfoRequested: profile?.additionalInfoRequested || reqItem.additionalInfoRequested || '',
          rejectionReason: profile?.rejectionReason || reqItem.rejectionReason || '',
          documents: docsWithUrls
        };
      })
    );

    res.status(200).json({
      success: true,
      count: enrichedRequests.length,
      verifications: enrichedRequests
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin decision on provider verification request
// @route   POST /api/admin/verifications/:id/decision
// @access  Private (Admin only)
exports.reviewVerificationDecision = async (req, res, next) => {
  try {
    const { action, notes, reason, additionalInfoRequested } = req.body;
    // action: 'approve' | 'reject' | 'request_info' | 'mark_expired'

    if (!['approve', 'reject', 'request_info', 'mark_expired'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid action. Allowed: approve, reject, request_info, mark_expired.'
      });
    }

    let targetProviderId = null;

    // Try finding by VerificationRequest (_id or provider)
    let verReq = null;
    if (mongoose.Types.ObjectId.isValid(req.params.id)) {
      verReq = await VerificationRequest.findOne({
        $or: [{ _id: req.params.id }, { provider: req.params.id }]
      });
    }

    if (verReq) {
      targetProviderId = verReq.provider;
    } else {
      // Could be provider user ID or ProviderProfile ID
      const prof = await ProviderProfile.findOne({
        $or: [{ _id: req.params.id }, { user: req.params.id }]
      });
      if (prof) {
        targetProviderId = prof.user;
      } else {
        targetProviderId = req.params.id;
      }
    }

    const providerUser = await User.findById(targetProviderId);
    if (!providerUser) {
      return res.status(404).json({ success: false, message: 'Provider user not found.' });
    }

    const providerProfile = await ProviderProfile.findOne({ user: targetProviderId });

    let newStatus = 'pending_review';
    let docStatus = 'pending_review';

    if (action === 'approve') {
      newStatus = 'verified';
      docStatus = 'verified';
    } else if (action === 'reject') {
      newStatus = 'rejected';
      docStatus = 'rejected';
    } else if (action === 'request_info') {
      newStatus = 'additional_info_required';
      docStatus = 'additional_info_required';
    } else if (action === 'mark_expired') {
      newStatus = 'expired';
      docStatus = 'expired';
    }

    // Update ProviderProfile
    if (providerProfile) {
      providerProfile.verificationStatus =
        newStatus === 'verified'
          ? 'verified'
          : newStatus === 'rejected'
          ? 'rejected'
          : newStatus === 'additional_info_required'
          ? 'additional_info_required'
          : 'pending';

      if (action === 'approve') {
        providerProfile.verifiedAt = new Date();
        providerProfile.verifiedBy = req.user._id;
        providerProfile.rejectionReason = '';
        providerProfile.additionalInfoRequested = '';
        if (providerProfile.governmentId) {
          providerProfile.governmentId.status = 'Approved';
          providerProfile.governmentId.reviewedAt = new Date();
          providerProfile.governmentId.reviewedBy = req.user._id;
          providerProfile.governmentId.rejectionReason = '';
        }
        if (providerProfile.resumeDocument) {
          providerProfile.resumeDocument.status = 'verified';
        }
      } else if (action === 'reject') {
        providerProfile.rejectionReason = reason || 'Documents did not meet platform verification standards.';
        if (providerProfile.governmentId) {
          providerProfile.governmentId.status = 'Rejected';
          providerProfile.governmentId.reviewedAt = new Date();
          providerProfile.governmentId.reviewedBy = req.user._id;
          providerProfile.governmentId.rejectionReason = reason || 'Government ID did not meet verification criteria.';
        }
        if (providerProfile.resumeDocument) {
          providerProfile.resumeDocument.status = 'rejected';
        }
      } else if (action === 'request_info') {
        providerProfile.additionalInfoRequested =
          additionalInfoRequested || notes || 'Please review and resubmit requested verification information.';
      }
      await providerProfile.save();
    }

    // Update all Documents belonging to this provider
    await Document.updateMany(
      { owner: targetProviderId },
      {
        status: docStatus,
        'manualReview.reviewedBy': req.user._id,
        'manualReview.reviewedAt': new Date(),
        'manualReview.decision': action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'info_requested',
        'manualReview.notes': notes || '',
        'manualReview.rejectionReason': reason || ''
      }
    );

    // Update or Create VerificationRequest
    if (!verReq) {
      verReq = await VerificationRequest.findOne({ provider: targetProviderId });
      if (!verReq) {
        verReq = new VerificationRequest({
          provider: targetProviderId,
          status: newStatus,
          history: []
        });
      }
    }

    const previousStatus = verReq.status;
    verReq.status = newStatus;
    verReq.reviewedBy = req.user._id;
    verReq.reviewedAt = new Date();
    verReq.adminNotes = notes || '';
    if (reason) verReq.rejectionReason = reason;
    if (additionalInfoRequested) verReq.additionalInfoRequested = additionalInfoRequested;

    verReq.history.push({
      action: `VERIFICATION_${action.toUpperCase()}`,
      admin: req.user._id,
      adminEmail: req.user.email,
      previousStatus,
      newStatus,
      reason: reason || '',
      notes: notes || '',
      timestamp: new Date(),
      ipAddress: req.ip || '127.0.0.1'
    });

    await verReq.save();

    // Send Notification to Provider
    let notifTitle = 'Provider Verification Update';
    let notifMessage = `Your verification status has been updated to: ${newStatus}.`;
    if (action === 'approve') {
      notifTitle = 'Congratulations! Your Profile is Verified';
      notifMessage = 'Your documents have been verified and approved by administrators. You are now authorized to accept customer bookings!';
    } else if (action === 'reject') {
      notifTitle = 'Verification Application Rejected';
      notifMessage = `Your application was not approved. Reason: ${reason || 'Criteria not met.'}`;
    } else if (action === 'request_info') {
      notifTitle = 'Additional Verification Information Required';
      notifMessage = `Admin team requested additional info: ${additionalInfoRequested || notes || 'Please review your documents.'}`;
    }

    await Notification.create({
      recipient: targetProviderId,
      title: notifTitle,
      message: notifMessage,
      type: 'verification',
      link: '/provider/verification-status'
    });

    // Record in AdminActivityLog
    await logAdminAction(
      req.user,
      `VERIFICATION_${action.toUpperCase()}`,
      `Admin ${req.user.email} marked provider ${providerUser.email} as ${newStatus}. Reason/Notes: ${reason || notes || 'N/A'}`,
      targetProviderId,
      'ProviderVerification',
      req
    );

    res.status(200).json({
      success: true,
      message: `Verification decision '${action}' recorded successfully.`,
      status: newStatus,
      verificationRequest: verReq
    });
  } catch (error) {
    next(error);
  }
};

// ==================== FRAUD MONITORING & MODERATION ====================

// @desc    Get fraud alerts, duplicate documents, and suspicious indicators
// @route   GET /api/admin/fraud-alerts
// @access  Private (Admin only)
exports.getFraudAlerts = async (req, res, next) => {
  try {
    // 1. Find all documents flagged as duplicate or suspicious
    const duplicateDocs = await Document.find({
      $or: [
        { 'aiVerificationReport.isDuplicate': true },
        { 'aiVerificationReport.suspiciousIndicators.0': { $exists: true } },
        { 'aiVerificationReport.confidenceScore': { $lt: 50 } }
      ]
    })
      .populate('owner', 'name email role phone createdAt')
      .populate('aiVerificationReport.duplicateOwnerId', 'name email role')
      .sort({ createdAt: -1 })
      .lean();

    // 2. Find flagged or reported services
    const flaggedServices = await Service.find({
      $or: [{ isFlagged: true }, { moderationStatus: { $in: ['pending_review', 'hidden', 'rejected'] } }]
    })
      .populate('provider', 'name email phone')
      .lean();

    // 3. Find pending user reports
    const reports = await Report.find({ status: { $in: ['pending', 'investigating'] } })
      .populate('reporter', 'name email role')
      .populate('targetUser', 'name email role')
      .populate('targetService', 'title price')
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      duplicateDocumentsCount: duplicateDocs.length,
      duplicateDocuments: duplicateDocs,
      flaggedServicesCount: flaggedServices.length,
      flaggedServices,
      activeReportsCount: reports.length,
      activeReports: reports
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Ban or Unban a User & revoke sessions
// @route   POST /api/admin/users/:id/ban
// @access  Private (Admin only)
exports.toggleUserBan = async (req, res, next) => {
  try {
    const { isBanned, reason } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (user.role === 'admin' && String(user._id) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: 'Administrators cannot ban their own account.' });
    }

    user.isBanned = !!isBanned;
    user.banReason = isBanned ? (reason || 'Violation of platform terms and conditions') : '';
    if (isBanned) {
      user.bannedAt = new Date();
      user.bannedBy = req.user._id;
      user.status = 'suspended';
      // Invalidate all existing JWT sessions immediately!
      user.tokenVersion = (user.tokenVersion || 0) + 1;
    } else {
      user.status = 'active';
    }

    await user.save();

    await logAdminAction(
      req.user,
      isBanned ? 'USER_BANNED' : 'USER_UNBANNED',
      `Admin ${req.user.email} ${isBanned ? 'banned' : 'unbanned'} user ${user.email}. Reason: ${reason || 'N/A'}`,
      user._id,
      'User',
      req
    );

    res.status(200).json({
      success: true,
      message: `User ${user.email} has been ${isBanned ? 'banned and all active sessions revoked' : 'unbanned'}.`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        isBanned: user.isBanned,
        banReason: user.banReason,
        status: user.status
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Moderate a service listing (approve, hide, reject, flag)
// @route   PUT /api/admin/services/:id/moderate
// @access  Private (Admin only)
exports.moderateService = async (req, res, next) => {
  try {
    const { moderationStatus, isFlagged, reason } = req.body;
    const service = await Service.findById(req.params.id).populate('provider', 'name email');

    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found.' });
    }

    if (moderationStatus) service.moderationStatus = moderationStatus;
    if (isFlagged !== undefined) service.isFlagged = !!isFlagged;
    if (reason) service.moderationReason = reason;

    if (moderationStatus === 'hidden' || moderationStatus === 'rejected') {
      service.isActive = false;
    } else if (moderationStatus === 'approved') {
      service.isActive = true;
    }

    await service.save();

    await logAdminAction(
      req.user,
      'SERVICE_MODERATED',
      `Service "${service.title}" status changed to ${service.moderationStatus}. Reason: ${reason || 'N/A'}`,
      service._id,
      'Service',
      req
    );

    res.status(200).json({
      success: true,
      message: `Service moderation updated to ${service.moderationStatus}.`,
      service
    });
  } catch (error) {
    next(error);
  }
};

// ==================== DEMO DATA SEPARATION & MANAGEMENT ====================

// @desc    Get separation stats between genuine and demo data
// @route   GET /api/admin/demo-data
// @access  Private (Admin only)
exports.getDemoDataStats = async (req, res, next) => {
  try {
    const totalUsers = await User.countDocuments();
    const demoUsers = await User.countDocuments({ isDemo: true });
    const genuineUsers = totalUsers - demoUsers;

    const totalBookings = await Booking.countDocuments();
    const demoBookings = await Booking.countDocuments({ isDemo: true });
    const genuineBookings = totalBookings - demoBookings;

    const totalServices = await Service.countDocuments();
    const demoServices = await Service.countDocuments({ isDemo: true });
    const genuineServices = totalServices - demoServices;

    res.status(200).json({
      success: true,
      summary: {
        users: { total: totalUsers, genuine: genuineUsers, demo: demoUsers },
        bookings: { total: totalBookings, genuine: genuineBookings, demo: demoBookings },
        services: { total: totalServices, genuine: genuineServices, demo: demoServices }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle or mark demo records
// @route   POST /api/admin/demo-data/mark
// @access  Private (Admin only)
exports.markRecordDemo = async (req, res, next) => {
  try {
    const { targetId, targetType, isDemo = true } = req.body;

    if (targetType === 'user') {
      await User.findByIdAndUpdate(targetId, { isDemo });
      await ProviderProfile.findOneAndUpdate({ user: targetId }, { isDemo });
    } else if (targetType === 'booking') {
      await Booking.findByIdAndUpdate(targetId, { isDemo });
    } else if (targetType === 'service') {
      await Service.findByIdAndUpdate(targetId, { isDemo });
    }

    res.status(200).json({
      success: true,
      message: `Record ${targetId} (${targetType}) marked isDemo = ${isDemo}.`
    });
  } catch (error) {
    next(error);
  }
};



