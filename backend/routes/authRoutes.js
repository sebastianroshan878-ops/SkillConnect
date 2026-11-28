const express = require('express');
const router = express.Router();
const upload = require('../middleware/uploadMiddleware');
const { protect } = require('../middleware/authMiddleware');
const {
  registerCustomer,
  registerProvider,
  login,
  adminLogin,
  changeAdminPassword,
  googleAuth,
  getMe,
  forgotPassword,
  resetPassword,
  updateProfile,
  changePassword,
  getPrivacySettings,
  updatePrivacySettings,
  exportUserData,
  deleteAccount
} = require('../controllers/authController');

// Public Auth routes
router.post('/register/customer', upload.single('avatar'), registerCustomer);
router.post(
  '/register/provider',
  upload.fields([
    { name: 'avatar', maxCount: 1 },
    { name: 'resume', maxCount: 1 },
    { name: 'governmentIdFront', maxCount: 1 },
    { name: 'governmentIdBack', maxCount: 1 },
    { name: 'portfolio', maxCount: 10 },
    { name: 'documents', maxCount: 5 }
  ]),
  registerProvider
);
router.post('/login', login);
router.post('/admin/login', adminLogin);
router.post('/google', googleAuth);
router.post('/forgot-password', forgotPassword);
router.put('/reset-password/:token', resetPassword);

// Protected Auth routes
router.get('/me', protect, getMe);
router.post('/admin/change-password', protect, changeAdminPassword);
router.put('/profile', protect, upload.single('avatar'), updateProfile);
router.put('/change-password', protect, changePassword);
router.get('/privacy-settings', protect, getPrivacySettings);
router.put('/privacy-settings', protect, updatePrivacySettings);
router.get('/export-data', protect, exportUserData);
router.post('/delete-account', protect, deleteAccount);

module.exports = router;

