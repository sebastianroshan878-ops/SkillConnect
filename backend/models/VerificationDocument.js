const mongoose = require('mongoose');

const verificationDocumentSchema = new mongoose.Schema(
  {
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    documentType: {
      type: String,
      enum: ['id_proof', 'address_proof', 'trade_license', 'skill_certificate', 'other'],
      required: true
    },
    documentName: {
      type: String,
      required: true
    },
    documentUrl: {
      type: String,
      required: true
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending'
    },
    rejectionReason: {
      type: String,
      default: ''
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reviewedAt: {
      type: Date
    }
  },
  { timestamps: true }
);

verificationDocumentSchema.index({ provider: 1, status: 1 });

module.exports = mongoose.model('VerificationDocument', verificationDocumentSchema);

