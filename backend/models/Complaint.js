const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema(
  {
    complaintNumber: {
      type: String,
      unique: true,
      index: true
    },
    complainant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    complainantRole: {
      type: String,
      enum: ['customer', 'provider'],
      required: true
    },
    targetUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking'
    },
    subject: {
      type: String,
      required: [true, 'Complaint subject is required'],
      trim: true
    },
    description: {
      type: String,
      required: [true, 'Complaint description is required']
    },
    status: {
      type: String,
      enum: ['submitted', 'in_review', 'investigating', 'resolved', 'dismissed'],
      default: 'submitted'
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium'
    },
    adminResponse: {
      type: String,
      default: ''
    },
    resolvedAt: {
      type: Date
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  { timestamps: true }
);

complaintSchema.pre('save', function (next) {
  if (!this.complaintNumber) {
    const random = Math.floor(1000 + Math.random() * 9000);
    this.complaintNumber = `CMP-${Date.now().toString().slice(-4)}-${random}`;
  }
  next();
});

complaintSchema.index({ complainant: 1, createdAt: -1 });
complaintSchema.index({ status: 1 });

module.exports = mongoose.model('Complaint', complaintSchema);

