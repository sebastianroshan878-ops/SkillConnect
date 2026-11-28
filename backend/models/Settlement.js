const mongoose = require('mongoose');

const settlementSchema = new mongoose.Schema(
  {
    settlementId: {
      type: String,
      unique: true,
      index: true
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    amount: {
      type: Number,
      required: true,
      min: 0
    },
    netAmount: {
      type: Number,
      default: 0
    },
    paymentCount: {
      type: Number,
      default: 1
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'settled', 'failed'],
      default: 'pending'
    },
    isDemo: {
      type: Boolean,
      default: true
    },
    bankAccount: {
      type: String,
      default: ''
    },
    bankDetailsMasked: {
      accountNumberMasked: { type: String, default: '••••••••1234' },
      ifsc: { type: String, default: 'HDFC0001234' },
      bankName: { type: String, default: 'HDFC Bank' },
      upiIdMasked: { type: String, default: '' }
    },
    payoutTransactionId: {
      type: String,
      default: ''
    },
    utrNumber: {
      type: String,
      default: ''
    },
    gatewayReference: {
      type: String,
      default: ''
    },
    bookings: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Booking'
      }
    ],
    notes: {
      type: String,
      default: ''
    },
    settledAt: {
      type: Date
    },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  { timestamps: true }
);

settlementSchema.pre('save', function (next) {
  if (!this.settlementId) {
    const random = Math.floor(100000 + Math.random() * 900000);
    this.settlementId = `SETTLE-${Date.now().toString().slice(-6)}-${random}`;
  }
  if (!this.netAmount && this.amount) {
    this.netAmount = this.amount;
  }
  if (!this.amount && this.netAmount) {
    this.amount = this.netAmount;
  }
  next();
});

module.exports = mongoose.model('Settlement', settlementSchema);

