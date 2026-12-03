const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    documentType: {
      type: String,
      enum: [
        'id_proof',
        'address_proof',
        'resume',
        'trade_license',
        'experience_certificate',
        'skill_certificate',
        'business_registration',
        'other'
      ],
      required: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    originalFilename: {
      type: String,
      required: true
    },
    storageFilename: {
      type: String,
      required: true,
      unique: true
    },
    storagePath: {
      type: String,
      required: true
    },
    mimeType: {
      type: String,
      required: true
    },
    fileSize: {
      type: Number,
      required: true
    },
    fileHash: {
      type: String,
      required: true
    },
    fileData: {
      type: Buffer,
      select: false
    },
    magicBytesValidated: {
      type: Boolean,
      default: false
    },
    isPrivate: {
      type: Boolean,
      default: true
    },
    status: {
      type: String,
      enum: [
        'not_submitted',
        'pending_review',
        'automated_checks_completed',
        'under_manual_review',
        'additional_info_required',
        'verified',
        'rejected',
        'expired'
      ],
      default: 'pending_review',
      index: true
    },
    expiryDate: {
      type: Date
    },
    isExpired: {
      type: Boolean,
      default: false
    },
    // AI and Automated Verification Metadata
    aiVerificationReport: {
      analyzedAt: { type: Date },
      extractedTextLength: { type: Number, default: 0 },
      snippet: { type: String, default: '' },
      detectedName: { type: String, default: '' },
      nameMatchScore: { type: Number, default: 0 }, // 0 to 100 percentage
      nameMatchStatus: { type: String, default: 'unverified' },
      detectedDates: [{ type: String }],
      extractedSkills: [{ type: String }],
      detectedSections: [{ type: String }],
      missingRequiredSections: [{ type: String }],
      isDuplicate: { type: Boolean, default: false },
      duplicateDocumentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document' },
      duplicateOwnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      inconsistencyWarnings: [{ type: String }],
      suspiciousIndicators: [{ type: String }],
      confidenceScore: { type: Number, default: 0 },
      recommendation: {
        type: String,
        enum: [
          'LOW_RISK_MANUAL_REVIEW_RECOMMENDED',
          'MEDIUM_RISK_INCONSISTENCIES_DETECTED',
          'HIGH_RISK_POSSIBLE_TAMPERING_OR_DUPLICATE',
          'REQUIRES_ADDITIONAL_DOCUMENTS',
          'PENDING_ANALYSIS'
        ],
        default: 'PENDING_ANALYSIS'
      }
    },
    // Manual Review Decision
    manualReview: {
      reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      reviewedAt: {
        type: Date
      },
      decision: {
        type: String,
        enum: ['approved', 'rejected', 'info_requested', 'reopened'],
        default: null
      },
      notes: {
        type: String,
        default: ''
      },
      rejectionReason: {
        type: String,
        default: ''
      }
    }
  },
  {
    timestamps: true
  }
);

documentSchema.index({ owner: 1, documentType: 1 });
documentSchema.index({ fileHash: 1 });
documentSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Document', documentSchema);

