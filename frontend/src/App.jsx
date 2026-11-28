import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import GoogleOAuthWrapper from './components/GoogleOAuthWrapper';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import FloatingChatSupport from './components/FloatingChatSupport';
import AnimatedBackground from './components/AnimatedBackground';

// Public Pages
import Home from './pages/Home';
import MainLogin from './pages/MainLogin';
import RoleSelection from './pages/RoleSelection';
import CustomerLogin from './pages/CustomerLogin';
import CustomerRegister from './pages/CustomerRegister';
import ProviderLogin from './pages/ProviderLogin';
import ProviderRegister from './pages/ProviderRegister';
import AdminLogin from './pages/AdminLogin';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Unauthorized from './pages/Unauthorized';
import NotFound from './pages/NotFound';

// Customer Pages
import CustomerDashboard from './pages/customer/CustomerDashboard';
import CustomerServices from './pages/customer/CustomerServices';
import CustomerBookings from './pages/customer/CustomerBookings';
import CustomerMessages from './pages/customer/CustomerMessages';
import CustomerFavorites from './pages/customer/CustomerFavorites';
import CustomerReviews from './pages/customer/CustomerReviews';
import CustomerComplaints from './pages/customer/CustomerComplaints';
import CustomerProfile from './pages/customer/CustomerProfile';
import CustomerSettings from './pages/customer/CustomerSettings';

// Provider Pages
import ProviderDashboard from './pages/provider/ProviderDashboard';
import ProviderServices from './pages/provider/ProviderServices';
import ProviderBookings from './pages/provider/ProviderBookings';
import ProviderCompletedJobs from './pages/provider/ProviderCompletedJobs';
import ProviderPortfolio from './pages/provider/ProviderPortfolio';
import ProviderEarnings from './pages/provider/ProviderEarnings';
import ProviderProfile from './pages/provider/ProviderProfile';
import ProviderAvailability from './pages/provider/ProviderAvailability';
import ProviderVerificationStatus from './pages/provider/ProviderVerificationStatus';
import ProviderReviews from './pages/provider/ProviderReviews';
import ProviderMessages from './pages/provider/ProviderMessages';
import ProviderSettings from './pages/provider/ProviderSettings';
import ProviderDocuments from './pages/provider/ProviderDocuments';
import PrivacyPolicy from './pages/public/PrivacyPolicy';
import TermsOfService from './pages/public/TermsOfService';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminProviders from './pages/admin/AdminProviders';
import AdminVerifications from './pages/admin/AdminVerifications';
import AdminCategories from './pages/admin/AdminCategories';
import AdminBookings from './pages/admin/AdminBookings';
import AdminPayments from './pages/admin/AdminPayments';
import AdminReviews from './pages/admin/AdminReviews';
import AdminComplaints from './pages/admin/AdminComplaints';
import AdminReports from './pages/admin/AdminReports';
import AdminSettings from './pages/admin/AdminSettings';
import AdminLogs from './pages/admin/AdminLogs';
import AdminProfile from './pages/admin/AdminProfile';

function AppContent() {
  const location = useLocation();
  // Hide landing page marketing footer on portal dashboard pages (Admin, Provider, Customer)
  const isPortal =
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/provider') ||
    location.pathname.startsWith('/customer');

  return (
    <div className="min-h-screen flex flex-col relative text-slate-900 dark:text-white transition-colors duration-200">
      <AnimatedBackground />
      <Navbar />

      <div className="flex-1 relative z-10 page-fade-in flex flex-col min-h-0 w-full pt-[72px]">
        <Routes>
              {/* ================= PUBLIC ROUTES ================= */}
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<MainLogin />} />
              <Route path="/register" element={<Navigate to="/select-role" replace />} />
              <Route path="/select-role" element={<RoleSelection />} />

              <Route path="/login/customer" element={<CustomerLogin />} />
              <Route path="/register/customer" element={<CustomerRegister />} />

              <Route path="/login/provider" element={<ProviderLogin />} />
              <Route path="/register/provider" element={<ProviderRegister />} />

              <Route path="/login/admin" element={<AdminLogin />} />
              <Route path="/admin/login" element={<AdminLogin />} />

              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password/:token" element={<ResetPassword />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/terms-of-service" element={<TermsOfService />} />
              <Route path="/unauthorized" element={<Unauthorized />} />

              {/* ================= CUSTOMER PROTECTED ROUTES ================= */}
              <Route
                path="/customer/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <CustomerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/services"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <CustomerServices />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/categories"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <CustomerServices />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/bookings"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <CustomerBookings />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/messages"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <CustomerMessages />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/notifications"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <CustomerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/favorites"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <CustomerFavorites />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/reviews"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <CustomerReviews />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/complaints"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <CustomerComplaints />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/profile"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <CustomerProfile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/customer/settings"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <CustomerSettings />
                  </ProtectedRoute>
                }
              />

              {/* ================= PROVIDER PROTECTED ROUTES ================= */}
              <Route
                path="/provider/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['provider']}>
                    <ProviderDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/provider/services"
                element={
                  <ProtectedRoute allowedRoles={['provider']}>
                    <ProviderServices />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/provider/categories"
                element={
                  <ProtectedRoute allowedRoles={['provider']}>
                    <ProviderServices />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/provider/bookings"
                element={
                  <ProtectedRoute allowedRoles={['provider']}>
                    <ProviderBookings />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/provider/active-jobs"
                element={
                  <ProtectedRoute allowedRoles={['provider']}>
                    <ProviderBookings />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/provider/completed-jobs"
                element={
                  <ProtectedRoute allowedRoles={['provider']}>
                    <ProviderCompletedJobs />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/provider/portfolio"
                element={
                  <ProtectedRoute allowedRoles={['provider']}>
                    <ProviderPortfolio />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/provider/earnings"
                element={
                  <ProtectedRoute allowedRoles={['provider']}>
                    <ProviderEarnings />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/provider/profile"
                element={
                  <ProtectedRoute allowedRoles={['provider']}>
                    <ProviderProfile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/provider/availability"
                element={
                  <ProtectedRoute allowedRoles={['provider']}>
                    <ProviderAvailability />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/provider/verification-status"
                element={
                  <ProtectedRoute allowedRoles={['provider']}>
                    <ProviderVerificationStatus />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/provider/documents"
                element={
                  <ProtectedRoute allowedRoles={['provider']}>
                    <ProviderDocuments />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/provider/reviews"
                element={
                  <ProtectedRoute allowedRoles={['provider']}>
                    <ProviderReviews />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/provider/messages"
                element={
                  <ProtectedRoute allowedRoles={['provider']}>
                    <ProviderMessages />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/provider/notifications"
                element={
                  <ProtectedRoute allowedRoles={['provider']}>
                    <ProviderDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/provider/settings"
                element={
                  <ProtectedRoute allowedRoles={['provider']}>
                    <ProviderSettings />
                  </ProtectedRoute>
                }
              />

              {/* ================= ADMINISTRATOR PROTECTED ROUTES ================= */}
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminUsers />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/customers"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminUsers />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/providers"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminProviders />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/verifications"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminVerifications />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/categories"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminCategories />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/services"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminCategories />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/bookings"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminBookings />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/payments"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminPayments />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/transactions"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminPayments />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/reviews"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminReviews />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/complaints"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminComplaints />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/reports"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminReports />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/settings"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminSettings />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/logs"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminLogs />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/profile"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminProfile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/notifications"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/messages"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminComplaints />
                  </ProtectedRoute>
                }
              />

              {/* 404 Catch All */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </div>

          <FloatingChatSupport />
          {!isPortal && <Footer />}
        </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <GoogleOAuthWrapper>
          <AuthProvider>
            <Router>
              <AppContent />
            </Router>
          </AuthProvider>
        </GoogleOAuthWrapper>
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;

