const mongoose = require('mongoose');

const verificationRequestSchema = new mongoose.Schema(
  {
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true
    },
    status: {
      type: String,
      enum: [
        'not_started',
        'pending',
        'identity_in_progress',
        'resume_under_review',
        'additional_info_required',
        'verified',
        'rejected',
        'not_submitted',
        'pending_review',
        'automated_checks_completed',
        'under_manual_review',
        'expired'
      ],
      default: 'pending',
      index: true
    },
    // KYC Identity Verification Summary
    identityReference: {
      type: String,
      default: ''
    },
    idType: {
      type: String,
      default: 'none'
    },
    maskedIdNumber: {
      type: String,
      default: ''
    },
    identityStatus: {
      type: String,
      default: 'not_started'
    },
    // Resume Review Summary
    resumeReviewStatus: {
      type: String,
      default: 'not_uploaded'
    },
    // Live Selfie Summary
    selfieStatus: {
      type: String,
      default: 'not_started'
    },
    consistencyScore: {
      type: Number,
      default: 0
    },
    documents: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Document'
      }
    ],
    overallConfidenceScore: {
      type: Number,
      default: 0
    },
    hasDuplicateAlert: {
      type: Boolean,
      default: false
    },
    hasInconsistencyAlert: {
      type: Boolean,
      default: false
    },
    adminNotes: {
      type: String,
      default: ''
    },
    rejectionReason: {
      type: String,
      default: ''
    },
    additionalInfoRequested: {
      type: String,
      default: ''
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reviewedAt: {
      type: Date
    },
    history: [
      {
        action: { type: String, required: true },
        admin: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        adminEmail: { type: String, default: '' },
        previousStatus: { type: String, default: '' },
        newStatus: { type: String, default: '' },
        reason: { type: String, default: '' },
        notes: { type: String, default: '' },
        timestamp: { type: Date, default: Date.now },
        ipAddress: { type: String, default: '' }
      }
    ]
  },
  {
    timestamps: true
  }
);

verificationRequestSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('VerificationRequest', verificationRequestSchema);

