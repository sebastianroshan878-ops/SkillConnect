const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    bookingNumber: {
      type: String,
      unique: true,
      index: true
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service'
    },
    serviceTitle: {
      type: String,
      default: ''
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category'
    },
    categoryName: {
      type: String,
      default: ''
    },
    bookingDate: {
      type: Date,
      required: [true, 'Booking date is required']
    },
    timeSlot: {
      type: String,
      default: '10:00 AM'
    },
    serviceAddress: {
      street: { type: String, default: '' },
      city: { type: String, default: '' },
      district: { type: String, default: '' },
      state: { type: String, default: '' },
      postalCode: { type: String, default: '' }
    },
    notes: {
      type: String,
      default: ''
    },
    workRequirement: {
      type: String,
      default: ''
    },
    referenceImages: [
      {
        url: { type: String, required: true },
        filename: { type: String, default: '' },
        uploadedAt: { type: Date, default: Date.now }
      }
    ],
    quotation: {
      visitCharge: { type: Number, default: 0 },
      labourCost: { type: Number, default: 0 },
      materialCost: { type: Number, default: 0 },
      totalAmount: { type: Number, default: 0 },
      notes: { type: String, default: '' },
      status: {
        type: String,
        enum: ['pending', 'accepted', 'rejected'],
        default: 'pending'
      },
      submittedAt: { type: Date }
    },
    status: {
      type: String,
      enum: [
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
        // Legacy fallback support
        'pending',
        'in_progress',
        'confirmed'
      ],
      default: 'REQUESTED'
    },
    // Real-Time GPS Tracking & Live Provider Location
    providerLocation: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
      lastUpdated: { type: Date, default: null },
      etaMinutes: { type: Number, default: 0 },
      heading: { type: Number, default: 0 },
      isTrackingActive: { type: Boolean, default: false }
    },
    // 6-Digit Secure Service OTP
    startOtp: {
      plainCode: { type: String, default: '' },
      codeHash: { type: String, default: '' },
      attempts: { type: Number, default: 0 },
      maxAttempts: { type: Number, default: 5 },
      expiresAt: { type: Date },
      isVerified: { type: Boolean, default: false },
      verifiedAt: { type: Date, default: null }
    },
    // Dynamic In-App Demo QR Payment Session
    demoPaymentSession: {
      sessionId: { type: String, default: '' },
      qrPayload: { type: String, default: '' },
      providerAmount: { type: Number, default: 0 },
      platformFee: { type: Number, default: 30 },
      totalAmount: { type: Number, default: 0 },
      isPaid: { type: Boolean, default: false },
      paidAt: { type: Date, default: null },
      transactionId: { type: String, default: '' },
      paymentMethod: { type: String, default: 'DEMO_UPI' },
      upiId: { type: String, default: 'skillconnect.escrow@icici' }
    },
    // Review & Rating Details
    reviewDetails: {
      rating: { type: Number, min: 1, max: 5, default: null },
      feedback: { type: String, default: '' },
      tags: [{ type: String }],
      submittedAt: { type: Date, default: null }
    },
    cancellationReason: {
      type: String,
      default: ''
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    providerAmount: {
      type: Number,
      default: 0
    },
    platformFee: {
      type: Number,
      default: 0
    },
    totalAmount: {
      type: Number,
      default: 0
    },
    // Dynamic Pricing & Distance Details
    pricingModel: {
      type: String,
      enum: ['fixed', 'per_km', 'per_hour', 'per_day', 'custom_quote', 'starting_price'],
      default: 'fixed'
    },
    distanceKm: {
      type: Number,
      default: 0
    },
    routeDetails: {
      pickupAddress: { type: String, default: '' },
      dropoffAddress: { type: String, default: '' },
      pickupCoords: [{ type: Number }],
      dropoffCoords: [{ type: Number }],
      routeDistanceKm: { type: Number, default: 0 }
    },
    pricingBreakdown: {
      minFare: { type: Number, default: 0 },
      includedKm: { type: Number, default: 1 },
      additionalKm: { type: Number, default: 0 },
      perKmRate: { type: Number, default: 15 },
      baseFare: { type: Number, default: 0 },
      platformFee: { type: Number, default: 30 },
      providerAmount: { type: Number, default: 0 },
      totalAmount: { type: Number, default: 0 }
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'refunded', 'disputed'],
      default: 'pending'
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'card', 'upi', 'netbanking', 'gpay', 'DEMO_UPI', 'DEMO_GPAY', 'DEMO_CARD', 'DEMO_NETBANKING'],
      default: 'cash'
    },
    completedAt: {
      type: Date
    },
    // OTP Service & Arrival Verification
    serviceOtp: {
      type: String,
      default: ''
    },
    isServiceOtpVerified: {
      type: Boolean,
      default: false
    },
    serviceOtpVerifiedAt: {
      type: Date
    },
    // OTP Job Completion Verification
    completionOtp: {
      type: String,
      default: ''
    },
    isCompletionOtpVerified: {
      type: Boolean,
      default: false
    },
    completionOtpVerifiedAt: {
      type: Date
    },
    // Universal engagement type
    engagementType: {
      type: String,
      enum: ['one_time', 'hourly', 'daily', 'contract', 'freelance', 'full_time', 'remote', 'on_site'],
      default: 'one_time'
    },
    // Uber-inspired safety features
    safetySharedWith: [
      {
        contactName: { type: String, default: '' },
        contactPhone: { type: String, default: '' },
        sharedAt: { type: Date, default: Date.now }
      }
    ],
    dispute: {
      isDisputed: { type: Boolean, default: false },
      reason: { type: String, default: '' },
      filedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      filedAt: { type: Date },
      resolution: { type: String, default: '' },
      resolvedAt: { type: Date }
    },
    // Audit timeline of all status changes
    statusHistory: [
      {
        status: { type: String, required: true },
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        note: { type: String, default: '' },
        timestamp: { type: Date, default: Date.now }
      }
    ],
    isDemo: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

bookingSchema.pre('save', function (next) {
  if (!this.bookingNumber) {
    const random = Math.floor(100000 + Math.random() * 900000);
    this.bookingNumber = `BK-${Date.now().toString().slice(-4)}-${random}`;
  }
  // Automatically generate 6-digit service arrival OTP if not present
  if (!this.serviceOtp) {
    this.serviceOtp = String(Math.floor(100000 + Math.random() * 900000));
  }
  if (!this.startOtp || !this.startOtp.plainCode) {
    const otp = this.serviceOtp || String(Math.floor(100000 + Math.random() * 900000));
    this.startOtp = {
      plainCode: otp,
      codeHash: otp,
      attempts: 0,
      maxAttempts: 5,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      isVerified: false
    };
  }
  // Automatically generate 6-digit completion OTP if not present
  if (!this.completionOtp) {
    this.completionOtp = String(Math.floor(100000 + Math.random() * 900000));
  }
  next();
});

bookingSchema.index({ customer: 1, createdAt: -1 });
bookingSchema.index({ provider: 1, status: 1 });
bookingSchema.index({ status: 1 });

module.exports = mongoose.model('Booking', bookingSchema);

