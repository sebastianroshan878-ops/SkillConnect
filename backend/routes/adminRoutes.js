const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getAdminDashboardStats,
  getUsers,
  updateUserStatus,
  updateUser,
  getProviders,
  verifyProvider,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getBookings,
  getPayments,
  getReviews,
  moderateReview,
  deleteReview,
  getComplaints,
  updateComplaint,
  getReports,
  getSettings,
  updateSettings,
  getLogs,
  getMessageLogs
} = require('../controllers/adminController');

// All admin routes require authentication and admin role
router.use(protect);
router.use(authorize('admin'));

// Dashboard Stats
router.get('/dashboard-stats', getAdminDashboardStats);

// User Management
router.get('/users', getUsers);
router.put('/users/:id/status', updateUserStatus);
router.put('/users/:id', updateUser);

// Provider Management & Verification
router.get('/providers', getProviders);
router.put('/providers/:id/verify', verifyProvider);

// Category Management
router.get('/categories', getCategories);
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

// Booking Management
router.get('/bookings', getBookings);

// Payments & Transactions
router.get('/payments', getPayments);

// Reviews Moderation
router.get('/reviews', getReviews);
router.put('/reviews/:id', moderateReview);
router.delete('/reviews/:id', deleteReview);

// Complaints Management
router.get('/complaints', getComplaints);
router.put('/complaints/:id', updateComplaint);

// Reports & Analytics
router.get('/reports', getReports);

// Platform Settings
router.get('/settings', getSettings);
router.put('/settings', updateSettings);

// Audit & Activity Logs
router.get('/logs', getLogs);

// Message Monitoring
router.get('/messages', getMessageLogs);

module.exports = router;
