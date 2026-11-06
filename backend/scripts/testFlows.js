const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const http = require('http');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const { app } = require('../server');

const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Booking = require('../models/Booking');

// Helper to make local in-process requests to Express app
function makeRequest(app, method, url, data = null, token = null) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      const headers = {
        'Content-Type': 'application/json'
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const postData = data ? JSON.stringify(data) : null;
      if (postData) {
        headers['Content-Length'] = Buffer.byteLength(postData);
      }

      const req = http.request(
        {
          hostname: '127.0.0.1',
          port,
          path: url,
          method,
          headers
        },
        (res) => {
          let responseBody = '';
          res.on('data', (chunk) => (responseBody += chunk));
          res.on('end', () => {
            server.close();
            try {
              const parsed = JSON.parse(responseBody);
              resolve({ status: res.statusCode, body: parsed });
            } catch (e) {
              resolve({ status: res.statusCode, raw: responseBody });
            }
          });
        }
      );

      req.on('error', (err) => {
        server.close();
        reject(err);
      });

      if (postData) {
        req.write(postData);
      }
      req.end();
    });
  });
}

async function runAllVerificationTests() {
  console.log('\n======================================================');
  console.log('SKILLCONNECT - AUTOMATED 12-POINT RBAC VERIFICATION');
  console.log('======================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`[PASS] ${message}`);
      passed++;
    } else {
      console.error(`[FAIL] ${message}`);
      failed++;
    }
  }

  try {
    // Unique test identifiers to avoid collision
    const testId = Date.now();
    const customerEmail = `test.customer.${testId}@test.com`;
    const providerEmail = `test.provider.${testId}@test.com`;
    const testPassword = 'Password123!';

    // SCENARIO 1: Customer registration and login
    console.log('Testing Scenario 1: Customer registration & login...');
    const custReg = await makeRequest(app, 'POST', '/api/auth/register/customer', {
      name: 'Test Customer',
      email: customerEmail,
      phone: '1234567890',
      password: testPassword,
      confirmPassword: testPassword,
      city: 'Test City',
      district: 'Test District'
    });
    assert(
      custReg.status === 201 && custReg.body.token && custReg.body.user.role === 'customer',
      'Scenario 1A: Customer registered successfully with role=customer'
    );

    const custLogin = await makeRequest(app, 'POST', '/api/auth/login', {
      email: customerEmail,
      password: testPassword,
      expectedRole: 'customer'
    });
    const customerToken = custLogin.body.token;
    assert(
      custLogin.status === 200 && customerToken && custLogin.body.user.role === 'customer',
      'Scenario 1B: Customer logged in successfully via customer portal'
    );

    // SCENARIO 2: Provider registration and login
    console.log('\nTesting Scenario 2: Provider registration & login (Pending state)...');
    const provReg = await makeRequest(app, 'POST', '/api/auth/register/provider', {
      name: 'Test Provider',
      email: providerEmail,
      phone: '9876543210',
      password: testPassword,
      confirmPassword: testPassword,
      serviceCategory: 'Plumbing & Pipe Repair',
      skills: ['Pipe Fitting', 'Welding'],
      experienceYears: 5,
      bio: 'Skilled certified plumber',
      serviceCharges: '$50/hr',
      city: 'Test City',
      district: 'Test District'
    });
    assert(
      provReg.status === 201 &&
        provReg.body.token &&
        provReg.body.user.role === 'provider' &&
        provReg.body.user.providerProfile.verificationStatus === 'pending',
      'Scenario 2A: Provider registered with pending verification status'
    );

    const provLogin = await makeRequest(app, 'POST', '/api/auth/login', {
      email: providerEmail,
      password: testPassword,
      expectedRole: 'provider'
    });
    const providerToken = provLogin.body.token;
    assert(
      provLogin.status === 200 &&
        providerToken &&
        provLogin.body.user.role === 'provider' &&
        provLogin.body.user.providerProfile.verificationStatus === 'pending',
      'Scenario 2B: Provider logged in successfully with pending verification'
    );

    // SCENARIO 3: Admin login
    console.log('\nTesting Scenario 3: Administrator Login...');
    const adminLoginRes = await makeRequest(app, 'POST', '/api/auth/admin/login', {
      email: process.env.ADMIN_EMAIL || 'admin@skillconnect.com',
      password: process.env.ADMIN_PASSWORD || 'AdminSecure2026!'
    });
    const adminToken = adminLoginRes.body.token;
    assert(
      adminLoginRes.status === 200 && adminToken && adminLoginRes.body.user.role === 'admin',
      'Scenario 3A: Admin logged in successfully with role=admin'
    );

    // Prevent non-admin from logging in through admin portal
    const fakeAdminLogin = await makeRequest(app, 'POST', '/api/auth/admin/login', {
      email: customerEmail,
      password: testPassword
    });
    assert(
      fakeAdminLogin.status === 403,
      'Scenario 3B: Customer blocked from Admin Login portal (403 Forbidden)'
    );

    // SCENARIO 4: Customer accessing Customer Dashboard
    console.log('\nTesting Scenario 4: Customer accessing Customer Dashboard...');
    const custDash = await makeRequest(app, 'GET', '/api/customer/dashboard-stats', null, customerToken);
    assert(
      custDash.status === 200 && custDash.body.stats !== undefined,
      'Scenario 4: Customer successfully retrieves customer dashboard statistics'
    );

    // SCENARIO 5: Provider accessing Provider Dashboard
    console.log('\nTesting Scenario 5: Provider accessing Provider Dashboard...');
    const provDash = await makeRequest(app, 'GET', '/api/provider/dashboard-stats', null, providerToken);
    assert(
      provDash.status === 200 &&
        provDash.body.stats !== undefined &&
        provDash.body.verificationStatus === 'pending',
      'Scenario 5: Provider successfully accesses dashboard and reflects pending verification'
    );

    // SCENARIO 6: Admin accessing Admin Dashboard
    console.log('\nTesting Scenario 6: Admin accessing Admin Dashboard...');
    const adminDash = await makeRequest(app, 'GET', '/api/admin/dashboard-stats', null, adminToken);
    assert(
      adminDash.status === 200 && adminDash.body.stats.totalRegisteredUsers !== undefined,
      'Scenario 6: Admin successfully accesses Admin Dashboard with platform-wide analytics'
    );

    // SCENARIO 7: Customer attempting to access Admin routes
    console.log('\nTesting Scenario 7: Customer attempting to access Admin routes...');
    const custToAdmin = await makeRequest(app, 'GET', '/api/admin/dashboard-stats', null, customerToken);
    assert(
      custToAdmin.status === 403,
      `Scenario 7: Customer blocked from Admin routes with status ${custToAdmin.status} Forbidden`
    );

    // SCENARIO 8: Provider attempting to access Admin routes
    console.log('\nTesting Scenario 8: Provider attempting to access Admin routes...');
    const provToAdmin = await makeRequest(app, 'GET', '/api/admin/dashboard-stats', null, providerToken);
    assert(
      provToAdmin.status === 403,
      `Scenario 8: Provider blocked from Admin routes with status ${provToAdmin.status} Forbidden`
    );

    // SCENARIO 9: Unverified provider attempting to accept bookings
    console.log('\nTesting Scenario 9: Unverified provider attempting to accept bookings...');
    const testProvUser = await User.findOne({ email: providerEmail });
    const testCustUser = await User.findOne({ email: customerEmail });

    // Create a pending booking for this provider
    const sampleBooking = await Booking.create({
      customer: testCustUser._id,
      provider: testProvUser._id,
      serviceTitle: 'Emergency Pipe Inspection',
      bookingDate: new Date(),
      status: 'pending'
    });

    const unverifiedAccept = await makeRequest(
      app,
      'PUT',
      `/api/provider/bookings/${sampleBooking._id}/status`,
      { status: 'accepted' },
      providerToken
    );
    assert(
      unverifiedAccept.status === 403 &&
        unverifiedAccept.body.verificationStatus === 'pending',
      'Scenario 9: Unverified provider blocked from accepting bookings (403 Forbidden)'
    );

    // SCENARIO 10: Admin approving a provider
    console.log('\nTesting Scenario 10: Admin approving a provider...');
    const provProfile = await ProviderProfile.findOne({ user: testProvUser._id });
    const approveRes = await makeRequest(
      app,
      'PUT',
      `/api/admin/providers/${provProfile._id}/verify`,
      { status: 'verified' },
      adminToken
    );
    assert(
      approveRes.status === 200 && approveRes.body.profile.verificationStatus === 'verified',
      'Scenario 10A: Admin successfully verified provider'
    );

    // Now provider accepts booking
    const verifiedAccept = await makeRequest(
      app,
      'PUT',
      `/api/provider/bookings/${sampleBooking._id}/status`,
      { status: 'accepted' },
      providerToken
    );
    assert(
      verifiedAccept.status === 200 && verifiedAccept.body.booking.status === 'accepted',
      'Scenario 10B: Verified provider can now successfully accept bookings'
    );

    // SCENARIO 11: Logout and protected route handling without token
    console.log('\nTesting Scenario 11: Protected route access without token...');
    const noTokenRes = await makeRequest(app, 'GET', '/api/admin/dashboard-stats');
    assert(
      noTokenRes.status === 401,
      'Scenario 11: Unauthenticated request to protected route blocked with 401 Unauthorized'
    );

    // SCENARIO 12: Password reset
    console.log('\nTesting Scenario 12: Password reset flow...');
    const forgotRes = await makeRequest(app, 'POST', '/api/auth/forgot-password', {
      email: customerEmail
    });
    const resetToken = forgotRes.body.resetToken;
    assert(
      forgotRes.status === 200 && resetToken,
      'Scenario 12A: Password reset token generated successfully'
    );

    const newPassword = 'NewSecretPassword2026!';
    const resetRes = await makeRequest(
      app,
      'PUT',
      `/api/auth/reset-password/${resetToken}`,
      {
        password: newPassword,
        confirmPassword: newPassword
      }
    );
    assert(
      resetRes.status === 200,
      'Scenario 12B: Password successfully reset with valid reset token'
    );

    const newLoginRes = await makeRequest(app, 'POST', '/api/auth/login', {
      email: customerEmail,
      password: newPassword,
      expectedRole: 'customer'
    });
    assert(
      newLoginRes.status === 200 && newLoginRes.body.token,
      'Scenario 12C: Customer logged in successfully with new password'
    );

    console.log('\n======================================================');
    console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('======================================================\n');

    process.exit(failed > 0 ? 1 : 0);
  } catch (error) {
    console.error('Test execution error:', error);
    process.exit(1);
  }
}

// Connect DB and run tests
mongoose
  .connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skillconnect')
  .then(() => {
    runAllVerificationTests();
  })
  .catch((err) => {
    console.error('Database connection failed in test runner:', err);
    process.exit(1);
  });
