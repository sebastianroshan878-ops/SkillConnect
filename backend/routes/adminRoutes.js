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
  getCommissionSettings,
  updateCommissionSettings,
  getSettlements,
  processSettlement,
  getRevenueAnalytics,
  getReviews,
  moderateReview,
  deleteReview,
  getComplaints,
  updateComplaint,
  getReports,
  getSettings,
  updateSettings,
  getLogs,
  getMessageLogs,
  getVerificationQueue,
  reviewVerificationDecision,
  getFraudAlerts,
  toggleUserBan,
  moderateService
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
router.post('/users/:id/ban', toggleUserBan);

// Provider Management & Verification Center
router.get('/providers', getProviders);
router.put('/providers/:id/verify', verifyProvider);
router.get('/verifications', getVerificationQueue);
router.post('/verifications/:id/decision', reviewVerificationDecision);

// Fraud Alerts & Security Monitoring
router.get('/fraud-alerts', getFraudAlerts);

// Service Moderation
router.put('/services/:id/moderate', moderateService);

// Category Management
router.get('/categories', getCategories);
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

// Booking Management
router.get('/bookings', getBookings);

// Payments, Commission & Settlements
router.get('/payments', getPayments);
router.get('/commission', getCommissionSettings);
router.put('/commission', updateCommissionSettings);
router.get('/commission/settings', getCommissionSettings);
router.put('/commission/settings', updateCommissionSettings);
router.get('/settlements', getSettlements);
router.post('/settlements/:id/payout', processSettlement);
router.put('/settlements/:id/process', processSettlement);
router.get('/revenue-analytics', getRevenueAnalytics);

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

// Demo Data Separation & Management
const { getDemoDataStats, markRecordDemo } = require('../controllers/adminController');
router.get('/demo-data', getDemoDataStats);
router.post('/demo-data/mark', markRecordDemo);

module.exports = router;

