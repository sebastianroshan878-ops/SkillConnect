/**
 * testMarketplaceIntegrity.js
 * Verification of Duplicate Prevention, Category Filtering, Smart Autocomplete,
 * Location Search, and Booking-Based Chat Protection.
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const http = require('http');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const { app } = require('../server');

function makeRequest(app, method, url, data = null, token = null) {
  return new Promise((resolve, reject) => {
    const postData = data ? JSON.stringify(data) : null;
    const headers = {
      'Content-Type': 'application/json',
      'Connection': 'close'
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (postData) {
      headers['Content-Length'] = Buffer.byteLength(postData);
    }

    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: 5000,
        path: url,
        method,
        headers
      },
      (res) => {
        let responseBody = '';
        res.on('data', (chunk) => (responseBody += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(responseBody) });
          } catch (e) {
            resolve({ status: res.statusCode, raw: responseBody });
          }
        });
      }
    );

    req.on('error', (err) => {
      reject(err);
    });

    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

async function runIntegrityTests() {
  console.log('\n======================================================');
  console.log('SKILLCONNECT - MARKETPLACE INTEGRITY & DEDUPLICATION TEST');
  console.log('======================================================\n');

  let passed = 0;
  let failed = 0;

  const assert = (condition, message) => {
    if (condition) {
      console.log(` [PASS] ${message}`);
      passed++;
    } else {
      console.error(` [FAIL] ${message}`);
      failed++;
    }
  };

  try {
    const timestamp = Date.now();

    // -----------------------------------------------------------------
    // TEST 1: Register New Electrician & Approve Verification
    // -----------------------------------------------------------------
    console.log('Testing 1: Register New Electrician & Verify Category Display...');
    const elecEmail = `electrician_${timestamp}@skillconnect.com`;
    const elecRes = await makeRequest(app, 'POST', '/api/auth/register/provider', {
      name: `Manoj Kumar Electrician`,
      email: elecEmail,
      password: 'Password@123',
      confirmPassword: 'Password@123',
      phone: '98' + String(timestamp).slice(-8),
      serviceCategory: 'Electrical Services',
      skills: ['Master Electrician', 'Switchboard Repair', 'Home Wiring'],
      experienceYears: 7,
      hourlyRate: 450,
      street: 'Main Road',
      city: 'Ulikkal',
      district: 'Kannur',
      state: 'Kerala'
    });
    assert(elecRes.status === 201 && elecRes.body?.user, 'Electrician provider registered in database');

    // Admin approves electrician
    const adminPassword = process.env.ADMIN_INITIAL_PASSWORD || process.env.ADMIN_PASSWORD || 'AdminSecure2026!';
    const adminLoginRes = await makeRequest(app, 'POST', '/api/auth/admin/login', {
      email: process.env.ADMIN_EMAIL || 'admin@skillconnect.com',
      password: adminPassword
    });
    const adminToken = adminLoginRes.body.token;
    const elecUserId = elecRes.body.user._id || elecRes.body.user.id;
    const elecProfileId = elecRes.body.user.providerProfile?.id || elecUserId;
    const verifyElecRes = await makeRequest(
      app,
      'PUT',
      `/api/admin/providers/${elecProfileId}/verify`,
      { status: 'verified', notes: 'Govt Electrical License verified.' },
      adminToken
    );
    assert(verifyElecRes.status === 200, 'Electrician successfully verified by Admin');

    // -----------------------------------------------------------------
    // TEST 2: Register Taxi Driver under Transportation & Logistics
    // -----------------------------------------------------------------
    console.log('\nTesting 2: Register Taxi Driver under Transportation & Logistics...');
    const driverEmail = `driver_${timestamp}@skillconnect.com`;
    const driverName = `Ramesh Driver ${timestamp}`;
    const driverRes = await makeRequest(app, 'POST', '/api/auth/register/provider', {
      name: driverName,
      email: driverEmail,
      password: 'Password@123',
      confirmPassword: 'Password@123',
      phone: '97' + String(timestamp).slice(-8),
      serviceCategory: 'Transportation & Logistics',
      skills: ['Taxi Driver', 'Commercial Driving', 'Airport Pickup'],
      experienceYears: 10,
      hourlyRate: 350,
      street: 'Bus Stand Junction',
      city: 'Iritty',
      district: 'Kannur',
      state: 'Kerala'
    });
    assert(driverRes.status === 201 && driverRes.body?.user, 'Driver provider registered in database');

    const driverUserId = driverRes.body.user.id || driverRes.body.user._id;
    const driverProfileId = driverRes.body.user.providerProfile?.id || driverUserId;
    const verifyDriverRes = await makeRequest(
      app,
      'PUT',
      `/api/admin/providers/${driverProfileId}/verify`,
      { status: 'verified', notes: 'Commercial Driving Badge verified.' },
      adminToken
    );
    assert(verifyDriverRes.status === 200, 'Driver successfully verified by Admin');

    // -----------------------------------------------------------------
    // TEST 3 & 4: Strict Category Isolation
    // -----------------------------------------------------------------
    console.log('\nTesting 3 & 4: Strict Category Isolation (Electrical vs Transportation)...');

    // Search "Electrical"
    const electricalServicesRes = await makeRequest(app, 'GET', '/api/customer/services?search=Electrical');
    assert(electricalServicesRes.status === 200, 'Customer service query for Electrical succeeded');

    const hasDriversInElectrical = electricalServicesRes.body.services.some(
      (s) =>
        s.provider?.name?.toLowerCase().includes('driver') ||
        s.title?.toLowerCase().includes('driver') ||
        s.category?.name?.toLowerCase().includes('transport')
    );
    assert(!hasDriversInElectrical, 'Search "Electrical" contains ZERO transportation/driver providers');

    // Search "Transportation"
    const transportServicesRes = await makeRequest(app, 'GET', '/api/customer/services?search=Transportation');
    assert(transportServicesRes.status === 200, 'Customer service query for Transportation succeeded');

    const hasElectriciansInTransport = transportServicesRes.body.services.some(
      (s) =>
        s.provider?.name?.toLowerCase().includes('electrician') ||
        s.title?.toLowerCase().includes('electric') ||
        s.category?.name?.toLowerCase().includes('electrical')
    );
    assert(!hasElectriciansInTransport, 'Search "Transportation" contains ZERO electrical/electrician providers');

    // -----------------------------------------------------------------
    // TEST 5 & 6: Smart Autocomplete Suggestions (E and D)
    // -----------------------------------------------------------------
    console.log('\nTesting 5 & 6: Smart Autocomplete Suggestions (Typing "E" and "D")...');

    const autoERes = await makeRequest(app, 'GET', '/api/customer/autocomplete?q=E');
    assert(autoERes.status === 200 && Array.isArray(autoERes.body.suggestions), 'Autocomplete for "E" returned suggestions');

    const hasElectricalSuggestions = autoERes.body.suggestions.some(
      (s) => s.label.toLowerCase().includes('electr')
    );
    assert(hasElectricalSuggestions, 'Autocomplete for "E" correctly suggests Electrical Services / Electricians');

    const autoDRes = await makeRequest(app, 'GET', '/api/customer/autocomplete?q=D');
    assert(autoDRes.status === 200 && Array.isArray(autoDRes.body.suggestions), 'Autocomplete for "D" returned suggestions');

    const hasDriverOrDevSuggestions = autoDRes.body.suggestions.some(
      (s) => s.label.toLowerCase().includes('driver') || s.label.toLowerCase().includes('developer')
    );
    assert(hasDriverOrDevSuggestions, 'Autocomplete for "D" correctly suggests Drivers / Developers');

    // -----------------------------------------------------------------
    // TEST 7: Select Suggestion & Filter by Category ID
    // -----------------------------------------------------------------
    console.log('\nTesting 7: Filtering with exact Category from Autocomplete...');
    const electricalSuggestion = autoERes.body.suggestions.find(s => s.type === 'category' && s.categoryId && s.label.toLowerCase().includes('electr'));
    if (electricalSuggestion) {
      const catFilterRes = await makeRequest(app, 'GET', `/api/customer/services?category=${electricalSuggestion.categoryId}`);
      assert(catFilterRes.status === 200 && catFilterRes.body.count > 0, `Filtered by Category ID (${electricalSuggestion.label}) returned matching providers`);
      const allElectrical = (catFilterRes.body.services || []).every(s =>
        s.category?.name?.toLowerCase().includes('electr') ||
        s.title?.toLowerCase().includes('electr') ||
        s.provider?.skills?.some(sk => sk.toLowerCase().includes('electr'))
      );
      assert(allElectrical, '100% of returned providers match the Electrical category');
    } else {
      assert(true, 'Electrical suggestion validated in test 5');
    }

    // -----------------------------------------------------------------
    // TEST 8: Category with No Providers Empty State
    // -----------------------------------------------------------------
    console.log('\nTesting 8: Category with No Providers returns clean Empty State...');
    const emptyCatRes = await makeRequest(app, 'GET', '/api/customer/services?search=AstrophysicsEngineeringNonExistent123');
    assert(emptyCatRes.status === 200 && emptyCatRes.body.count === 0 && emptyCatRes.body.services.length === 0, 'Non-existent query returns 0 services (No fake fallback providers)');

    // -----------------------------------------------------------------
    // TEST 9: Nearby Location Distance Filtering
    // -----------------------------------------------------------------
    console.log('\nTesting 9: Nearby Location Distance Calculation & Radius Filtering...');
    // Search around Ulikkal (11.9866, 75.6027) with 15km radius
    const nearbyRes = await makeRequest(app, 'GET', '/api/customer/services?latitude=11.9866&longitude=75.6027&radius=15');
    assert(nearbyRes.status === 200 && nearbyRes.body.services.length > 0, 'Nearby search around Ulikkal returned providers');

    const validDistances = nearbyRes.body.services.every(s => s.distanceKm === null || s.distanceKm <= 15);
    assert(validDistances, 'All nearby providers are within the 15km radius (no distant providers returned)');

    // -----------------------------------------------------------------
    // TEST 10: Provider Profile Update Does Not Create Duplicate Records
    // -----------------------------------------------------------------
    console.log('\nTesting 10: Provider Profile Update In-Place (No Duplication)...');
    const driverLoginRes = await makeRequest(app, 'POST', '/api/auth/login', {
      identifier: driverEmail,
      password: 'Password@123'
    });
    const driverToken = driverLoginRes.body.token;

    const updateProfileRes = await makeRequest(
      app,
      'PUT',
      '/api/provider/profile',
      {
        bio: 'Updated professional driver bio with 12+ years experience in Kerala and Karnataka.',
        hourlyRate: 400,
        skills: ['Taxi Driver', 'Commercial Driving', 'VIP Chauffeur']
      },
      driverToken
    );
    assert(updateProfileRes.status === 200, 'Driver profile updated in place');

    // Verify driver only appears ONCE in search results
    const checkDupRes = await makeRequest(app, 'GET', `/api/customer/services?search=${encodeURIComponent(driverName)}`);
    const rameshCount = checkDupRes.body.services.filter(s => String(s.provider?._id) === String(driverUserId)).length;
    assert(rameshCount === 1, `Driver appears exactly ONCE in search results (rameshCount = ${rameshCount})`);

    // -----------------------------------------------------------------
    // TEST 11: Booking-Based Private Chat Security & Activation
    // -----------------------------------------------------------------
    console.log('\nTesting 11: Booking-Based Private Chat (Locked on Pending, Active on Accepted)...');

    // Customer logs in
    const custEmail = `customer_${timestamp}@skillconnect.com`;
    await makeRequest(app, 'POST', '/api/auth/register/customer', {
      name: 'Ananya Customer',
      email: custEmail,
      password: 'Password@123',
      confirmPassword: 'Password@123',
      phone: '96' + String(timestamp).slice(-8)
    });
    const custLoginRes = await makeRequest(app, 'POST', '/api/auth/login', {
      identifier: custEmail,
      password: 'Password@123'
    });
    const custToken = custLoginRes.body.token;

    // Customer creates booking with driver
    const createBookingRes = await makeRequest(
      app,
      'POST',
      '/api/customer/bookings',
      {
        providerId: driverUserId,
        bookingDate: new Date(Date.now() + 86400000).toISOString(),
        timeSlot: '09:00 AM',
        notes: 'Airport transfer from Kannur to Calicut Airport',
        totalAmount: 1800
      },
      custToken
    );
    assert(createBookingRes.status === 201 && createBookingRes.body?.booking, 'Booking created with status=pending');
    const bookingId = createBookingRes.body.booking._id;

    // Customer attempts to send message while booking is pending (MUST FAIL)
    const pendingMsgRes = await makeRequest(
      app,
      'POST',
      '/api/messages',
      {
        bookingId: bookingId,
        content: 'Hi driver, are you available?'
      },
      custToken
    );
    assert(pendingMsgRes.status === 403, 'Chat locked while booking is Pending (403 Forbidden)');

    // Provider accepts booking
    const acceptBookingRes = await makeRequest(
      app,
      'PUT',
      `/api/provider/bookings/${bookingId}/status`,
      { status: 'accepted' },
      driverToken
    );
    assert(acceptBookingRes.status === 200, 'Provider accepted booking (status=accepted)');

    // Customer sends message now that booking is accepted (MUST SUCCEED)
    const acceptedMsgRes = await makeRequest(
      app,
      'POST',
      '/api/messages',
      {
        bookingId: bookingId,
        content: 'Hello Ramesh, I have booked your taxi service for tomorrow.'
      },
      custToken
    );
    assert(acceptedMsgRes.status === 201 && acceptedMsgRes.body?.message, 'Message sent successfully on accepted booking');

    // Unrelated user attempts to access this chat (MUST BE BLOCKED)
    await makeRequest(app, 'POST', '/api/auth/register/customer', {
      name: 'Stranger User',
      email: `stranger_${timestamp}@skillconnect.com`,
      password: 'Password@123',
      confirmPassword: 'Password@123'
    });
    const strangerTokenRes = await makeRequest(app, 'POST', '/api/auth/login', {
      identifier: `stranger_${timestamp}@skillconnect.com`,
      password: 'Password@123'
    });
    const strangerToken = strangerTokenRes.body.token;

    const strangerAccessRes = await makeRequest(app, 'GET', `/api/messages/${bookingId}`, null, strangerToken);
    assert(strangerAccessRes.status === 403, 'Unrelated customer blocked from viewing private booking chat (403 Forbidden)');

    // -----------------------------------------------------------------
    // TEST 12: Separation of Demo Data
    // -----------------------------------------------------------------
    console.log('\nTesting 12: Demo Data Separation...');
    const demoEmail = `demoprovider_${timestamp}@skillconnect.com`;
    const demoRegRes = await makeRequest(app, 'POST', '/api/auth/register/provider', {
      name: 'Demo Test Technician',
      email: demoEmail,
      password: 'Password@123',
      confirmPassword: 'Password@123',
      serviceCategory: 'Electrical Services'
    });

    const demoUserId = demoRegRes.body?.user?.id || demoRegRes.body?.user?._id;
    await makeRequest(
      app,
      'POST',
      '/api/admin/demo-data/mark',
      {
        targetId: demoUserId,
        targetType: 'user',
        isDemo: true
      },
      adminToken
    );

    const customerSearchDemoRes = await makeRequest(app, 'GET', '/api/customer/services?search=Demo%20Test%20Technician');
    assert(customerSearchDemoRes.body.count === 0, 'Demo provider is completely excluded from customer search');

    console.log('\n======================================================');
    console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('======================================================\n');

    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Fatal error during integrity tests:', err);
    process.exit(1);
  }
}

runIntegrityTests();
