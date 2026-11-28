const express = require('express');
const router = express.Router();
const upload = require('../middleware/uploadMiddleware');
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getCustomerDashboardStats,
  getServices,
  getProviderDetails,
  getSearchAutocomplete,
  getIndianLocations,
  calculateFarePreview,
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
  markNotificationRead,
  getCustomerRecommendations,
  confirmJobCompletion,
  simulateDemoPayment,
  getLiveTracking,
  shareBookingSafety,
  reportSafetyIncident
} = require('../controllers/customerController');
const { handleChatbotQuery } = require('../controllers/chatbotController');

// Public service browsing, autocomplete, provider profiles, and location directory
router.get('/services', getServices);
router.get('/providers/:id', getProviderDetails);
router.get('/autocomplete', getSearchAutocomplete);
router.get('/india-locations', getIndianLocations);
router.post('/calculate-fare', calculateFarePreview);

// Authenticated Customer operations
router.use(protect);
router.use(authorize('customer'));

router.get('/dashboard-stats', getCustomerDashboardStats);
router.get('/recommendations', getCustomerRecommendations);
router.post('/chatbot', handleChatbotQuery);

router.get('/bookings', getCustomerBookings);
router.post('/bookings', upload.array('referenceImages', 5), createBooking);
router.get('/bookings/:id/track', getLiveTracking);
router.put('/bookings/:id/cancel', cancelBooking);
router.post('/bookings/:id/confirm-completion', confirmJobCompletion);
router.put('/bookings/:id/confirm-completion', confirmJobCompletion);
router.post('/bookings/:id/demo-pay', simulateDemoPayment);
router.post('/bookings/:id/share-safety', shareBookingSafety);
router.post('/bookings/:id/report-incident', reportSafetyIncident);

router.get('/favorites', getFavorites);
router.post('/favorites/toggle', toggleFavorite);

router.get('/reviews', getCustomerReviews);
router.post('/reviews', createReview);

router.get('/complaints', getCustomerComplaints);
router.post('/complaints', createComplaint);

router.get('/notifications', getNotifications);
router.put('/notifications/read', markNotificationRead);

module.exports = router;
