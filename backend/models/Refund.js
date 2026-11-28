const mongoose = require('mongoose');

const refundSchema = new mongoose.Schema(
  {
    refundId: {
      type: String,
      unique: true,
      index: true
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true
    },
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment'
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    reason: {
      type: String,
      required: true
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'processed', 'rejected'],
      default: 'pending'
    },
    gatewayRefundId: {
      type: String,
      default: ''
    },
    notes: {
      type: String,
      default: ''
    },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    processedAt: {
      type: Date
    }
  },
  { timestamps: true }
);

refundSchema.pre('save', function (next) {
  if (!this.refundId) {
    const random = Math.floor(100000 + Math.random() * 900000);
    this.refundId = `RFND-${Date.now().toString().slice(-6)}-${random}`;
  }
  next();
});

module.exports = mongoose.model('Refund', refundSchema);

