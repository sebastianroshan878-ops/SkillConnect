const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide full name'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters']
    },
    username: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      minlength: [2, 'Username must be at least 2 characters'],
      maxlength: [30, 'Username cannot exceed 30 characters'],
      match: [/^[a-zA-Z0-9_.-]+$/, 'Username can only contain alphanumeric characters, dots, dashes, and underscores']
    },
    email: {
      type: String,
      required: [true, 'Please provide an email address'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,})+$/,
        'Please provide a valid email address'
      ]
    },
    googleId: {
      type: String,
      default: ''
    },
    isEmailVerified: {
      type: Boolean,
      default: true
    },
    password: {
      type: String,
      required: function () {
        return !this.googleId;
      },
      minlength: [6, 'Password must be at least 6 characters'],
      select: false
    },
    role: {
      type: String,
      enum: {
        values: ['customer', 'provider', 'admin'],
        message: 'Role must be customer, provider, or admin'
      },
      default: 'customer'
    },
    profileType: {
      type: String,
      enum: ['Individual', 'Institution'],
      default: 'Individual'
    },
    phone: {
      type: String,
      trim: true,
      default: ''
    },
    avatar: {
      type: String,
      default: ''
    },
    address: {
      street: { type: String, default: '' },
      city: { type: String, default: '' },
      district: { type: String, default: '' },
      state: { type: String, default: '' },
      postalCode: { type: String, default: '' },
      country: { type: String, default: 'India' }
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [75.6027, 11.9866] // Default Ulikkal, Kannur, Kerala coordinates
      }
    },
    privacySettings: {
      hideExactAddress: { type: Boolean, default: true },
      showPhoneToClients: { type: Boolean, default: false },
      showEmailToClients: { type: Boolean, default: false },
      allowLocationDiscovery: { type: Boolean, default: true },
      dataProcessingConsent: { type: Boolean, default: true }
    },
    status: {
      type: String,
      enum: ['active', 'suspended', 'deactivated'],
      default: 'active'
    },
    suspensionReason: {
      type: String,
      default: ''
    },
    suspendedAt: {
      type: Date
    },
    suspendedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    isBanned: {
      type: Boolean,
      default: false
    },
    banReason: {
      type: String,
      default: ''
    },
    bannedAt: {
      type: Date
    },
    bannedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    mustChangePassword: {
      type: Boolean,
      default: false
    },
    failedLoginAttempts: {
      type: Number,
      default: 0
    },
    lockUntil: {
      type: Date
    },
    tokenVersion: {
      type: Number,
      default: 0
    },
    lastLogin: {
      type: Date
    },
    resetPasswordToken: {
      type: String
    },
    resetPasswordExpires: {
      type: Date
    },
    preferredLanguage: {
      type: String,
      enum: ['en', 'ml', 'hi'],
      default: 'en'
    },
    resume: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document'
    },
    verificationBadges: {
      emailVerified: { type: Boolean, default: true },
      phoneVerified: { type: Boolean, default: false },
      identityVerified: { type: Boolean, default: false }
    },
    isDemo: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

// Indexes
userSchema.index({ role: 1, status: 1 });
userSchema.index({ location: '2dsphere' });

// Encrypt password using bcrypt before save
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password
userSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password) return false;
  return await bcrypt.compare(enteredPassword, this.password);
};

// Sign JWT and return
userSchema.methods.getSignedJwtToken = function () {
  return jwt.sign(
    {
      id: this._id,
      role: this.role,
      email: this.email,
      username: this.username || '',
      name: this.name
    },
    process.env.JWT_SECRET || 'skillconnect_super_secure_jwt_secret_key_2026_x89q2',
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    }
  );
};

module.exports = mongoose.model('User', userSchema);
