const mongoose = require('mongoose');

const providerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category'
    },
    serviceCategoryName: {
      type: String,
      default: ''
    },
    skills: {
      type: [String],
      default: []
    },
    experienceYears: {
      type: Number,
      default: 0,
      min: 0
    },
    bio: {
      type: String,
      default: ''
    },
    serviceLocation: {
      address: { type: String, default: '' },
      city: { type: String, default: '' },
      district: { type: String, default: '' },
      state: { type: String, default: '' },
      postalCode: { type: String, default: '' }
    },
    hourlyRate: {
      type: Number,
      default: 0
    },
    startingPrice: {
      type: Number,
      default: 0
    },
    serviceCharges: {
      type: String,
      default: ''
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending'
    },
    rejectionReason: {
      type: String,
      default: ''
    },
    verifiedAt: {
      type: Date
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    isAvailable: {
      type: Boolean,
      default: true
    },
    availabilitySchedule: {
      days: {
        type: [String],
        default: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
      },
      startTime: { type: String, default: '09:00' },
      endTime: { type: String, default: '18:00' }
    },
    portfolio: [
      {
        title: { type: String, default: '' },
        description: { type: String, default: '' },
        imageUrl: { type: String, default: '' },
        createdAt: { type: Date, default: Date.now }
      }
    ],
    certificates: [
      {
        title: { type: String, default: '' },
        fileUrl: { type: String, default: '' },
        issuedBy: { type: String, default: '' },
        issuedYear: { type: Number }
      }
    ],
    ratings: {
      average: { type: Number, default: 0, min: 0, max: 5 },
      count: { type: Number, default: 0 }
    },
    stats: {
      totalJobs: { type: Number, default: 0 },
      pendingRequests: { type: Number, default: 0 },
      acceptedJobs: { type: Number, default: 0 },
      completedJobs: { type: Number, default: 0 },
      totalEarnings: { type: Number, default: 0 }
    }
  },
  {
    timestamps: true
  }
);

providerProfileSchema.index({ verificationStatus: 1 });
providerProfileSchema.index({ category: 1 });
providerProfileSchema.index({ 'serviceLocation.city': 1, 'serviceLocation.district': 1 });

module.exports = mongoose.model('ProviderProfile', providerProfileSchema);
