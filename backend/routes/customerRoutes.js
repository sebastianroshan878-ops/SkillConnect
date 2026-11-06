const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getCustomerDashboardStats,
  getServices,
  getCustomerBookings,
  createBooking,
  cancelBooking,
  getFavorites,
  toggleFavorite,
  createReview,
  getCustomerReviews,
  getCustomerComplaints,
  createComplaint,
  getNotifications,
  markNotificationRead
} = require('../controllers/customerController');

// All customer routes require authentication and customer role
router.use(protect);
router.use(authorize('customer'));

router.get('/dashboard-stats', getCustomerDashboardStats);
router.get('/services', getServices);
router.get('/bookings', getCustomerBookings);
router.post('/bookings', createBooking);
router.put('/bookings/:id/cancel', cancelBooking);

router.get('/favorites', getFavorites);
router.post('/favorites/toggle', toggleFavorite);

router.get('/reviews', getCustomerReviews);
router.post('/reviews', createReview);

router.get('/complaints', getCustomerComplaints);
router.post('/complaints', createComplaint);

router.get('/notifications', getNotifications);
router.put('/notifications/read', markNotificationRead);

module.exports = router;
