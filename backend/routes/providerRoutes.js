const express = require('express');
const router = express.Router();
const upload = require('../middleware/uploadMiddleware');
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getProviderDashboardStats,
  getProviderProfile,
  updateProviderProfile,
  getProviderBookings,
  updateBookingStatus,
  getProviderServices,
  createProviderService,
  updateProviderService,
  deleteProviderService,
  addPortfolioItem,
  deletePortfolioItem,
  uploadVerificationDoc,
  getProviderEarnings
} = require('../controllers/providerController');

// All provider routes require authentication and provider role
router.use(protect);
router.use(authorize('provider'));

router.get('/dashboard-stats', getProviderDashboardStats);
router.get('/profile', getProviderProfile);
router.put('/profile', updateProviderProfile);

router.get('/bookings', getProviderBookings);
router.put('/bookings/:id/status', updateBookingStatus);

router.get('/services', getProviderServices);
router.post('/services', createProviderService);
router.put('/services/:id', updateProviderService);
router.delete('/services/:id', deleteProviderService);

router.post('/portfolio', upload.single('image'), addPortfolioItem);
router.delete('/portfolio/:itemId', deletePortfolioItem);

router.post('/verification-documents', upload.single('document'), uploadVerificationDoc);
router.get('/earnings', getProviderEarnings);

module.exports = router;
