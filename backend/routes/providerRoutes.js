const express = require('express');
const router = express.Router();
const multer = require('multer');
const upload = require('../middleware/uploadMiddleware');
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getProviderDashboardStats,
  getProviderProfile,
  updateProviderProfile,
  getProviderBookings,
  updateBookingStatus,
  updateProviderLocation,
  getProviderServices,
  createProviderService,
  updateProviderService,
  deleteProviderService,
  addPortfolioItem,
  updatePortfolioItem,
  deletePortfolioItem,
  uploadResume,
  downloadResume,
  deleteResume,
  uploadGovernmentId,
  createCustomCategory,
  uploadVerificationDoc,
  getProviderEarnings,
  getProviderPayoutDetails,
  updateProviderPayoutDetails,
  verifyServiceOtp,
  completeWithOtp,
  getCompletedJobs,
  suggestCategory,
  getProviderVerificationCenter,
  uploadProviderResume,
  verifyProviderIdentity,
  submitProviderLiveSelfie,
  finalizeVerificationSubmission,
  getProviderSelfiePreview
} = require('../controllers/providerController');

// In-memory multer storage for secure private document validation
const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

// Private selfie stream endpoint (supports signed token or auth)
router.get('/selfie-preview', getProviderSelfiePreview);

// All provider routes require authentication and provider role
router.use(protect);
router.use(authorize('provider'));

// Advanced Verification System Endpoints
router.get('/verification-center', getProviderVerificationCenter);
router.post('/upload-resume', memoryUpload.single('resume'), uploadProviderResume);
router.post('/verify-identity', verifyProviderIdentity);
router.post('/submit-selfie', memoryUpload.single('selfie'), submitProviderLiveSelfie);
router.post('/submit-verification', finalizeVerificationSubmission);

router.get('/dashboard-stats', getProviderDashboardStats);
router.get('/profile', getProviderProfile);
router.put('/profile', updateProviderProfile);

router.get('/bookings', getProviderBookings);
router.put('/bookings/:id/status', updateBookingStatus);
router.post('/bookings/:id/status', updateBookingStatus);
router.put('/bookings/:id/location', updateProviderLocation);
router.post('/bookings/:id/verify-service-otp', verifyServiceOtp);
router.put('/bookings/:id/verify-service-otp', verifyServiceOtp);
router.post('/bookings/:id/complete-with-otp', completeWithOtp);
router.put('/bookings/:id/complete-with-otp', completeWithOtp);
router.get('/completed-jobs', getCompletedJobs);
router.post('/suggest-category', suggestCategory);

router.get('/services', getProviderServices);
router.post('/services', createProviderService);
router.put('/services/:id', updateProviderService);
router.delete('/services/:id', deleteProviderService);

router.post('/portfolio', upload.single('image'), addPortfolioItem);
router.put('/portfolio/:itemId', upload.single('image'), updatePortfolioItem);
router.delete('/portfolio/:itemId', deletePortfolioItem);

// Dedicated Resume management
router.post('/resume', upload.single('resume'), uploadResume);
router.get('/resume/download', downloadResume);
router.delete('/resume', deleteResume);

// Government ID management
router.post(
  '/government-id',
  upload.fields([
    { name: 'front', maxCount: 1 },
    { name: 'back', maxCount: 1 }
  ]),
  uploadGovernmentId
);

// Custom Category creation
router.post('/custom-category', createCustomCategory);

router.post('/verification-documents', upload.single('document'), uploadVerificationDoc);
router.get('/earnings', getProviderEarnings);
router.get('/payout-details', getProviderPayoutDetails);
router.put('/payout-details', updateProviderPayoutDetails);

module.exports = router;

