const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  createPaymentOrder,
  processDemoPayment,
  getPaymentReceipt,
  getBookingPayment,
  handlePaymentWebhook,
  requestRefund
} = require('../controllers/paymentController');

// Public Webhook (verified via header signature)
router.post('/webhook', express.raw({ type: 'application/json' }), handlePaymentWebhook);

// Protected Payment Endpoints
router.use(protect);
router.post('/create-order', createPaymentOrder);
router.post('/process-demo', processDemoPayment);
router.get('/receipt/:paymentId', getPaymentReceipt);
router.get('/booking/:bookingId', getBookingPayment);
router.post('/refund', requestRefund);

module.exports = router;
