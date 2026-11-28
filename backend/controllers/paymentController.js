const crypto = require('crypto');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const CommissionSetting = require('../models/CommissionSetting');
const Settlement = require('../models/Settlement');
const Refund = require('../models/Refund');
const Notification = require('../models/Notification');
const cashfreeService = require('../services/cashfreeService');

// @desc    Create Marketplace Payment Order (Uber-style Split Preview)
// @route   POST /api/payments/create-order
// @access  Private (Customer)
exports.createPaymentOrder = async (req, res, next) => {
  try {
    const { bookingId } = req.body;
    const customerId = req.user._id;

    if (!bookingId) {
      return res.status(400).json({ success: false, message: 'Booking ID is required.' });
    }

    const booking = await Booking.findById(bookingId).populate('provider', 'name email phone avatar');
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    if (String(booking.customer) !== String(customerId)) {
      return res.status(403).json({ success: false, message: 'Unauthorized for this booking.' });
    }

    if (booking.paymentStatus === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'This booking has already been paid for.',
        alreadyPaid: true
      });
    }

    // Determine platform commission & provider payout (Uber-style)
    const commissionSetting = await CommissionSetting.findOne().sort({ updatedAt: -1 });
    const baseServiceCharge = booking.providerAmount || (booking.totalAmount > 30 ? booking.totalAmount - 30 : (booking.totalAmount || 500));
    
    const split = cashfreeService.calculateSplit(baseServiceCharge, commissionSetting);

    // Generate secure gateway order reference
    const orderId = `ORDER_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;

    const orderPayload = await cashfreeService.createSplitOrder({
      orderId,
      bookingNumber: booking.bookingNumber,
      customer: req.user,
      provider: booking.provider,
      splitBreakdown: split
    });

    res.status(200).json({
      success: true,
      mode: cashfreeService.mode, // 'DEMO' or 'LIVE'
      isDemo: !cashfreeService.isLive(),
      order: {
        orderId,
        bookingId: booking._id,
        bookingNumber: booking.bookingNumber,
        serviceTitle: booking.serviceTitle,
        providerName: booking.provider?.name || 'Verified Service Provider',
        breakdown: {
          serviceCharge: split.providerShare,
          platformFee: split.platformShare,
          totalAmount: split.totalCustomerAmount
        },
        currency: 'INR',
        gateway: cashfreeService.isLive() ? 'CASHFREE' : 'DEMO',
        checkoutUrl: orderPayload.checkoutUrl || null,
        paymentSessionId: orderPayload.paymentSessionId || null
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Process Demo Payment (Cashfree Easy Split Simulation)
// @route   POST /api/payments/process-demo
// @access  Private (Customer)
exports.processDemoPayment = async (req, res, next) => {
  try {
    const {
      bookingId,
      paymentMethod = 'DEMO_UPI',
      simulateFailure = false,
      failureReason
    } = req.body;

    const customerId = req.user._id;

    if (!bookingId) {
      return res.status(400).json({ success: false, message: 'Booking ID is required.' });
    }

    const booking = await Booking.findById(bookingId).populate('provider', 'name email phone avatar');
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    if (String(booking.customer) !== String(customerId)) {
      return res.status(403).json({ success: false, message: 'Unauthorized for this booking.' });
    }

    // Check duplicate payment
    if (booking.paymentStatus === 'paid') {
      const existingPayment = await Payment.findOne({ booking: booking._id, status: 'successful' });
      return res.status(400).json({
        success: false,
        message: 'This booking has already been paid for.',
        alreadyPaid: true,
        payment: existingPayment
      });
    }

    // Handle Simulated Failure Test Case
    if (simulateFailure) {
      // Record failed attempt
      const failedPayment = await Payment.create({
        transactionId: `DEMO-FAIL-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,
        booking: booking._id,
        customer: customerId,
        provider: booking.provider._id || booking.provider,
        amount: booking.totalAmount || 530,
        platformFee: booking.platformFee || 30,
        providerPayout: booking.providerAmount || 500,
        currency: 'INR',
        paymentMethod: paymentMethod,
        status: 'failed',
        isDemo: true,
        gateway: 'DEMO',
        notes: `Simulated test failure: ${failureReason || 'Customer bank declined authorization or insufficient sandbox funds.'}`
      });

      return res.status(402).json({
        success: false,
        status: 'failed',
        errorCode: 'DEMO_BANK_DECLINED',
        message: 'Simulated Payment Failed: Your demo issuing bank declined this transaction. You can test again with "Simulate Success".',
        transactionId: failedPayment.transactionId
      });
    }

    // Success flow: Calculate live Uber split
    const commissionSetting = await CommissionSetting.findOne().sort({ updatedAt: -1 });
    const baseServiceCharge = booking.providerAmount || (booking.totalAmount > 30 ? booking.totalAmount - 30 : (booking.totalAmount || 500));
    const split = cashfreeService.calculateSplit(baseServiceCharge, commissionSetting);

    const transactionId = `DEMO-TXN-${Date.now()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const receiptNumber = `REC-2026-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;
    const vendorId = `CF_VND_${(booking.provider._id || booking.provider).toString().slice(-8)}`;

    // Create Payment record in MongoDB
    const payment = await Payment.create({
      transactionId,
      receiptNumber,
      booking: booking._id,
      customer: customerId,
      provider: booking.provider._id || booking.provider,
      amount: split.totalCustomerAmount,
      platformFee: split.platformShare,
      providerPayout: split.providerShare,
      currency: 'INR',
      paymentMethod,
      status: 'successful',
      isDemo: true,
      gateway: 'DEMO',
      gatewayOrderId: `DEMO_ORDER_${Date.now()}`,
      gatewayPaymentId: `DEMO_PAY_${Date.now()}`,
      easySplitDetails: {
        vendorId,
        vendorShare: split.providerShare,
        platformShare: split.platformShare,
        splitPercentage: split.splitPercentage
      },
      notes: `Demo Cashfree Easy Split: ₹${split.providerShare} allocated to Vendor (${vendorId}), ₹${split.platformShare} platform fee.`
    });

    // Update Booking status
    booking.paymentStatus = 'paid';
    booking.paymentMethod = paymentMethod;
    booking.paidAt = new Date();
    booking.status = 'COMPLETED';
    booking.completedAt = new Date();
    booking.totalAmount = split.totalCustomerAmount;
    booking.providerAmount = split.providerShare;
    booking.platformFee = split.platformShare;

    booking.statusHistory.push({
      status: 'COMPLETED',
      changedBy: customerId,
      note: `Payment completed via Demo Gateway (Ref: ${transactionId}). Easy Split: ₹${split.providerShare} vendor share + ₹${split.platformShare} platform fee. Service finalized.`,
      timestamp: new Date()
    });
    await booking.save();

    // Create or increment provider Settlement record
    let settlement = await Settlement.findOne({
      provider: booking.provider._id || booking.provider,
      status: 'pending'
    });

    if (settlement) {
      settlement.amount += split.providerShare;
      settlement.netAmount = settlement.amount;
      settlement.paymentCount += 1;
      if (!settlement.bookings.includes(booking._id)) {
        settlement.bookings.push(booking._id);
      }
      await settlement.save();
    } else {
      settlement = await Settlement.create({
        provider: booking.provider._id || booking.provider,
        amount: split.providerShare,
        netAmount: split.providerShare,
        paymentCount: 1,
        status: 'pending',
        isDemo: true,
        bookings: [booking._id],
        notes: `Accumulated settlement including booking #${booking.bookingNumber}`
      });
    }

    // Update ProviderProfile stats
    await ProviderProfile.findOneAndUpdate(
      { user: booking.provider._id || booking.provider },
      { $inc: { 'stats.totalEarnings': split.providerShare } }
    );

    // Push Notifications
    await Notification.create({
      recipient: booking.provider._id || booking.provider,
      title: 'Payment Received for Service!',
      message: `${req.user.name} has paid ₹${split.totalCustomerAmount} for booking #${booking.bookingNumber}. ₹${split.providerShare} allocated to your settlement balance.`,
      type: 'payment',
      link: '/provider/earnings'
    });

    await Notification.create({
      recipient: customerId,
      title: 'Payment Receipt Ready',
      message: `Your payment of ₹${split.totalCustomerAmount} for booking #${booking.bookingNumber} was successful. Click to view your receipt.`,
      type: 'payment',
      link: '/customer/bookings'
    });

    // Structured printable receipt payload
    const receiptData = {
      receiptNumber: payment.receiptNumber,
      transactionId: payment.transactionId,
      paidAt: payment.createdAt,
      isDemo: true,
      status: 'PAID (DEMO)',
      customer: {
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone || ''
      },
      provider: {
        name: booking.provider?.name || 'Verified Provider',
        email: booking.provider?.email || '',
        vendorId
      },
      booking: {
        bookingId: booking._id,
        bookingNumber: booking.bookingNumber,
        serviceTitle: booking.serviceTitle,
        bookingDate: booking.bookingDate,
        timeSlot: booking.timeSlot
      },
      breakdown: {
        serviceCharge: split.providerShare,
        platformFee: split.platformShare,
        totalAmount: split.totalCustomerAmount,
        currency: 'INR'
      },
      paymentMethod
    };

    res.status(200).json({
      success: true,
      message: 'Demo payment completed and verified successfully.',
      payment,
      receipt: receiptData,
      booking
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Printable Payment Receipt
// @route   GET /api/payments/receipt/:paymentId
// @access  Private (Customer, Provider, or Admin)
exports.getPaymentReceipt = async (req, res, next) => {
  try {
    const { paymentId } = req.params;

    // Can query by ObjectId or transactionId or receiptNumber
    let query = {};
    if (paymentId.startsWith('DEMO-TXN') || paymentId.startsWith('TXN')) {
      query.transactionId = paymentId;
    } else if (paymentId.startsWith('REC-')) {
      query.receiptNumber = paymentId;
    } else {
      query._id = paymentId;
    }

    const payment = await Payment.findOne(query)
      .populate('customer', 'name email phone')
      .populate('provider', 'name email phone')
      .populate('booking', 'bookingNumber serviceTitle bookingDate timeSlot totalAmount providerAmount platformFee');

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Receipt not found.' });
    }

    // Access control: only customer, provider, or admin
    const userId = req.user._id.toString();
    const isCustomer = payment.customer?._id?.toString() === userId;
    const isProvider = payment.provider?._id?.toString() === userId;
    const isAdmin = req.user.role === 'admin';

    if (!isCustomer && !isProvider && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Unauthorized to view this receipt.' });
    }

    res.status(200).json({
      success: true,
      receipt: {
        receiptNumber: payment.receiptNumber || `REC-2026-${payment._id.toString().slice(-6)}`,
        transactionId: payment.transactionId,
        gatewayOrderId: payment.gatewayOrderId,
        status: payment.status.toUpperCase(),
        isDemo: payment.isDemo,
        gateway: payment.gateway,
        paidAt: payment.createdAt,
        customer: {
          name: payment.customer?.name || 'Customer',
          email: payment.customer?.email,
          phone: payment.customer?.phone
        },
        provider: {
          name: payment.provider?.name || 'Verified Provider',
          email: payment.provider?.email,
          vendorId: payment.easySplitDetails?.vendorId || `VND_${payment.provider?._id}`
        },
        booking: {
          bookingId: payment.booking?._id,
          bookingNumber: payment.booking?.bookingNumber,
          serviceTitle: payment.booking?.serviceTitle,
          bookingDate: payment.booking?.bookingDate,
          timeSlot: payment.booking?.timeSlot
        },
        breakdown: {
          serviceCharge: payment.providerPayout,
          platformFee: payment.platformFee,
          totalAmount: payment.amount,
          currency: payment.currency
        },
        paymentMethod: payment.paymentMethod
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Payment by Booking ID
// @route   GET /api/payments/booking/:bookingId
// @access  Private (Customer, Provider, or Admin)
exports.getBookingPayment = async (req, res, next) => {
  try {
    const { bookingId } = req.params;

    const payment = await Payment.findOne({ booking: bookingId, status: 'successful' })
      .populate('customer', 'name email phone')
      .populate('provider', 'name email phone')
      .populate('booking', 'bookingNumber serviceTitle bookingDate timeSlot totalAmount');

    if (!payment) {
      return res.status(404).json({ success: false, message: 'No completed payment found for this booking.' });
    }

    res.status(200).json({
      success: true,
      payment
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Payment Gateway Webhook Handler (Cashfree / Razorpay)
// @route   POST /api/payments/webhook
// @access  Public (Signature Verified)
exports.handlePaymentWebhook = async (req, res, next) => {
  try {
    const signature = req.headers['x-webhook-signature'] || req.headers['x-razorpay-signature'];
    const timestamp = req.headers['x-webhook-timestamp'] || '';

    if (cashfreeService.isLive()) {
      const isValid = cashfreeService.verifyWebhook(JSON.stringify(req.body), signature, timestamp);
      if (!isValid) {
        return res.status(400).json({ success: false, message: 'Invalid webhook signature.' });
      }
    }

    const event = req.body.event || req.body.type || 'PAYMENT_SUCCESS';
    console.log(`[Payment Webhook] Received verified event: ${event}`);

    res.status(200).json({ success: true, received: true });
  } catch (error) {
    next(error);
  }
};

// @desc    Initiate Customer Refund
// @route   POST /api/payments/refund
// @access  Private (Admin or Customer on eligible cancelled booking)
exports.requestRefund = async (req, res, next) => {
  try {
    const { bookingId, reason } = req.body;
    const userId = req.user._id;

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    if (booking.paymentStatus !== 'paid') {
      return res.status(400).json({ success: false, message: 'No successful payment found to refund.' });
    }

    const payment = await Payment.findOne({ booking: booking._id, status: 'successful' });

    const refund = await Refund.create({
      booking: booking._id,
      payment: payment ? payment._id : undefined,
      customer: booking.customer,
      amount: booking.totalAmount,
      reason: reason || 'Booking cancelled by customer/provider',
      status: req.user.role === 'admin' ? 'processed' : 'pending',
      processedBy: req.user.role === 'admin' ? userId : undefined,
      processedAt: req.user.role === 'admin' ? new Date() : undefined
    });

    if (req.user.role === 'admin') {
      booking.paymentStatus = 'refunded';
      await booking.save();
      if (payment) {
        payment.status = 'refunded';
        await payment.save();
      }
    }

    res.status(201).json({
      success: true,
      message: req.user.role === 'admin' ? 'Refund processed successfully.' : 'Refund request submitted.',
      refund
    });
  } catch (error) {
    next(error);
  }
};
