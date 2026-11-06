const express = require('express');
const router = express.Router();
const upload = require('../middleware/uploadMiddleware');
const { protect } = require('../middleware/authMiddleware');
const {
  registerCustomer,
  registerProvider,
  login,
  adminLogin,
  getMe,
  forgotPassword,
  resetPassword,
  updateProfile,
  changePassword
} = require('../controllers/authController');

// Public Auth routes
router.post('/register/customer', upload.single('avatar'), registerCustomer);
router.post(
  '/register/provider',
  upload.fields([
    { name: 'avatar', maxCount: 1 },
    { name: 'portfolio', maxCount: 5 },
    { name: 'documents', maxCount: 5 }
  ]),
  registerProvider
);
router.post('/login', login);
router.post('/admin/login', adminLogin);
router.post('/forgot-password', forgotPassword);
router.put('/reset-password/:token', resetPassword);

// Protected Auth routes
router.get('/me', protect, getMe);
router.put('/profile', protect, upload.single('avatar'), updateProfile);
router.put('/change-password', protect, changePassword);

module.exports = router;
