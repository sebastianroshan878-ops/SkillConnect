const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    transactionId: {
      type: String,
      unique: true,
      index: true
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    amount: {
      type: Number,
      required: [true, 'Payment amount is required'],
      min: 0
    },
    platformFee: {
      type: Number,
      default: 0
    },
    providerPayout: {
      type: Number,
      default: 0
    },
    currency: {
      type: String,
      default: 'INR'
    },
    paymentMethod: {
      type: String,
      enum: ['card', 'upi', 'netbanking', 'cash'],
      default: 'card'
    },
    status: {
      type: String,
      enum: ['successful', 'pending', 'failed', 'refunded'],
      default: 'successful'
    },
    notes: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

paymentSchema.pre('save', function (next) {
  if (!this.transactionId) {
    const random = Math.floor(100000 + Math.random() * 900000);
    this.transactionId = `TXN-${Date.now()}-${random}`;
  }
  // Default calculate platformFee 10% and providerPayout 90%
  if (this.amount && (!this.platformFee || this.platformFee === 0)) {
    this.platformFee = Math.round(this.amount * 0.1);
    this.providerPayout = this.amount - this.platformFee;
  }
  next();
});

paymentSchema.index({ customer: 1 });
paymentSchema.index({ provider: 1 });
paymentSchema.index({ status: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
