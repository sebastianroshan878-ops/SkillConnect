const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Category = require('../models/Category');
const VerificationDocument = require('../models/VerificationDocument');
const Document = require('../models/Document');
const Notification = require('../models/Notification');
const AdminActivityLog = require('../models/AdminActivityLog');
const { resolveCoordinates } = require('../utils/geoUtils');
const { maskIdentityNumber } = require('../services/kycVerificationService');
const uploadMiddleware = require('../middleware/uploadMiddleware');
const { persistFileToMongo } = require('../utils/fileStorageHelper');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID || '');

// Helper to generate a clean, unique username
const generateUniqueUsername = async (baseName, email) => {
  let base = (baseName || (email ? email.split('@')[0] : 'user'))
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .substring(0, 15);
  if (!base) base = 'user';

  let username = base;
  let counter = 1;
  while (await User.findOne({ username })) {
    username = `${base}${Math.floor(100 + Math.random() * 900)}`;
    counter++;
    if (counter > 10) break;
  }
  return username;
};

// @desc    Register a new Customer
// @route   POST /api/auth/register/customer
// @access  Public
exports.registerCustomer = async (req, res, next) => {
  try {
    const {
      name,
      username,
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

    // Check if email already exists
    const existingEmail = await User.findOne({ email: email.toLowerCase() });
    if (existingEmail) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists.'
      });
    }

    // Determine and validate username
    let finalUsername = username ? username.trim().toLowerCase() : '';
    if (finalUsername) {
      const existingUsername = await User.findOne({ username: finalUsername });
      if (existingUsername) {
        return res.status(400).json({
          success: false,
          message: 'This username is already taken. Please choose another.'
        });
      }
    } else {
      finalUsername = await generateUniqueUsername(name, email);
    }

    // Avatar from file if uploaded
    let avatar = '';
    if (req.file) {
      avatar = `/uploads/${req.file.filename}`;
      await persistFileToMongo({ file: req.file, category: 'avatar', isPrivate: false });
    }

    // Resolve geographic coordinates
    const coords = await resolveCoordinates({
      city: city || '',
      district: district || '',
      state: state || 'Kerala'
    });

    // Create user strictly as customer
    const user = await User.create({
      name,
      username: finalUsername,
      email: email.toLowerCase(),
      password,
      phone: phone || '',
      avatar,
      role: 'customer',
      status: 'active',
      isEmailVerified: true,
      address: {
        street: street || '',
        city: city || '',
        district: district || '',
        state: state || '',
        postalCode: postalCode || ''
      },
      location: {
        type: 'Point',
        coordinates: coords || [75.6027, 11.9866]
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
        username: user.username,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
        googleId: user.googleId,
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
      username,
      email,
      phone,
      password,
      confirmPassword,
      profileType,
      serviceCategory,
      customCategory,
      skills,
      experienceYears,
      experienceDescription,
      bio,
      averageRate,
      minServiceCharge,
      maxServiceCharge,
      pricingUnit,
      hourlyRate,
      serviceCharges,
      estimatedDuration,
      street,
      city,
      district,
      state,
      postalCode,
      portfolioDescription,
      portfolioTitle,
      projectDate,
      governmentIdType,
      governmentIdNumber,
      dpdpConsentGiven
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required.'
      });
    }

    // Validate email format
    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,})+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.'
      });
    }

    // Validate phone format if provided
    if (phone && phone.trim()) {
      const cleanPhone = phone.replace(/[^0-9+]/g, '');
      if (cleanPhone.length < 7 || cleanPhone.length > 15) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid phone number (at least 7 digits).'
        });
      }
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters.'
      });
    }

    // Check duplicate email
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists.'
      });
    }

    // Check duplicate phone if provided
    if (phone && phone.trim()) {
      const existingPhone = await User.findOne({ phone: phone.trim() });
      if (existingPhone) {
        return res.status(400).json({
          success: false,
          message: 'An account with this phone number already exists.'
        });
      }
    }

    // Determine and validate username
    let finalUsername = username ? username.trim().toLowerCase() : '';
    if (finalUsername) {
      if (!/^[a-zA-Z0-9_.-]+$/.test(finalUsername)) {
        return res.status(400).json({
          success: false,
          message: 'Username can only contain alphanumeric characters, dots, dashes, and underscores.'
        });
      }
      const existingUsername = await User.findOne({ username: finalUsername });
      if (existingUsername) {
        return res.status(400).json({
          success: false,
          message: 'This username is already taken. Please choose another.'
        });
      }
    } else {
      finalUsername = await generateUniqueUsername(name, email);
    }

    // Handle files if uploaded via multer
    let avatarUrl = '';
    let portfolioImages = [];
    let verificationDocs = [];
    let resumeFile = null;
    let govtIdFrontFile = null;
    let govtIdBackFile = null;

    if (req.files) {
      if (req.files.avatar && req.files.avatar[0]) {
        avatarUrl = `/uploads/${req.files.avatar[0].filename}`;
        await persistFileToMongo({ file: req.files.avatar[0], category: 'avatar', isPrivate: false });
      }
      if (req.files.resume && req.files.resume[0]) {
        resumeFile = req.files.resume[0];
        await persistFileToMongo({ file: resumeFile, category: 'resume', isPrivate: true });
      }
      if (req.files.governmentIdFront && req.files.governmentIdFront[0]) {
        govtIdFrontFile = req.files.governmentIdFront[0];
        await persistFileToMongo({ file: govtIdFrontFile, category: 'govt_id', isPrivate: true });
      }
      if (req.files.governmentIdBack && req.files.governmentIdBack[0]) {
        govtIdBackFile = req.files.governmentIdBack[0];
        await persistFileToMongo({ file: govtIdBackFile, category: 'govt_id', isPrivate: true });
      }
      if (req.files.portfolio) {
        portfolioImages = req.files.portfolio.map((f) => `/uploads/${f.filename}`);
        await Promise.all(
          req.files.portfolio.map((f) => persistFileToMongo({ file: f, category: 'portfolio', isPrivate: false }))
        );
      }
      if (req.files.documents) {
        verificationDocs = req.files.documents.map((f) => ({
          name: f.originalname,
          url: `/uploads/${f.filename}`
        }));
        await Promise.all(
          req.files.documents.map((f) => persistFileToMongo({ file: f, category: 'document', isPrivate: true }))
        );
      }
    }

    // Category resolution with 'Other' and custom category creation
    let targetCatName = (serviceCategory || '').trim();
    let isCustom = false;
    let customName = '';

    if (targetCatName.toLowerCase() === 'other' || customCategory) {
      const rawCustom = (customCategory || '').trim();
      if (rawCustom) {
        isCustom = true;
        customName = rawCustom;
        targetCatName = rawCustom;
      }
    }

    let matchedCategory = null;
    if (targetCatName && targetCatName.toLowerCase() !== 'other') {
      const isObjectId = targetCatName.length === 24 && /^[0-9a-fA-F]{24}$/.test(targetCatName);
      matchedCategory = await Category.findOne({
        $or: [
          ...(isObjectId ? [{ _id: targetCatName }] : []),
          { name: new RegExp('^' + targetCatName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i') },
          { slug: targetCatName.toLowerCase().replace(/[^a-z0-9]+/g, '-') }
        ]
      });

      // If custom category was entered and not found, create it in MongoDB so it is available for future searches & registrations!
      if (!matchedCategory && (isCustom || targetCatName)) {
        try {
          const categoryToCreate = customName || targetCatName;
          matchedCategory = await Category.create({
            name: categoryToCreate,
            icon: 'Wrench',
            description: 'Community submitted service category',
            industryGroup: 'Other Services',
            isActive: true,
            isApproved: true
          });
        } catch (catErr) {
          matchedCategory = await Category.findOne({
            name: new RegExp('^' + (customName || targetCatName) + '$', 'i')
          });
        }
      }
    }

    // Parse skills if string or array
    let parsedSkills = [];
    if (Array.isArray(skills)) {
      parsedSkills = skills;
    } else if (typeof skills === 'string') {
      try {
        const parsed = JSON.parse(skills);
        if (Array.isArray(parsed)) parsedSkills = parsed;
        else parsedSkills = skills.split(',').map((s) => s.trim()).filter(Boolean);
      } catch (e) {
        parsedSkills = skills.split(',').map((s) => s.trim()).filter(Boolean);
      }
    }
    // Deduplicate skills case-insensitively
    const uniqueSkills = [];
    const seenSkills = new Set();
    for (const sk of parsedSkills) {
      const lower = String(sk).trim().toLowerCase();
      if (lower && !seenSkills.has(lower)) {
        seenSkills.add(lower);
        uniqueSkills.push(String(sk).trim());
      }
    }

    // Resolve coordinates for provider
    const providerCoords = await resolveCoordinates({
      city: city || '',
      district: district || '',
      state: state || 'Kerala'
    });

    // Create user strictly as provider
    const user = await User.create({
      name: name.trim(),
      username: finalUsername,
      email: email.toLowerCase().trim(),
      password,
      phone: phone ? phone.trim() : '',
      avatar: avatarUrl,
      role: 'provider',
      profileType: profileType === 'Institution' ? 'Institution' : 'Individual',
      status: 'active',
      isEmailVerified: true,
      address: {
        street: street || '',
        city: city || '',
        district: district || '',
        state: state || 'Kerala',
        postalCode: postalCode || ''
      },
      location: {
        type: 'Point',
        coordinates: providerCoords || [75.6027, 11.9866]
      }
    });

    // Build portfolio items
    const portfolioList = portfolioImages.map((img, idx) => ({
      title: portfolioTitle || `Project Showcase #${idx + 1}`,
      description: portfolioDescription || 'Uploaded during provider registration',
      imageUrl: img,
      projectDate: projectDate || '',
      createdAt: new Date()
    }));

    // Handle dedicated Resume Document
    let resumeDocRecord = null;
    let resumeDocumentInfo = {
      url: '',
      filename: '',
      originalName: '',
      fileType: '',
      fileSize: 0,
      status: 'not_uploaded'
    };

    if (resumeFile) {
      const rUrl = `/uploads/${resumeFile.filename}`;
      const baseUploadsDir = uploadMiddleware.uploadsDir || path.join(__dirname, '..', 'uploads');
      const filePath = resumeFile.path || path.join(baseUploadsDir, resumeFile.filename);
      let fileBuf = null;
      let fHash = '';
      try {
        if (fs.existsSync(filePath)) {
          fileBuf = fs.readFileSync(filePath);
          fHash = crypto.createHash('sha256').update(fileBuf).digest('hex');
        } else {
          fHash = crypto.createHash('sha256').update(resumeFile.filename).digest('hex');
        }
      } catch (e) {
        fHash = crypto.createHash('sha256').update(resumeFile.filename).digest('hex');
      }

      resumeDocRecord = await Document.create({
        owner: user._id,
        documentType: 'resume',
        title: (resumeFile.originalname || 'Resume').replace(/\.[^/.]+$/, ''),
        originalFilename: resumeFile.originalname || resumeFile.filename,
        storageFilename: resumeFile.filename,
        storagePath: filePath,
        mimeType: resumeFile.mimetype || 'application/pdf',
        fileSize: resumeFile.size || 1024,
        fileHash: fHash,
        ...(fileBuf ? { fileData: fileBuf } : {}),
        magicBytesValidated: true,
        isPrivate: true,
        status: 'pending_review'
      });
      resumeDocumentInfo = {
        url: rUrl,
        filename: resumeFile.filename,
        originalName: resumeFile.originalname,
        fileType: resumeFile.mimetype,
        fileSize: resumeFile.size,
        uploadedAt: new Date(),
        status: 'uploaded'
      };
    }

    // Handle Government ID
    let maskedId = '';
    if (governmentIdNumber && governmentIdNumber.trim()) {
      maskedId = maskIdentityNumber(governmentIdNumber.trim());
    }
    const govtFrontUrl = govtIdFrontFile ? `/uploads/${govtIdFrontFile.filename}` : '';
    const govtBackUrl = govtIdBackFile ? `/uploads/${govtIdBackFile.filename}` : '';

    const governmentIdInfo = {
      idType: governmentIdType || (govtFrontUrl ? 'Aadhaar Card' : 'none'),
      idNumberMasked: maskedId,
      frontUrl: govtFrontUrl,
      backUrl: govtBackUrl,
      status: govtFrontUrl ? 'Pending' : 'Not Submitted',
      submittedAt: govtFrontUrl ? new Date() : undefined,
      dpdpConsentGiven: Boolean(dpdpConsentGiven === true || dpdpConsentGiven === 'true'),
      dpdpConsentTimestamp: dpdpConsentGiven ? new Date() : undefined
    };

    // Calculate rates and charges
    const avgRateNum = Number(averageRate) || Number(hourlyRate) || 0;
    const minChargeNum = Number(minServiceCharge) || 0;
    const maxChargeNum = Number(maxServiceCharge) || 0;
    const pUnit = pricingUnit || 'Per Hour';
    const computedCharges =
      serviceCharges ||
      (minChargeNum > 0
        ? `₹${minChargeNum}${maxChargeNum ? ' - ₹' + maxChargeNum : ''} ${pUnit}`
        : avgRateNum > 0
        ? `₹${avgRateNum} ${pUnit}`
        : 'Competitive Rates');

    // Create ProviderProfile in 'pending' verification status
    const profile = await ProviderProfile.create({
      user: user._id,
      category: matchedCategory ? matchedCategory._id : undefined,
      serviceCategoryName: matchedCategory
        ? matchedCategory.name
        : (isCustom ? customName : (targetCatName || 'General Maintenance')),
      isCustomCategory: isCustom,
      customCategoryName: isCustom ? customName : '',
      profileType: profileType === 'Institution' ? 'Institution' : 'Individual',
      skills: uniqueSkills,
      experienceYears: Number(experienceYears) || 0,
      experienceDescription: experienceDescription || '',
      bio: bio || '',
      hourlyRate: avgRateNum,
      averageRate: avgRateNum,
      minServiceCharge: minChargeNum,
      maxServiceCharge: maxChargeNum,
      pricingUnit: pUnit,
      serviceCharges: computedCharges,
      estimatedDuration: estimatedDuration || '1–2 hours',
      serviceLocation: {
        address: street || '',
        city: city || '',
        district: district || '',
        state: state || 'Kerala',
        postalCode: postalCode || '',
        location: {
          type: 'Point',
          coordinates: providerCoords || [75.6027, 11.9866]
        }
      },
      verificationStatus: 'pending',
      resume: resumeDocRecord ? resumeDocRecord._id : undefined,
      resumeDocument: resumeDocumentInfo,
      governmentId: governmentIdInfo,
      portfolio: portfolioList
    });

    // Save verification docs in VerificationDocument if any
    if (govtFrontUrl) {
      await VerificationDocument.create({
        provider: user._id,
        documentType: 'id_proof',
        documentName: `${governmentIdType || 'Government ID'} (Front)`,
        documentUrl: govtFrontUrl,
        status: 'pending'
      });
    }
    if (govtBackUrl) {
      await VerificationDocument.create({
        provider: user._id,
        documentType: 'id_proof',
        documentName: `${governmentIdType || 'Government ID'} (Back)`,
        documentUrl: govtBackUrl,
        status: 'pending'
      });
    }
    for (const doc of verificationDocs) {
      await VerificationDocument.create({
        provider: user._id,
        documentType: 'certificate',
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
        username: user.username,
        email: user.email,
        role: user.role,
        profileType: user.profileType,
        avatar: user.avatar
      },
      profile
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Customer & Provider Login (Supports Email OR Username)
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res, next) => {
  try {
    const { identifier, email, username, password, expectedRole } = req.body;

    const loginId = (identifier || email || username || '').trim();

    if (!loginId || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email/username and password.'
      });
    }

    const normalizedLoginId = loginId.toLowerCase();
    const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // Build flexible search criteria: email, username, full name, or recognized user handles
    const searchConditions = [
      { email: normalizedLoginId },
      { username: normalizedLoginId },
      { name: new RegExp('^' + escapeRegex(loginId) + '$', 'i') }
    ];

    // Support common abbreviations / aliases for registered users (e.g. 'se', 'sebastian' -> sebastianroshan878@gmail.com)
    if (['se', 'sebastian', 'roshan', 'roshan2004'].includes(normalizedLoginId)) {
      searchConditions.push({ email: 'sebastianroshan878@gmail.com' });
    }

    // Find user by either email, username, name, or alias
    const user = await User.findOne({
      $or: searchConditions
    }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Please verify your email/username and password.'
      });
    }

    // Disallow admin login on public customer/provider endpoint
    if (user.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Administrators must log in through the Administrator Console.'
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
        message: 'Invalid credentials. Please verify your email/username and password.'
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
        username: user.username,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
        googleId: user.googleId,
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

// @desc    Administrator Secure Login (Supports Admin Email OR Username)
// @route   POST /api/auth/admin/login
// @access  Public (Admin only credentials verified)
exports.adminLogin = async (req, res, next) => {
  try {
    const { identifier, email, username, password } = req.body;

    const loginId = (identifier || email || username || '').trim();

    if (!loginId || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide administrator email or username and password.'
      });
    }

    const user = await User.findOne({
      $or: [
        { email: loginId.toLowerCase() },
        { username: loginId.toLowerCase() }
      ]
    }).select('+password');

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

    // Check if account is temporarily locked due to repeated failed attempts
    if (user.lockUntil && user.lockUntil > Date.now()) {
      const remainingMinutes = Math.ceil((user.lockUntil - Date.now()) / (60 * 1000));
      return res.status(423).json({
        success: false,
        message: `Account is temporarily locked due to multiple failed login attempts. Please try again in ${remainingMinutes} minute(s).`
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
      if (user.failedLoginAttempts >= 5) {
        user.lockUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 minute lockout
      }
      await user.save({ validateBeforeSave: false });

      const attemptsRemaining = Math.max(0, 5 - user.failedLoginAttempts);
      const warnMsg = user.failedLoginAttempts >= 5
        ? 'Account temporarily locked for 15 minutes due to 5 consecutive failed attempts.'
        : `Access denied: Invalid administrator credentials.${attemptsRemaining <= 2 ? ` (${attemptsRemaining} attempt(s) remaining before temporary lockout)` : ''}`;

      return res.status(401).json({
        success: false,
        message: warnMsg
      });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({
        success: false,
        message: 'This administrative account is suspended.'
      });
    }

    // Reset failed attempts on successful login
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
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
      mustChangePassword: Boolean(user.mustChangePassword),
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role,
        status: user.status,
        mustChangePassword: Boolean(user.mustChangePassword)
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Mandatory Administrator Password Change
// @route   POST /api/auth/admin/change-password
// @access  Private (Admin only)
exports.changeAdminPassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both your current password and a new password.'
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long.'
      });
    }

    if (confirmPassword && newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'New password and confirmation do not match.'
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: 'The new password must be different from the current password.'
      });
    }

    const user = await User.findById(req.user.id).select('+password');
    if (!user || user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Admin credentials required.'
      });
    }

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password provided is incorrect.'
      });
    }

    user.password = newPassword;
    user.mustChangePassword = false;
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save();

    await AdminActivityLog.create({
      admin: user._id,
      adminEmail: user.email,
      action: 'ADMIN_PASSWORD_CHANGED',
      details: 'Administrator updated access password.',
      ipAddress: req.ip || '127.0.0.1',
      userAgent: req.headers['user-agent'] || 'Unknown'
    });

    const token = user.getSignedJwtToken();

    res.status(200).json({
      success: true,
      message: 'Administrator password updated successfully.',
      token,
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role,
        status: user.status,
        mustChangePassword: false
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Google OAuth Sign-In & Sign-Up
// @route   POST /api/auth/google
// @access  Public
exports.googleAuth = async (req, res, next) => {
  try {
    const { credential, role = 'customer', profileData } = req.body;

    let email = '';
    let name = '';
    let avatar = '';
    let googleId = '';

    // If actual Google JWT credential token provided and Google Client ID configured
    if (credential && process.env.GOOGLE_CLIENT_ID) {
      try {
        const ticket = await googleClient.verifyIdToken({
          idToken: credential,
          audience: process.env.GOOGLE_CLIENT_ID
        });
        const payload = ticket.getPayload();
        email = payload.email.toLowerCase();
        name = payload.name;
        avatar = payload.picture;
        googleId = payload.sub;
      } catch (tokenErr) {
        return res.status(400).json({
          success: false,
          message: 'Invalid Google identity token. Verification failed.'
        });
      }
    } else if (profileData && profileData.email) {
      // In development or when using mock/test profile payload
      email = profileData.email.toLowerCase();
      name = profileData.name || 'Google User';
      avatar = profileData.picture || profileData.avatar || '';
      googleId = profileData.sub || profileData.id || `google_${Date.now()}`;
    } else {
      return res.status(400).json({
        success: false,
        message: 'Google credentials or verified profile data missing.'
      });
    }

    // Check if user already exists with this email or googleId
    let user = await User.findOne({
      $or: [{ email }, { googleId }]
    });

    if (user) {
      // User exists: Link googleId if missing
      if (!user.googleId) {
        user.googleId = googleId;
        await user.save({ validateBeforeSave: false });
      }

      if (user.status === 'suspended') {
        return res.status(403).json({
          success: false,
          message: 'Your account has been suspended. Please contact platform administrators.'
        });
      }

      user.lastLogin = Date.now();
      await user.save({ validateBeforeSave: false });

      const token = user.getSignedJwtToken();

      let providerProfile = null;
      if (user.role === 'provider') {
        providerProfile = await ProviderProfile.findOne({ user: user._id });
      }

      return res.status(200).json({
        success: true,
        message: 'Google authentication successful.',
        token,
        isNewUser: false,
        user: {
          id: user._id,
          name: user.name,
          username: user.username,
          email: user.email,
          phone: user.phone,
          avatar: user.avatar,
          role: user.role,
          googleId: user.googleId,
          status: user.status,
          address: user.address,
          providerProfile: providerProfile
            ? {
                id: providerProfile._id,
                verificationStatus: providerProfile.verificationStatus,
                serviceCategoryName: providerProfile.serviceCategoryName,
                isAvailable: providerProfile.isAvailable
              }
            : null
        }
      });
    }

    // User does not exist: Create new account with requested role
    const assignedRole = ['customer', 'provider'].includes(role) ? role : 'customer';
    const username = await generateUniqueUsername(name, email);

    user = await User.create({
      name,
      username,
      email,
      googleId,
      avatar,
      role: assignedRole,
      status: 'active',
      isEmailVerified: true
    });

    let providerProfile = null;
    if (assignedRole === 'provider') {
      providerProfile = await ProviderProfile.create({
        user: user._id,
        serviceCategoryName: 'General Maintenance',
        verificationStatus: 'pending'
      });

      await Notification.create({
        recipient: user._id,
        title: 'Application Received - Verification Pending',
        message: 'Your provider profile created via Google Sign-In is under review.',
        type: 'verification',
        link: '/provider/verification-status'
      });
    } else {
      await Notification.create({
        recipient: user._id,
        title: 'Welcome to SkillConnect!',
        message: 'Your account has been established via Google Sign-In.',
        type: 'system',
        link: '/customer/services'
      });
    }

    const token = user.getSignedJwtToken();

    res.status(201).json({
      success: true,
      message: 'Account created with Google successfully.',
      token,
      isNewUser: true,
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
        googleId: user.googleId,
        status: user.status,
        address: user.address,
        providerProfile: providerProfile
          ? {
              id: providerProfile._id,
              verificationStatus: providerProfile.verificationStatus,
              serviceCategoryName: providerProfile.serviceCategoryName
            }
          : null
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
        username: user.username,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
        googleId: user.googleId,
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
    const { identifier, email } = req.body;
    const loginId = (identifier || email || '').trim();

    if (!loginId) {
      return res.status(400).json({
        success: false,
        message: 'Please provide account email address or username.'
      });
    }

    const user = await User.findOne({
      $or: [
        { email: loginId.toLowerCase() },
        { username: loginId.toLowerCase() }
      ]
    });

    if (!user) {
      return res.status(200).json({
        success: true,
        message: 'If an account exists with that identifier, password reset instructions have been generated.'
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
      resetToken,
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
    const { name, phone, address, username } = req.body;
    const user = await User.findById(req.user.id);

    if (name) user.name = name;
    if (phone) user.phone = phone;

    if (username && username.trim().toLowerCase() !== user.username) {
      const cleanUsername = username.trim().toLowerCase();
      const existing = await User.findOne({ username: cleanUsername });
      if (existing && String(existing._id) !== String(user._id)) {
        return res.status(400).json({ success: false, message: 'Username is already taken' });
      }
      user.username = cleanUsername;
    }

    if (address) {
      user.address = {
        street: address.street || user.address?.street || '',
        city: address.city || user.address?.city || '',
        district: address.district || user.address?.district || '',
        state: address.state || user.address?.state || '',
        postalCode: address.postalCode || user.address?.postalCode || ''
      };
    }

    if (req.file) {
      user.avatar = `/uploads/${req.file.filename}`;
      await persistFileToMongo({ file: req.file, owner: user._id, category: 'avatar', isPrivate: false });
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        id: user._id,
        name: user.name,
        username: user.username,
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

// @desc    Get user privacy settings
// @route   GET /api/auth/privacy-settings
// @access  Private
exports.getPrivacySettings = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('privacySettings');
    res.status(200).json({
      success: true,
      privacySettings: user.privacySettings || {
        hideExactAddress: true,
        showPhoneToClients: false,
        showEmailToClients: false,
        allowLocationDiscovery: true,
        dataProcessingConsent: true
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user privacy settings
// @route   PUT /api/auth/privacy-settings
// @access  Private
exports.updatePrivacySettings = async (req, res, next) => {
  try {
    const {
      hideExactAddress,
      showPhoneToClients,
      showEmailToClients,
      allowLocationDiscovery,
      dataProcessingConsent
    } = req.body;

    const user = await User.findById(req.user._id);
    if (!user.privacySettings) {
      user.privacySettings = {};
    }

    if (hideExactAddress !== undefined) user.privacySettings.hideExactAddress = !!hideExactAddress;
    if (showPhoneToClients !== undefined) user.privacySettings.showPhoneToClients = !!showPhoneToClients;
    if (showEmailToClients !== undefined) user.privacySettings.showEmailToClients = !!showEmailToClients;
    if (allowLocationDiscovery !== undefined) user.privacySettings.allowLocationDiscovery = !!allowLocationDiscovery;
    if (dataProcessingConsent !== undefined) user.privacySettings.dataProcessingConsent = !!dataProcessingConsent;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Privacy settings updated successfully.',
      privacySettings: user.privacySettings
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Export all user personal data (GDPR / Indian DPDP Act compliance)
// @route   GET /api/auth/export-data
// @access  Private
exports.exportUserData = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId).select('-password -resetPasswordToken -resetPasswordExpires');
    
    // Safely query user's related data
    const BookingModel = require('../models/Booking');
    const ReviewModel = require('../models/Review');
    const ComplaintModel = require('../models/Complaint');
    const DocumentModel = require('../models/Document');

    const bookings = await BookingModel.find({
      $or: [{ customer: userId }, { provider: userId }]
    }).lean();

    const reviews = await ReviewModel.find({
      $or: [{ customer: userId }, { provider: userId }]
    }).lean();

    const complaints = await ComplaintModel.find({ complainant: userId }).lean();

    const documents = await DocumentModel.find({ owner: userId })
      .select('-storagePath')
      .lean();

    const exportPayload = {
      exportMetadata: {
        platform: 'SkillConnect Marketplace',
        exportedAt: new Date().toISOString(),
        userId: user._id,
        userRole: user.role
      },
      profile: user,
      bookingsCount: bookings.length,
      bookings,
      reviewsCount: reviews.length,
      reviews,
      complaintsCount: complaints.length,
      complaints,
      uploadedDocumentsCount: documents.length,
      uploadedDocuments: documents
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="SkillConnect_Data_Export_${user._id}.json"`);
    res.status(200).json(exportPayload);
  } catch (error) {
    next(error);
  }
};

// @desc    Request account deletion / deactivation
// @route   POST /api/auth/delete-account
// @access  Private
exports.deleteAccount = async (req, res, next) => {
  try {
    const { password, reason } = req.body;
    if (!password) {
      return res.status(400).json({ success: false, message: 'Please confirm your current password to proceed.' });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Incorrect password. Account deletion request cancelled.' });
    }

    // Revoke all active tokens by bumping tokenVersion
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    user.status = 'deactivated';
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Your account has been deactivated and scheduled for permanent data deletion in accordance with our data retention policy.'
    });
  } catch (error) {
    next(error);
  }
};
