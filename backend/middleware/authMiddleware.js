const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');

// Protect routes - verify token and attach authenticated user from database
exports.protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. Authentication token is missing.'
    });
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'skillconnect_super_secure_jwt_secret_key_2026_x89q2'
    );

    // Fetch user from DB to always validate actual DB status & role
    const user = await User.findById(decoded.id).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'The user belonging to this token no longer exists.'
      });
    }

    if (user.status === 'suspended' || user.isBanned) {
      return res.status(403).json({
        success: false,
        message: user.banReason
          ? `Your account has been suspended: ${user.banReason}`
          : 'Your account has been suspended. Please contact platform support.'
      });
    }

    if (user.status === 'deactivated') {
      return res.status(403).json({
        success: false,
        message: 'Your account is deactivated.'
      });
    }

    // Session invalidation via tokenVersion check
    if (
      decoded.tokenVersion !== undefined &&
      user.tokenVersion !== undefined &&
      decoded.tokenVersion < user.tokenVersion
    ) {
      return res.status(401).json({
        success: false,
        message: 'Session has been invalidated. Please log in again.'
      });
    }

    // Attach verified user
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Authentication session expired. Please log in again.'
      });
    }
    return res.status(401).json({
      success: false,
      message: 'Invalid authentication token.'
    });
  }
};

// Grant access to specific roles (backend role authorization check)
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: User role '${req.user ? req.user.role : 'guest'}' is not authorized to access this resource.`
      });
    }
    next();
  };
};

// Ensure provider account is verified before performing sensitive provider operations
exports.requireVerifiedProvider = async (req, res, next) => {
  if (req.user.role !== 'provider') {
    return res.status(403).json({
      success: false,
      message: 'This operation is only available for service providers.'
    });
  }

  const profile = await ProviderProfile.findOne({ user: req.user._id });
  if (!profile) {
    return res.status(404).json({
      success: false,
      message: 'Provider profile not found.'
    });
  }

  if (profile.verificationStatus !== 'verified') {
    return res.status(403).json({
      success: false,
      verificationStatus: profile.verificationStatus,
      message:
        profile.verificationStatus === 'pending'
          ? 'Your provider account is currently pending administrative verification. You cannot accept bookings until approved.'
          : `Your provider account verification was rejected. Reason: ${profile.rejectionReason || 'Documents did not meet criteria.'}`
    });
  }

  req.providerProfile = profile;
  next();
};

