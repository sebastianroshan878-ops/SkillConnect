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

// Helper to make multipart file upload requests
function makeMultipartRequest(app, method, url, fields = {}, file = null, token = null) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      const boundary = '----SkillConnectBoundary' + Math.random().toString(16).substring(2);

      let chunks = [];
      for (const [k, v] of Object.entries(fields)) {
        chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`));
      }
      if (file) {
        chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${file.fieldname}"; filename="${file.filename}"\r\nContent-Type: ${file.mimetype}\r\n\r\n`));
        chunks.push(file.buffer);
        chunks.push(Buffer.from('\r\n'));
      }
      chunks.push(Buffer.from(`--${boundary}--\r\n`));

      const payload = Buffer.concat(chunks);

      const headers = {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': payload.length
      };
      if (token) headers['Authorization'] = `Bearer ${token}`;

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
              resolve({ status: res.statusCode, body: JSON.parse(responseBody) });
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

      req.write(payload);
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
    const adminPassword = process.env.ADMIN_INITIAL_PASSWORD || process.env.ADMIN_PASSWORD || 'AdminSecure2026!';
    const adminLoginRes = await makeRequest(app, 'POST', '/api/auth/admin/login', {
      email: process.env.ADMIN_EMAIL || 'admin@skillconnect.com',
      password: adminPassword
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

    // SCENARIO 13: Login with Username (Customer, Provider, Admin)
    console.log('\nTesting Scenario 13: Login with Username identifier...');
    const custUserDoc = await User.findOne({ email: customerEmail });
    const provUserDoc = await User.findOne({ email: providerEmail });

    const custUsernameLogin = await makeRequest(app, 'POST', '/api/auth/login', {
      identifier: custUserDoc.username,
      password: newPassword,
      expectedRole: 'customer'
    });
    assert(
      custUsernameLogin.status === 200 && custUsernameLogin.body.token && custUsernameLogin.body.user.username === custUserDoc.username,
      `Scenario 13A: Customer logged in using username "${custUserDoc.username}"`
    );

    const provUsernameLogin = await makeRequest(app, 'POST', '/api/auth/login', {
      identifier: provUserDoc.username,
      password: testPassword,
      expectedRole: 'provider'
    });
    assert(
      provUsernameLogin.status === 200 && provUsernameLogin.body.token && provUsernameLogin.body.user.username === provUserDoc.username,
      `Scenario 13B: Provider logged in using username "${provUserDoc.username}"`
    );

    const adminUsername = process.env.ADMIN_USERNAME || 'admin';
    const adminUsernameLogin = await makeRequest(app, 'POST', '/api/auth/admin/login', {
      identifier: adminUsername,
      password: adminPassword
    });
    assert(
      adminUsernameLogin.status === 200 && adminUsernameLogin.body.token,
      `Scenario 13C: Admin logged in using admin username "${adminUsername}"`
    );

    // SCENARIO 14: Google OAuth endpoint authentication
    console.log('\nTesting Scenario 14: Google OAuth integration...');
    const googleCustomerRes = await makeRequest(app, 'POST', '/api/auth/google', {
      role: 'customer',
      profileData: {
        email: `google.user.${testId}@gmail.com`,
        name: 'Google Verified User',
        avatar: 'https://lh3.googleusercontent.com/test-avatar',
        sub: `google_id_${testId}`
      }
    });
    assert(
      (googleCustomerRes.status === 200 || googleCustomerRes.status === 201) &&
        googleCustomerRes.body.token &&
        googleCustomerRes.body.user.role === 'customer' &&
        googleCustomerRes.body.user.googleId === `google_id_${testId}`,
      'Scenario 14A: Google user authenticated and created with role=customer'
    );

    // Test Google OAuth for Provider
    const googleProviderRes = await makeRequest(app, 'POST', '/api/auth/google', {
      role: 'provider',
      profileData: {
        email: `google.provider.${testId}@gmail.com`,
        name: 'Google Provider User',
        avatar: 'https://lh3.googleusercontent.com/test-prov-avatar',
        sub: `google_prov_id_${testId}`
      }
    });
    assert(
      (googleProviderRes.status === 200 || googleProviderRes.status === 201) &&
        googleProviderRes.body.token &&
        googleProviderRes.body.user.role === 'provider',
      'Scenario 14B: Google user authenticated and created with role=provider'
    );

    // SCENARIO 15: User Data Privacy Controls & Export
    console.log('\nTesting Scenario 15: User privacy controls & GDPR/DPDP data export...');
    const privGet = await makeRequest(app, 'GET', '/api/auth/privacy-settings', null, customerToken);
    assert(
      privGet.status === 200 && privGet.body.privacySettings,
      'Scenario 15A: Successfully fetched user privacy settings'
    );

    const privPut = await makeRequest(
      app,
      'PUT',
      '/api/auth/privacy-settings',
      {
        hideExactAddress: true,
        showPhoneToClients: false,
        showEmailToClients: false,
        allowLocationDiscovery: true
      },
      customerToken
    );
    assert(
      privPut.status === 200 && privPut.body.privacySettings.hideExactAddress === true,
      'Scenario 15B: Successfully updated user privacy preferences (address masking enforced)'
    );

    const exportRes = await makeRequest(app, 'GET', '/api/auth/export-data', null, customerToken);
    assert(
      exportRes.status === 200 && exportRes.body.exportMetadata && exportRes.body.profile,
      'Scenario 15C: Successfully exported complete user personal data archive in JSON'
    );

    // SCENARIO 16: Secure Document Upload & Binary Magic Bytes Enforcement
    console.log('\nTesting Scenario 16: Secure document upload & magic bytes validation...');
    // Create valid minimal PDF buffer with valid %PDF-1.4 header
    const validPdfBuffer = Buffer.from(
      '%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>\nendobj\n4 0 obj\n<< /Length 110 >>\nstream\nBT\n/F1 12 Tf\n100 700 Td\n(Test Electrician Resume - Work Experience: 5 years in Electrical Wiring. Skills: Wiring, Circuit repair.) Tj\nET\nendstream\nendobj\nxref\n0 5\n0000000000 65535 f\n0000000009 00000 n\n0000000058 00000 n\n0000000115 00000 n\n0000000214 00000 n\ntrailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n378\n%%EOF\n'
    );

    const validUpload = await makeMultipartRequest(
      app,
      'POST',
      '/api/documents/upload',
      {
        documentType: 'resume',
        title: 'Electrical Certification Resume'
      },
      {
        fieldname: 'file',
        filename: 'resume.pdf',
        mimetype: 'application/pdf',
        buffer: validPdfBuffer
      },
      providerToken
    );

    assert(
      validUpload.status === 201 && validUpload.body.document && validUpload.body.document.fileHash,
      'Scenario 16A: Valid PDF uploaded and analyzed with magic bytes verification'
    );
    const uploadedDocId = validUpload.body.document ? validUpload.body.document.id : null;

    // Test rejection of malicious file disguised as .pdf (fake magic bytes)
    const fakeExecutableBuffer = Buffer.from('MZ\x90\x00\x03\x00\x00\x00MALICIOUS_SIMULATED_BINARY');
    const maliciousUpload = await makeMultipartRequest(
      app,
      'POST',
      '/api/documents/upload',
      {
        documentType: 'id_proof',
        title: 'Disguised Executable'
      },
      {
        fieldname: 'file',
        filename: 'malicious.pdf',
        mimetype: 'application/pdf',
        buffer: fakeExecutableBuffer
      },
      providerToken
    );

    assert(
      maliciousUpload.status === 400 && maliciousUpload.body.message.includes('Security validation failed'),
      'Scenario 16B: Malicious disguised file rejected immediately due to invalid binary magic bytes'
    );

    // SCENARIO 17: SHA-256 Duplicate Document Detection Alert
    console.log('\nTesting Scenario 17: SHA-256 cross-account duplicate document detection...');
    // Create a second provider account
    const secondProviderEmail = `second.provider.${testId}@test.com`;
    const prov2Reg = await makeRequest(app, 'POST', '/api/auth/register/provider', {
      name: 'Second Provider User',
      email: secondProviderEmail,
      phone: '9876543210',
      password: testPassword,
      confirmPassword: testPassword,
      serviceCategory: 'Electrical Services',
      street: 'Market Road',
      city: 'Kannur',
      district: 'Kannur',
      state: 'Kerala'
    });
    const prov2Token = prov2Reg.body.token;

    // Upload the exact same valid PDF under second provider
    const duplicateUpload = await makeMultipartRequest(
      app,
      'POST',
      '/api/documents/upload',
      {
        documentType: 'resume',
        title: 'Copied Resume'
      },
      {
        fieldname: 'file',
        filename: 'resume_copy.pdf',
        mimetype: 'application/pdf',
        buffer: validPdfBuffer
      },
      prov2Token
    );

    assert(
      duplicateUpload.status === 201 &&
        duplicateUpload.body.document.aiVerificationReport.isDuplicate === true &&
        duplicateUpload.body.document.aiVerificationReport.recommendation ===
          'HIGH_RISK_POSSIBLE_TAMPERING_OR_DUPLICATE',
      'Scenario 17: Re-used document detected across different accounts via SHA-256 hash alert'
    );

    // SCENARIO 18: Isolated Private Storage & Signed URL Stream Access
    console.log('\nTesting Scenario 18: Private document storage & signed URL access...');
    // Document must not be statically reachable in public /uploads/
    const publicUrlCheck = await makeRequest(
      app,
      'GET',
      `/uploads/${validUpload.body.document.id}.pdf`
    );
    assert(
      publicUrlCheck.status === 404,
      'Scenario 18A: Private documents are completely excluded from public static /uploads/'
    );

    // Generate short-lived HMAC signed URL
    const signedUrlRes = await makeRequest(
      app,
      'GET',
      `/api/documents/${uploadedDocId}/signed-url`,
      null,
      providerToken
    );
    assert(
      signedUrlRes.status === 200 && signedUrlRes.body.signedUrl,
      'Scenario 18B: Generated short-lived HMAC-signed document access URL'
    );

    // Access document stream via signed URL
    const streamRes = await makeRequest(app, 'GET', signedUrlRes.body.signedUrl);
    assert(
      streamRes.status === 200 && streamRes.raw && streamRes.raw.includes('%PDF-1.4'),
      'Scenario 18C: Verified secure streaming of private document via signed token'
    );

    // SCENARIO 19: Real-World Test Scenario: Ulikkal, Kannur, Kerala Electrical Services
    console.log('\nTesting Scenario 19: Ulikkal, Kannur, Kerala service provider & Near Me search...');
    const ulikkalEmail = `ulikkal.electrician.${testId}@test.com`;
    const ulikkalReg = await makeRequest(app, 'POST', '/api/auth/register/provider', {
      name: 'Ramesh Ulikkal Electricals',
      email: ulikkalEmail,
      phone: '9447123456',
      password: testPassword,
      confirmPassword: testPassword,
      serviceCategory: 'Electrical Services',
      street: 'Near Bus Stand, Ulikkal',
      city: 'Ulikkal',
      district: 'Kannur',
      state: 'Kerala',
      postalCode: '670705'
    });
    assert(
      ulikkalReg.status === 201 && ulikkalReg.body.user,
      'Scenario 19A: Provider registered in Ulikkal, Kannur, Kerala'
    );
    const ulikkalToken = ulikkalReg.body.token;
    const ulikkalUserId = ulikkalReg.body.user.id;

    // Admin approves the Ulikkal provider verification
    const adminDecision = await makeRequest(
      app,
      'POST',
      `/api/admin/verifications/${ulikkalUserId}/decision`,
      {
        action: 'approve',
        notes: 'Verified all wireman credentials for Ulikkal service area.'
      },
      adminToken
    );
    assert(
      adminDecision.status === 200 && adminDecision.body.status === 'verified',
      'Scenario 19B: Admin approved Ulikkal provider verification in Admin Center'
    );

    // Ulikkal provider creates Electrical Services (now permitted because verified)
    const CategoryModel = require('../models/Category');
    let elecCategory = await CategoryModel.findOne({ slug: 'electrical' });
    if (!elecCategory) {
      elecCategory = await CategoryModel.findOne();
    }

    const serviceRes = await makeRequest(
      app,
      'POST',
      '/api/provider/services',
      {
        title: 'Home Electrical Repair & Wiring',
        description: 'Complete home electrical wiring, short circuit repair, and appliance setup.',
        price: 299,
        priceUnit: 'fixed',
        category: elecCategory ? elecCategory._id : null,
        city: 'Ulikkal',
        district: 'Kannur',
        state: 'Kerala',
        locality: 'Ulikkal'
      },
      ulikkalToken
    );
    assert(
      serviceRes.status === 201 && serviceRes.body.service,
      'Scenario 19C: Verified provider created Electrical Services in Ulikkal'
    );

    // Customer performs "Near Me" search at Ulikkal coordinates [75.6027, 11.9866]
    const nearMeSearch = await makeRequest(
      app,
      'GET',
      '/api/customer/services?latitude=11.9866&longitude=75.6027&radius=25&sortBy=nearest'
    );
    assert(
      nearMeSearch.status === 200 && nearMeSearch.body.services && nearMeSearch.body.services.length > 0,
      'Scenario 19D: Customer performed Near Me search in Ulikkal successfully'
    );

    const foundUlikkal = nearMeSearch.body.services.find(
      (s) => s.title === 'Home Electrical Repair & Wiring'
    );
    assert(
      foundUlikkal !== undefined && foundUlikkal.distanceKm !== null && foundUlikkal.distanceKm <= 5,
      `Scenario 19E: Found approved Ulikkal provider with precise Haversine distance (${foundUlikkal ? foundUlikkal.distanceKm : 'N/A'} km, label: "${foundUlikkal ? foundUlikkal.distanceFormatted : ''}")`
    );

    assert(
      foundUlikkal && !foundUlikkal.provider.address,
      'Scenario 19F: Privacy check: Exact street address is masked from public search results'
    );

    // SCENARIO 20: India-Wide Location Support Catalog
    console.log('\nTesting Scenario 20: India-wide location catalog...');
    const indiaLocs = await makeRequest(app, 'GET', '/api/customer/india-locations');
    assert(
      indiaLocs.status === 200 &&
        indiaLocs.body.locations.ulikkal &&
        indiaLocs.body.statesAndUts.length === 36,
      'Scenario 20: India-wide location catalog verified (36 States & UTs + Ulikkal registry)'
    );

    // SCENARIO 21: Admin Moderation & Immediate Session Invalidation (Token Revocation)
    console.log('\nTesting Scenario 21: Admin moderation, user ban & session revocation...');
    const banRes = await makeRequest(
      app,
      'POST',
      `/api/admin/users/${ulikkalUserId}/ban`,
      {
        isBanned: true,
        reason: 'Policy investigation'
      },
      adminToken
    );
    assert(
      banRes.status === 200 && banRes.body.user.isBanned === true,
      'Scenario 21A: Admin banned user account and incremented tokenVersion'
    );

    // Previously issued ulikkalToken must now be rejected immediately!
    const rejectedReq = await makeRequest(
      app,
      'GET',
      '/api/provider/dashboard-stats',
      null,
      ulikkalToken
    );
    assert(
      rejectedReq.status === 403 || rejectedReq.status === 401,
      'Scenario 21B: Session invalidated: Banned provider token is immediately blocked from accessing APIs'
    );

    // Unban provider
    const unbanRes = await makeRequest(
      app,
      'POST',
      `/api/admin/users/${ulikkalUserId}/ban`,
      {
        isBanned: false
      },
      adminToken
    );
    assert(
      unbanRes.status === 200 && unbanRes.body.user.isBanned === false,
      'Scenario 21C: Admin unbanned provider successfully'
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

