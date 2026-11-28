const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    targetType: {
      type: String,
      enum: ['user', 'provider', 'service', 'document', 'review', 'booking'],
      required: true
    },
    targetUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    targetService: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service'
    },
    targetDocument: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document'
    },
    reason: {
      type: String,
      enum: [
        'fake_profile',
        'suspicious_document',
        'fraudulent_activity',
        'harassment',
        'misleading_pricing',
        'spam_booking',
        'unprofessional_conduct',
        'other'
      ],
      required: true
    },
    description: {
      type: String,
      required: true,
      trim: true
    },
    evidenceUrls: [{ type: String }],
    status: {
      type: String,
      enum: ['pending', 'investigating', 'resolved', 'dismissed'],
      default: 'pending'
    },
    resolutionNotes: {
      type: String,
      default: ''
    },
    actionTaken: {
      type: String,
      enum: ['none', 'warning_issued', 'service_hidden', 'user_suspended', 'user_banned'],
      default: 'none'
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    resolvedAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

reportSchema.index({ targetType: 1, status: 1 });
reportSchema.index({ targetUser: 1 });

module.exports = mongoose.model('Report', reportSchema);

