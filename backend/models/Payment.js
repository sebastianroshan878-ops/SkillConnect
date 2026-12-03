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
      enum: ['card', 'upi', 'netbanking', 'cash', 'gpay', 'DEMO_UPI', 'DEMO_GPAY', 'DEMO_CARD', 'DEMO_NETBANKING'],
      default: 'upi'
    },
    status: {
      type: String,
      enum: ['successful', 'pending', 'failed', 'refunded'],
      default: 'successful'
    },
    isDemo: {
      type: Boolean,
      default: true
    },
    gateway: {
      type: String,
      enum: ['DEMO', 'CASHFREE', 'RAZORPAY'],
      default: 'DEMO'
    },
    gatewayOrderId: {
      type: String,
      default: ''
    },
    gatewayPaymentId: {
      type: String,
      default: ''
    },
    receiptNumber: {
      type: String,
      unique: true,
      sparse: true
    },
    easySplitDetails: {
      vendorId: { type: String, default: '' },
      vendorShare: { type: Number, default: 0 },
      platformShare: { type: Number, default: 0 },
      splitPercentage: { type: Number, default: 0 }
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
    const prefix = this.isDemo ? 'DEMO-TXN' : 'TXN';
    const random = Math.floor(100000 + Math.random() * 900000);
    this.transactionId = `${prefix}-${Date.now()}-${random}`;
  }
  if (!this.receiptNumber) {
    const random = Math.floor(1000 + Math.random() * 9000);
    this.receiptNumber = `REC-2026-${Date.now().toString().slice(-6)}-${random}`;
  }
  // Default calculate platformFee ₹30 and providerPayout amount - 30 if not specified
  if (this.amount && (!this.platformFee || this.platformFee === 0)) {
    this.platformFee = 30;
    this.providerPayout = Math.max(0, this.amount - this.platformFee);
  }
  if (!this.easySplitDetails || !this.easySplitDetails.vendorShare) {
    this.easySplitDetails = {
      vendorId: this.easySplitDetails?.vendorId || `VND_${this.provider}`,
      vendorShare: this.providerPayout || (this.amount - (this.platformFee || 30)),
      platformShare: this.platformFee || 30,
      splitPercentage: this.amount > 0 ? Number(((this.platformFee / this.amount) * 100).toFixed(2)) : 0
    };
  }
  next();
});

paymentSchema.index({ customer: 1 });
paymentSchema.index({ provider: 1 });
paymentSchema.index({ status: 1 });

module.exports = mongoose.model('Payment', paymentSchema);

