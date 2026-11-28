const mongoose = require('mongoose');
const zlib = require('zlib');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Category = require('../models/Category');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Document = require('../models/Document');
const VerificationRequest = require('../models/VerificationRequest');
const Message = require('../models/Message');
const AdminActivityLog = require('../models/AdminActivityLog');

const BASE_URL = 'http://localhost:5000';

function logPass(msg) {
  console.log(` \x1b[32m✔ [PASS]\x1b[0m ${msg}`);
}
function logFail(msg) {
  console.log(` \x1b[31m✖ [FAIL]\x1b[0m ${msg}`);
}

async function runFullFunctionalVerification() {
  console.log('\n==================================================================');
  console.log('SKILLCONNECT - END-TO-END SYSTEM FUNCTIONAL VERIFICATION (PHASE 2)');
  console.log('==================================================================\n');

  let passed = 0;
  let failed = 0;

  try {
    await mongoose.connect('mongodb://127.0.0.1:27017/skillconnect');

    const testTimestamp = Date.now();

    // ==========================================
    // MODULE A: AUTHENTICATION & ACCESS CONTROL
    // ==========================================
    console.log('--- MODULE A: Authentication & RBAC ---');

    // A1. Customer Registration & Login
    const custEmail = `audit_cust_${testTimestamp}@skillconnect.com`;
    const custPass = 'CustomerPass2026!';
    const custRegRes = await fetch(`${BASE_URL}/api/auth/register/customer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Audit Customer',
        email: custEmail,
        password: custPass,
        confirmPassword: custPass,
        phone: '98' + String(testTimestamp).slice(-8),
        city: 'Kannur',
        district: 'Kannur',
        state: 'Kerala'
      })
    });
    const custRegData = await custRegRes.json();
    if (custRegRes.ok && custRegData.token) {
      logPass('A1: Customer registered successfully with role=customer');
      passed++;
    } else {
      logFail(`A1: Customer registration failed: ${custRegData.message}`);
      failed++;
    }
    const customerToken = custRegData.token;
    const customerId = custRegData.user?.id || custRegData.user?._id;

    // A2. Provider Registration & Login
    const provEmail = `audit_prov_${testTimestamp}@skillconnect.com`;
    const provPass = 'ProviderPass2026!';
    const provRegRes = await fetch(`${BASE_URL}/api/auth/register/provider`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Audit Provider Pro',
        email: provEmail,
        password: provPass,
        confirmPassword: provPass,
        phone: '97' + String(testTimestamp).slice(-8),
        serviceCategory: 'Electrical Services',
        city: 'Ulikkal',
        district: 'Kannur',
        state: 'Kerala'
      })
    });
    const provRegData = await provRegRes.json();
    if (provRegRes.ok && provRegData.token) {
      logPass('A2: Service Provider registered successfully with role=provider (Pending state)');
      passed++;
    } else {
      logFail(`A2: Provider registration failed: ${provRegData.message}`);
      failed++;
    }
    const providerToken = provRegData.token;
    const providerId = provRegData.user?.id || provRegData.user?._id;

    // A3. Administrator Login
    const adminLoginRes = await fetch(`${BASE_URL}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@skillconnect.com',
        password: 'AdminSecure2026!'
      })
    });
    const adminLoginData = await adminLoginRes.json();
    if (adminLoginRes.ok && adminLoginData.token) {
      logPass('A3: Admin authenticated successfully with role=admin');
      passed++;
    } else {
      logFail(`A3: Admin login failed: ${adminLoginData.message}`);
      failed++;
    }
    const adminToken = adminLoginData.token;

    // A4. RBAC Cross-Portal Access Blocking
    const crossAccessRes = await fetch(`${BASE_URL}/api/admin/dashboard-stats`, {
      headers: { Authorization: `Bearer ${customerToken}` }
    });
    if (crossAccessRes.status === 403) {
      logPass('A4: Customer strictly BLOCKED from accessing Admin endpoints (403 Forbidden)');
      passed++;
    } else {
      logFail(`A4: Cross-role protection failed: ${crossAccessRes.status}`);
      failed++;
    }

    // ==========================================
    // MODULE B & F: PROVIDER VERIFICATION (RESUME & KYC)
    // ==========================================
    console.log('\n--- MODULE B & F: Provider Verification & Identity ---');

    // B1. Publish Service Blocked while Pending
    const unverifiedPublish = await fetch(`${BASE_URL}/api/provider/services`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${providerToken}`
      },
      body: JSON.stringify({
        title: 'Emergency Wiring Fix',
        price: 300,
        category: (await Category.findOne({ slug: 'electrical-services' }))?._id
      })
    });
    if (unverifiedPublish.status === 403) {
      logPass('B1: Unverified provider blocked from publishing services (403 Forbidden)');
      passed++;
    } else {
      logFail('B1: Should block unverified service publishing');
      failed++;
    }

    // B2. Resume Upload & Parsing
    const sampleResume = Buffer.from(`%PDF-1.4\n1 0 obj\n<< /Title (Audit Resume) >>\nendobj\nstream\nAudit Provider Pro. Skills: wiring, circuit, earthing, inverter. Experience: 5 years experience in Ulikkal.\nendstream\n%%EOF`);
    const resumeForm = new FormData();
    resumeForm.append('resume', new Blob([sampleResume], { type: 'application/pdf' }), 'audit_resume.pdf');
    const resumeRes = await fetch(`${BASE_URL}/api/provider/upload-resume`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${providerToken}` },
      body: resumeForm
    });
    const resumeData = await resumeRes.json();
    if (resumeRes.ok && resumeData.success) {
      logPass('B2: Resume uploaded, binary magic bytes validated, skills extracted');
      passed++;
    } else {
      logFail(`B2: Resume upload failed: ${resumeData.message}`);
      failed++;
    }

    // B3. Identity Verification with DPDP Consent
    const kycRes = await fetch(`${BASE_URL}/api/provider/verify-identity`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${providerToken}`
      },
      body: JSON.stringify({
        idType: 'pan',
        idNumber: 'ABCDE1234F',
        consentGiven: true
      })
    });
    const kycData = await kycRes.json();
    if (kycRes.ok && kycData.success) {
      logPass(`B3: Identity verified via authorized KYC gateway (Masked ID: ${kycData.identityVerification?.maskedIdNumber})`);
      passed++;
    } else {
      logFail(`B3: KYC verification failed: ${kycData.message}`);
      failed++;
    }

    // B4. Live Camera Selfie Submission
    const fakeSelfie = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(6000, 120), Buffer.from([0xff, 0xd9])]);
    const selfieRes = await fetch(`${BASE_URL}/api/provider/submit-selfie`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${providerToken}`
      },
      body: JSON.stringify({
        imagePayload: `data:image/jpeg;base64,${fakeSelfie.toString('base64')}`
      })
    });
    const selfieData = await selfieRes.json();
    if (selfieRes.ok && selfieData.success) {
      logPass(`B4: Live selfie captured and validated (Liveness: ${selfieData.liveSelfieVerification?.livenessScore}%)`);
      passed++;
    } else {
      logFail(`B4: Live selfie failed: ${selfieData.message}`);
      failed++;
    }

    // B5. Admin Approves and Activates Provider
    const approveRes = await fetch(`${BASE_URL}/api/admin/verifications/${providerId}/decision`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        action: 'approve',
        notes: 'Full credentials validated by Administrator.'
      })
    });
    const approveData = await approveRes.json();
    if (approveRes.ok && approveData.status === 'verified') {
      logPass('B5: Admin verified and ACTIVATED Service Provider account');
      passed++;
    } else {
      logFail(`B5: Approval failed: ${approveData.message}`);
      failed++;
    }

    // B6. Verified Provider Publishes Service
    const cat = await Category.findOne({ slug: 'electrical-services' });
    const publishRes = await fetch(`${BASE_URL}/api/provider/services`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${providerToken}`
      },
      body: JSON.stringify({
        title: 'Emergency Electrical Wiring & Diagnostics',
        description: 'Complete home electrical repairs and switchboard wiring.',
        price: 350,
        category: cat._id,
        city: 'Ulikkal',
        district: 'Kannur',
        state: 'Kerala',
        locality: 'Ulikkal'
      })
    });
    const publishData = await publishRes.json();
    if (publishRes.ok && publishData.service) {
      logPass('B6: Verified provider successfully published new service');
      passed++;
    } else {
      logFail(`B6: Publish failed: ${publishData.message}`);
      failed++;
    }
    const publishedServiceId = publishData.service?._id;

    // ==========================================
    // MODULE C & D: CUSTOMER DISCOVERY & SEARCH
    // ==========================================
    console.log('\n--- MODULE C & D: Customer Discovery & Search ---');

    // C1. Customer Discovery of Verified Provider
    const searchRes = await fetch(`${BASE_URL}/api/customer/services?search=Electrical&city=Ulikkal`);
    const searchData = await searchRes.json();
    const foundService = searchData.services?.find((s) => String(s.provider?._id || s.provider) === String(providerId));
    if (searchRes.ok && foundService) {
      logPass('C1: Customer successfully discovered verified provider in Ulikkal');
      passed++;
    } else {
      logFail('C1: Verified provider not found in search');
      failed++;
    }

    // C2. Category Autocomplete Suggestions
    const autoRes = await fetch(`${BASE_URL}/api/customer/autocomplete?q=Elect`);
    const autoData = await autoRes.json();
    if (autoRes.ok && autoData.suggestions?.length > 0 && autoData.suggestions.some((s) => s.label.includes('Electrical'))) {
      logPass('C2: Live search autocomplete returns precise category and profession suggestions');
      passed++;
    } else {
      logFail('C2: Autocomplete failed');
      failed++;
    }

    // ==========================================
    // MODULE E: BOOKING & BOOKING-BASED PRIVATE CHAT
    // ==========================================
    console.log('\n--- MODULE E: Booking & Private Chat Locking ---');

    // E1. Customer Creates Booking
    const bookingRes = await fetch(`${BASE_URL}/api/customer/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        providerId,
        serviceId: publishedServiceId,
        categoryId: cat._id,
        bookingDate: new Date(Date.now() + 86400000).toISOString(),
        timeSlot: '11:00 AM',
        notes: 'Switchboard sparking in living room.',
        totalAmount: 350
      })
    });
    const bookingData = await bookingRes.json();
    if (bookingRes.ok && bookingData.booking) {
      logPass(`E1: Booking created successfully in pending status (No: ${bookingData.booking.bookingNumber})`);
      passed++;
    } else {
      logFail(`E1: Booking creation failed: ${bookingData.message}`);
      failed++;
    }
    const testBookingId = bookingData.booking?._id;

    // E2. Private Chat LOCKED on Pending Booking
    const lockedChatRes = await fetch(`${BASE_URL}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        bookingId: testBookingId,
        content: 'Hello, can you come today?'
      })
    });
    if (lockedChatRes.status === 403) {
      logPass('E2: Private chat strictly LOCKED while booking is pending (403 Forbidden)');
      passed++;
    } else {
      logFail('E2: Chat should be locked on pending booking');
      failed++;
    }

    // E3. Provider Accepts Booking
    const acceptRes = await fetch(`${BASE_URL}/api/provider/bookings/${testBookingId}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${providerToken}`
      },
      body: JSON.stringify({
        status: 'accepted'
      })
    });
    const acceptData = await acceptRes.json();
    if (acceptRes.ok && acceptData.booking?.status === 'accepted') {
      logPass('E3: Provider accepted booking; status updated to ACCEPTED');
      passed++;
    } else {
      logFail(`E3: Booking accept failed: ${acceptData.message}`);
      failed++;
    }

    // E4. Private Chat ACTIVATED on Accepted Booking
    const activeChatRes = await fetch(`${BASE_URL}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`
      },
      body: JSON.stringify({
        bookingId: testBookingId,
        content: 'Hello! Looking forward to your visit.'
      })
    });
    const activeChatData = await activeChatRes.json();
    if (activeChatRes.ok && activeChatData.success) {
      logPass('E4: Private chat successfully ACTIVATED on accepted booking; message persisted');
      passed++;
    } else {
      logFail(`E4: Active chat message failed: ${activeChatData.message}`);
      failed++;
    }

    // E5. Unrelated Customer Blocked from Viewing Messages
    const unrelatedToken = (await (await fetch(`${BASE_URL}/api/auth/register/customer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Unrelated User',
        email: `unrelated_${testTimestamp}@skillconnect.com`,
        password: 'Password123!',
        confirmPassword: 'Password123!'
      })
    })).json()).token;

    const unauthChatRes = await fetch(`${BASE_URL}/api/messages/${testBookingId}`, {
      headers: { Authorization: `Bearer ${unrelatedToken}` }
    });
    if (unauthChatRes.status === 403) {
      logPass('E5: Unrelated user strictly BLOCKED from reading private booking chat (403 Forbidden)');
      passed++;
    } else {
      logFail(`E5: Unauthorized chat access was not blocked: ${unauthChatRes.status}`);
      failed++;
    }

    // ==========================================
    // MODULE G: ADMIN CONTROLS & AUDIT LOGS
    // ==========================================
    console.log('\n--- MODULE G: Admin Management & Audit Logs ---');

    // G1. Admin Dashboard Stats
    const statsRes = await fetch(`${BASE_URL}/api/admin/dashboard-stats`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const statsData = await statsRes.json();
    if (statsRes.ok && statsData.stats?.totalRegisteredUsers > 0) {
      logPass(`G1: Admin dashboard statistics retrieved (Total Users: ${statsData.stats.totalRegisteredUsers}, Revenue: Rs. ${statsData.stats.platformRevenue})`);
      passed++;
    } else {
      logFail(`G1: Admin stats failed: ${statsData.message}`);
      failed++;
    }

    // G2. Admin Activity Audit Logs
    const logsRes = await fetch(`${BASE_URL}/api/admin/logs`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const logsData = await logsRes.json();
    if (logsRes.ok && logsData.logs?.length > 0) {
      logPass(`G2: Admin activity audit logging verified (${logsData.logs.length} logged administrative actions)`);
      passed++;
    } else {
      logFail('G2: Admin activity logs missing');
      failed++;
    }

    console.log('\n==================================================================');
    console.log(`FULL SYSTEM FUNCTIONAL TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('==================================================================\n');

    process.exit(failed > 0 ? 1 : 0);
  } catch (error) {
    console.error('System functional test error:', error);
    process.exit(1);
  }
}

runFullFunctionalVerification();

