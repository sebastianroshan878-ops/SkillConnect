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
    }
  },
  { timestamps: true }
);

serviceSchema.index({ provider: 1 });
serviceSchema.index({ category: 1 });
serviceSchema.index({ city: 1, district: 1 });

module.exports = mongoose.model('Service', serviceSchema);
