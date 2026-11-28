const mongoose = require('mongoose');

const subcategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Subcategory name is required'],
      trim: true
    },
    description: {
      type: String,
      default: ''
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide category name'],
      unique: true,
      trim: true
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true
    },
    description: {
      type: String,
      default: ''
    },
    icon: {
      type: String,
      default: 'Wrench'
    },
    image: {
      type: String,
      default: ''
    },
    isActive: {
      type: Boolean,
      default: true
    },
    industryGroup: {
      type: String,
      default: 'Home & Maintenance'
    },
    // Dynamic Job-Based Requirements & Pricing
    requiresResume: {
      type: Boolean,
      default: false
    },
    pricingModel: {
      type: String,
      enum: ['fixed', 'per_km', 'per_hour', 'per_day', 'custom_quote', 'starting_price'],
      default: 'fixed'
    },
    pricingConfig: {
      minFare: { type: Number, default: 30 }, // ₹30 minimum charge for 1st KM
      includedKm: { type: Number, default: 1 }, // 1st KM included in base fare
      perKmRate: { type: Number, default: 15 }, // ₹15 for each additional KM
      defaultHourlyRate: { type: Number, default: 150 },
      defaultDailyRate: { type: Number, default: 1000 },
      defaultFixedPrice: { type: Number, default: 500 },
      minimumStartingPrice: { type: Number, default: 250 },
      waitingChargePerMinute: { type: Number, default: 2 },
      extraCharges: [{ label: String, amount: Number }]
    },
    requiredDocuments: [{
      type: String // 'driving_license', 'qualification_certificate', 'experience_certificate', 'resume', 'id_proof'
    }],
    requiresVehicleDetails: {
      type: Boolean,
      default: false
    },
    identityVerificationRequired: {
      type: Boolean,
      default: true
    },
    suggestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    isApproved: {
      type: Boolean,
      default: true
    },
    subcategories: [subcategorySchema],
    sortOrder: {
      type: Number,
      default: 0
    }
  },
  { timestamps: true }
);

categorySchema.pre('save', function (next) {
  if (this.isModified('name') || !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
  }
  next();
});

module.exports = mongoose.model('Category', categorySchema);

