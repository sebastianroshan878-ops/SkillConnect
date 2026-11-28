const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true
    },
    title: {
      type: String,
      required: [true, 'Please provide service title'],
      trim: true
    },
    description: {
      type: String,
      default: ''
    },
    price: {
      type: Number,
      required: [true, 'Please provide service price'],
      min: 0
    },
    priceUnit: {
      type: String,
      enum: ['fixed', 'hourly', 'per_sqft', 'custom'],
      default: 'fixed'
    },
    durationHours: {
      type: Number,
      default: 1
    },
    images: {
      type: [String],
      default: []
    },
    isActive: {
      type: Boolean,
      default: true
    },
    city: {
      type: String,
      default: ''
    },
    district: {
      type: String,
      default: ''
    },
    state: {
      type: String,
      default: 'Kerala'
    },
    locality: {
      type: String,
      default: ''
    },
    pinCode: {
      type: String,
      default: ''
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [75.6027, 11.9866] // Default Ulikkal, Kannur
      }
    },
    serviceRadiusKm: {
      type: Number,
      default: 25
    },
    isFlagged: {
      type: Boolean,
      default: false
    },
    moderationStatus: {
      type: String,
      enum: ['approved', 'pending_review', 'hidden', 'rejected'],
      default: 'approved'
    },
    moderationReason: {
      type: String,
      default: ''
    },
    engagementType: {
      type: String,
      enum: ['one_time', 'hourly', 'daily', 'contract', 'freelance', 'full_time', 'remote', 'on_site'],
      default: 'one_time'
    },
    isDemo: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

serviceSchema.index({ provider: 1 });
serviceSchema.index({ category: 1 });
serviceSchema.index({ city: 1, district: 1, state: 1 });
serviceSchema.index({ location: '2dsphere' });
serviceSchema.index({ moderationStatus: 1, isActive: 1 });

module.exports = mongoose.model('Service', serviceSchema);

