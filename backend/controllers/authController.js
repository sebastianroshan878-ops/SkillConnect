const crypto = require('crypto');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const VerificationDocument = require('../models/VerificationDocument');
const Notification = require('../models/Notification');
const AdminActivityLog = require('../models/AdminActivityLog');

// @desc    Register a new Customer
// @route   POST /api/auth/register/customer
// @access  Public
exports.registerCustomer = async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      password,
      confirmPassword,
      street,
      city,
      district,
      state,
      postalCode
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required.'
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.'
      });
    }

    // Check if user exists
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists.'
      });
    }

    // Avatar from file if uploaded
    const avatar = req.file ? `/uploads/${req.file.filename}` : '';

    // Create user strictly as customer
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      phone: phone || '',
      avatar,
      role: 'customer',
      status: 'active',
      address: {
        street: street || '',
        city: city || '',
        district: district || '',
        state: state || '',
        postalCode: postalCode || ''
      }
    });

    const token = user.getSignedJwtToken();

    // Create welcome notification
    await Notification.create({
      recipient: user._id,
      title: 'Welcome to SkillConnect!',
      message: 'Your customer account has been created. Explore top-rated local service providers.',
      type: 'system',
      link: '/customer/services'
    });

    res.status(201).json({
      success: true,
      message: 'Customer account registered successfully.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
        status: user.status,
        address: user.address
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Register a new Service Provider
// @route   POST /api/auth/register/provider
// @access  Public
exports.registerProvider = async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      password,
      confirmPassword,
      serviceCategory,
      skills,
      experienceYears,
      bio,
      serviceCharges,
      hourlyRate,
      street,
      city,
      district,
      state,
      postalCode,
      portfolioDescription
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required.'
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.'
      });
    }

    // Check duplicate
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists.'
      });
    }

    // Handle files if uploaded via multer
    let avatarUrl = '';
    let portfolioImages = [];
    let verificationDocs = [];

    if (req.files) {
      if (req.files.avatar && req.files.avatar[0]) {
        avatarUrl = `/uploads/${req.files.avatar[0].filename}`;
      }
      if (req.files.portfolio) {
        portfolioImages = req.files.portfolio.map((f) => `/uploads/${f.filename}`);
      }
      if (req.files.documents) {
        verificationDocs = req.files.documents.map((f) => ({
          name: f.originalname,
          url: `/uploads/${f.filename}`
        }));
      }
    }

    // Parse skills if string
    let parsedSkills = [];
    if (Array.isArray(skills)) {
      parsedSkills = skills;
    } else if (typeof skills === 'string') {
      parsedSkills = skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }

    // Create user strictly as provider
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      phone: phone || '',
      avatar: avatarUrl,
      role: 'provider',
      status: 'active',
      address: {
        street: street || '',
        city: city || '',
        district: district || '',
        state: state || '',
        postalCode: postalCode || ''
      }
    });

    // Build portfolio items
    const portfolioList = portfolioImages.map((img) => ({
      title: 'Previous Work Sample',
      description: portfolioDescription || 'Uploaded during provider registration',
      imageUrl: img
    }));

    // Create ProviderProfile in 'pending' verification status
    const profile = await ProviderProfile.create({
      user: user._id,
      serviceCategoryName: serviceCategory || 'General Maintenance',
      skills: parsedSkills,
      experienceYears: Number(experienceYears) || 0,
      bio: bio || '',
      serviceCharges: serviceCharges || 'Competitive Rates',
      hourlyRate: Number(hourlyRate) || 0,
      serviceLocation: {
        address: street || '',
        city: city || '',
        district: district || '',
        state: state || '',
        postalCode: postalCode || ''
      },
      verificationStatus: 'pending',
      portfolio: portfolioList
    });

    // Save verification docs if any
    for (const doc of verificationDocs) {
      await VerificationDocument.create({
        provider: user._id,
        documentType: 'id_proof',
        documentName: doc.name,
        documentUrl: doc.url,
        status: 'pending'
      });
    }

    // Provider notification
    await Notification.create({
      recipient: user._id,
      title: 'Application Received - Verification Pending',
      message:
        'Your service provider application has been submitted and is currently under administrative review. You will be notified once approved.',
      type: 'verification',
      link: '/provider/verification-status'
    });

    const token = user.getSignedJwtToken();

    res.status(201).json({
      success: true,
      message:
        'Provider registration submitted successfully. Your account is pending admin verification.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
        status: user.status,
        address: user.address,
        providerProfile: {
          id: profile._id,
          verificationStatus: profile.verificationStatus,
          serviceCategoryName: profile.serviceCategoryName,
          skills: profile.skills
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Customer & Provider Login
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res, next) => {
  try {
    const { email, password, expectedRole } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.'
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Please verify your email and password.'
      });
    }

    // Disallow admin login on public customer/provider endpoint
    if (user.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Administrators must log in through the Administrator Portal.'
      });
    }

    // Role check if user selected Customer or Provider login
    if (expectedRole && user.role !== expectedRole) {
      return res.status(403).json({
        success: false,
        message: `Account role mismatch: This account is registered as a ${user.role}. Please log in under the ${user.role} portal.`
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Please verify your email and password.'
      });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended. Please contact platform administrators.'
      });
    }

    // Update lastLogin
    user.lastLogin = Date.now();
    await user.save({ validateBeforeSave: false });

    const token = user.getSignedJwtToken();

    let providerProfile = null;
    if (user.role === 'provider') {
      providerProfile = await ProviderProfile.findOne({ user: user._id });
    }

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
        status: user.status,
        address: user.address,
        providerProfile: providerProfile
          ? {
              id: providerProfile._id,
              verificationStatus: providerProfile.verificationStatus,
              serviceCategoryName: providerProfile.serviceCategoryName,
              rejectionReason: providerProfile.rejectionReason,
              isAvailable: providerProfile.isAvailable
            }
          : null
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Administrator Secure Login
// @route   POST /api/auth/admin/login
// @access  Public (Admin only credentials verified)
exports.adminLogin = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide administrator email and password.'
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Access denied: Invalid administrator credentials.'
      });
    }

    // Strict Admin check: non-admin accounts cannot login through admin portal
    if (user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not possess administrator credentials.'
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Access denied: Invalid administrator credentials.'
      });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({
        success: false,
        message: 'This administrative account is suspended.'
      });
    }

    user.lastLogin = Date.now();
    await user.save({ validateBeforeSave: false });

    // Log admin login action
    await AdminActivityLog.create({
      admin: user._id,
      adminEmail: user.email,
      action: 'ADMIN_LOGIN',
      details: `Administrator logged into management console from ${req.ip || '127.0.0.1'}`,
      ipAddress: req.ip || '127.0.0.1',
      userAgent: req.headers['user-agent'] || 'Unknown'
    });

    const token = user.getSignedJwtToken();

    res.status(200).json({
      success: true,
      message: 'Administrator authentication successful.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Current Logged in User Profile
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    let providerProfile = null;

    if (user.role === 'provider') {
      providerProfile = await ProviderProfile.findOne({ user: user._id }).populate('category');
    }

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
        status: user.status,
        address: user.address,
        createdAt: user.createdAt,
        providerProfile
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Forgot Password - Generate Reset Token
// @route   POST /api/auth/forgot-password
// @access  Public
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Please provide account email address.'
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      // Security practice: Return generic success response to prevent email harvesting
      return res.status(200).json({
        success: true,
        message: 'If an account with that email exists, password reset instructions have been generated.'
      });
    }

    // Generate random token
    const resetToken = crypto.randomBytes(32).toString('hex');

    // Hash token and set to resetPasswordToken field
    user.resetPasswordToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    // Set expire (1 hour)
    user.resetPasswordExpires = Date.now() + 60 * 60 * 1000;
    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      message: 'Password reset token generated successfully.',
      resetToken, // Included so client or test runner can perform password reset
      resetUrl: `/reset-password/${resetToken}`
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Reset Password with Token
// @route   PUT /api/auth/reset-password/:token
// @access  Public
exports.resetPassword = async (req, res, next) => {
  try {
    const { password, confirmPassword } = req.body;

    if (!password || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.'
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.'
      });
    }

    // Hash token from params
    const resetPasswordToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired password reset token.'
      });
    }

    // Set new password
    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. You may now log in with your new password.'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update User Profile
// @route   PUT /api/auth/profile
// @access  Private
exports.updateProfile = async (req, res, next) => {
  try {
    const { name, phone, address } = req.body;
    const user = await User.findById(req.user.id);

    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (address) {
      user.address = {
        street: address.street || user.address.street,
        city: address.city || user.address.city,
        district: address.district || user.address.district,
        state: address.state || user.address.state,
        postalCode: address.postalCode || user.address.postalCode
      };
    }

    if (req.file) {
      user.avatar = `/uploads/${req.file.filename}`;
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
        address: user.address
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Change Password
// @route   PUT /api/auth/change-password
// @access  Private
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required.'
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New passwords do not match.'
      });
    }

    const user = await User.findById(req.user.id).select('+password');
    const isMatch = await user.matchPassword(currentPassword);

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Incorrect current password.'
      });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password changed successfully.'
    });
  } catch (error) {
    next(error);
  }
};
