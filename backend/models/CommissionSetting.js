const mongoose = require('mongoose');

const commissionSettingSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['fixed', 'percentage'],
      default: 'fixed'
    },
    defaultRate: {
      type: Number,
      default: 30, // ₹30 default platform fee (Uber-style)
      min: 0
    },
    percentageRate: {
      type: Number,
      default: 6, // 6% default platform fee
      min: 0,
      max: 50
    },
    categoryRates: [
      {
        category: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Category'
        },
        categoryName: { type: String, default: '' },
        type: { type: String, enum: ['fixed', 'percentage'], default: 'fixed' },
        rate: { type: Number, required: true }
      }
    ],
    currency: {
      type: String,
      default: 'INR'
    },
    description: {
      type: String,
      default: 'SkillConnect Platform Service & Marketplace Commission'
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('CommissionSetting', commissionSettingSchema);

