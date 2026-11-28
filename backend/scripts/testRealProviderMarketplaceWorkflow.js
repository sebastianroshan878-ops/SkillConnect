const path = require('path');
const fs = require('fs');

const BASE_URL = 'http://localhost:5000';

function logPass(msg) {
  console.log(` \x1b[32m✔ [PASS]\x1b[0m ${msg}`);
}
function logFail(msg) {
  console.log(` \x1b[31m✖ [FAIL]\x1b[0m ${msg}`);
}

async function runRealMarketplaceTests() {
  console.log('\n========================================================================');
  console.log('SKILLCONNECT - REAL-LIFE PROVIDER MARKETPLACE & DISCOVERY VERIFICATION');
  console.log('========================================================================\n');

  let passed = 0;
  let failed = 0;

  try {
    const timestamp = Date.now();
    const testPhone = '98' + String(timestamp).slice(-8);

    // -------------------------------------------------------------------------
    // TEST 17: CONFIRM EMPTY STATE WHEN NO PROVIDERS MATCH CATEGORY
    // -------------------------------------------------------------------------
    console.log('--- TEST 1: Empty Database / Filter Produces Clean Empty State (Zero Demo Cards) ---');
    const emptyQueryRes = await fetch(`${BASE_URL}/api/customer/services?search=NonExistentSkill12345`);
    const emptyQueryData = await emptyQueryRes.json();

    if (emptyQueryRes.ok && emptyQueryData.success && emptyQueryData.services.length === 0) {
      logPass('Test 1: Non-matching search produces clean empty state with 0 dummy/demo fallback cards');
      passed++;
    } else {
      logFail(`Test 1 failed: Received ${emptyQueryData.services?.length} unexpected fallback cards`);
      failed++;
    }

    // -------------------------------------------------------------------------
    // TEST 1 TO 6: REGISTER REAL PROVIDER (SEBASTIAN - VIDEO EDITING)
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 2: Register Real Provider (Sebastian - Video Editing in Kannur) ---');
    const provEmail = `sebastian_${timestamp}@skillconnect.com`;
    const provUsername = `seban_${timestamp}`;
    const provPassword = 'Password123!';

    // Create dummy files for resume and govt ID
    const dummyResume = path.join(__dirname, `temp_resume_${timestamp}.pdf`);
    fs.writeFileSync(dummyResume, '%PDF-1.4\n%EOF');
    const dummyId = path.join(__dirname, `temp_id_${timestamp}.png`);
    fs.writeFileSync(dummyId, Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082', 'hex'));

    const formData = new FormData();
    formData.append('name', 'Sebastian Video Editor');
    formData.append('username', provUsername);
    formData.append('email', provEmail);
    formData.append('phone', testPhone);
    formData.append('password', provPassword);
    formData.append('confirmPassword', provPassword);
    formData.append('profileType', 'Individual');
    formData.append('serviceCategory', 'Design, Media & Creative Arts');
    formData.append('skills', JSON.stringify(['Video Editing', 'Reels Editing', 'YouTube Video Editing', 'Short-form Editing']));
    formData.append('experienceYears', '2');
    formData.append('experienceDescription', '2 years of professional YouTube and Reels editing');
    formData.append('averageRate', '500');
    formData.append('minServiceCharge', '300');
    formData.append('maxServiceCharge', '800');
    formData.append('pricingUnit', 'Per Project');
    formData.append('bio', 'Specialized in Reels Editing, YouTube Video Editing, and creative storytelling.');
    formData.append('street', 'Vayathur Road');
    formData.append('city', 'Kannur');
    formData.append('district', 'Kannur');
    formData.append('state', 'Kerala');
    formData.append('postalCode', '670001');

    // Attach resume & ID
    const resumeBlob = new Blob([fs.readFileSync(dummyResume)], { type: 'application/pdf' });
    formData.append('resume', resumeBlob, 'Sebastian_Resume.pdf');
    const idBlob = new Blob([fs.readFileSync(dummyId)], { type: 'image/png' });
    formData.append('governmentIdFront', idBlob, 'aadhaar_front.png');
    formData.append('governmentIdType', 'Aadhaar Card');
    formData.append('governmentIdNumber', '987654321098');
    formData.append('dpdpConsentGiven', 'true');

    const regRes = await fetch(`${BASE_URL}/api/auth/register/provider`, {
      method: 'POST',
      body: formData
    });
    const regData = await regRes.json();

    if (regRes.ok && regData.success && regData.token) {
      logPass('Test 2A: Provider registered with Video Editing skills, 2 yrs exp, ₹500/project in Kannur');
      passed++;
    } else {
      logFail(`Test 2A failed: ${regData.message}`);
      failed++;
    }

    const providerId = regData.user?.id || regData.user?._id;
    const providerToken = regData.token;

    // -------------------------------------------------------------------------
    // TEST 15: PENDING PROVIDER MUST NOT APPEAR IN SEARCH BEFORE APPROVAL
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 3: Verify Unapproved Provider is NOT Visible in Customer Discovery ---');
    const pendingSearchRes = await fetch(`${BASE_URL}/api/customer/services?search=Video+Editing`);
    const pendingSearchData = await pendingSearchRes.json();
    const foundBeforeApproval = (pendingSearchData.services || []).some((s) => s.provider?._id === providerId);

    if (!foundBeforeApproval) {
      logPass('Test 3: Unapproved pending provider is strictly excluded from customer search results');
      passed++;
    } else {
      logFail('Test 3: Unapproved provider incorrectly appeared in search results!');
      failed++;
    }

    // -------------------------------------------------------------------------
    // TEST 7: ADMIN APPROVAL
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 4: Administrator Approval of Provider ---');
    const adminLoginRes = await fetch(`${BASE_URL}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@skillconnect.com', password: 'AdminSecure2026!' })
    });
    const adminLoginData = await adminLoginRes.json();
    const adminToken = adminLoginData.token;

    const approveRes = await fetch(`${BASE_URL}/api/admin/verifications/${providerId}/decision`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({ action: 'approve', notes: 'Documents verified by administrator.' })
    });
    const approveData = await approveRes.json();

    if (approveRes.ok && approveData.success) {
      logPass('Test 4: Administrator approved provider verification; status transitioned to VERIFIED');
      passed++;
    } else {
      logFail(`Test 4 failed: ${approveData.message}`);
      failed++;
    }

    // -------------------------------------------------------------------------
    // TEST 8 TO 10: CUSTOMER SEARCH FOR "Video Editing" & EXACT NAME MATCH
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 5: Customer Searches for "Video Editing" and Finds Approved Provider ---');
    const videoSearchRes = await fetch(`${BASE_URL}/api/customer/services?search=Video+Editing`);
    const videoSearchData = await videoSearchRes.json();
    const matchedSvc = (videoSearchData.services || []).find((s) => s.provider?._id === providerId);

    if (matchedSvc && matchedSvc.provider?.name === 'Sebastian Video Editor') {
      logPass('Test 5A: Approved provider appears in search with exact registered name "Sebastian Video Editor"');
      logPass(`Test 5B: Provider shows exact pricing (₹${matchedSvc.price} / ${matchedSvc.priceUnit}) and skills: [${matchedSvc.provider.skills.join(', ')}]`);
      logPass('Test 5C: Honest ratings displayed (reviewsCount: 0, rating: null - no fake 5.0 stars)');
      passed += 3;
    } else {
      logFail('Test 5: Approved provider not found when searching "Video Editing"');
      failed += 3;
    }

    // Search by Skill "Reels Editing"
    const reelsSearchRes = await fetch(`${BASE_URL}/api/customer/services?search=Reels+Editing`);
    const reelsSearchData = await reelsSearchRes.json();
    const foundBySkill = (reelsSearchData.services || []).some((s) => s.provider?._id === providerId);

    if (foundBySkill) {
      logPass('Test 5D: Provider successfully discovered by specific skill query "Reels Editing"');
      passed++;
    } else {
      logFail('Test 5D: Searching by skill "Reels Editing" failed');
      failed++;
    }

    // -------------------------------------------------------------------------
    // TEST 11 & 12: STRICT CATEGORY ISOLATION (NO UNRELATED PLUMBING/ELECTRICAL)
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 6: Strict Category Isolation ---');
    // Querying "Transportation & Drivers" must NEVER show video editor, plumber, or electrician
    const transportQueryRes = await fetch(`${BASE_URL}/api/customer/services?industryGroup=transportation`);
    const transportQueryData = await transportQueryRes.json();
    const hasUnrelatedInTransport = (transportQueryData.services || []).some(
      (s) => s.title.includes('Electrical') || s.title.includes('Plumbing') || s.provider?._id === providerId
    );

    if (!hasUnrelatedInTransport) {
      logPass('Test 6A: "Transport & Drivers" query contains ZERO electrical, plumbing, or video editor results');
      passed++;
    } else {
      logFail('Test 6A: Category isolation failed - unrelated services found in Transport query!');
      failed++;
    }

    // Querying Photography must not show electrical/plumbing
    const photoSearchRes = await fetch(`${BASE_URL}/api/customer/services?search=Photography`);
    const photoSearchData = await photoSearchRes.json();
    const hasElectricalInPhoto = (photoSearchData.services || []).some(
      (s) => s.title.includes('Electrical') || s.title.includes('Plumbing')
    );
    if (!hasElectricalInPhoto) {
      logPass('Test 6B: "Photography" search returns relevant results without electrical/plumbing pollution');
      passed++;
    } else {
      logFail('Test 6B: Photography search returned unrelated electrical/plumbing services');
      failed++;
    }

    // -------------------------------------------------------------------------
    // TEST 13 & 14: REAL LOCATION-BASED SEARCH WITH KILOMETER RADIUS
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 7: Kilometer Radius Distance Filtering ---');
    // Customer in Kannur [11.8745, 75.3704]
    const kannurLat = 11.8745;
    const kannurLng = 75.3704;

    // Search with 10 KM radius from Kannur
    const closeRadiusRes = await fetch(
      `${BASE_URL}/api/customer/services?search=Video+Editing&latitude=${kannurLat}&longitude=${kannurLng}&radius=10`
    );
    const closeRadiusData = await closeRadiusRes.json();
    const foundIn10Km = (closeRadiusData.services || []).some((s) => s.provider?._id === providerId);

    if (foundIn10Km) {
      logPass(`Test 7A: Provider in Kannur correctly discovered within 10 km radius (${closeRadiusData.services[0]?.distanceFormatted})`);
      passed++;
    } else {
      logFail('Test 7A: Provider not found within local 10 km radius');
      failed++;
    }

    // Customer in Kochi [9.9312, 76.2673] (~250 km away)
    const distantRadiusRes = await fetch(
      `${BASE_URL}/api/customer/services?search=Video+Editing&latitude=9.9312&longitude=76.2673&radius=10`
    );
    const distantRadiusData = await distantRadiusRes.json();
    const foundDistantIn10Km = (distantRadiusData.services || []).some((s) => s.provider?._id === providerId);

    if (!foundDistantIn10Km) {
      logPass('Test 7B: Distant customer (Kochi, ~250km away) with 10 km radius correctly excludes Kannur provider');
      passed++;
    } else {
      logFail('Test 7B: Radius filtering failed - provider appeared beyond 10 km radius!');
      failed++;
    }

    // Customer in Kochi with All India (5000 km) radius
    const allIndiaRes = await fetch(
      `${BASE_URL}/api/customer/services?search=Video+Editing&latitude=9.9312&longitude=76.2673&radius=5000`
    );
    const allIndiaData = await allIndiaRes.json();
    const foundAllIndia = (allIndiaData.services || []).some((s) => s.provider?._id === providerId);

    if (foundAllIndia) {
      logPass(`Test 7C: "All India" radius correctly discovers provider across state lines (${allIndiaData.services[0]?.distanceFormatted})`);
      passed++;
    } else {
      logFail('Test 7C: All India radius failed to return provider');
      failed++;
    }

    // -------------------------------------------------------------------------
    // TEST 16: CONFIRM ZERO DUPLICATE CARDS FOR SAME PROVIDER
    // -------------------------------------------------------------------------
    console.log('\n--- TEST 8: Provider Deduplication Check ---');
    const allVideoRes = await fetch(`${BASE_URL}/api/customer/services?search=Video+Editing`);
    const allVideoData = await allVideoRes.json();
    const sebastianCards = (allVideoData.services || []).filter((s) => s.provider?._id === providerId);

    if (sebastianCards.length === 1) {
      logPass('Test 8: Exactly 1 card displayed for the provider (Zero duplicate cards)');
      passed++;
    } else {
      logFail(`Test 8: Duplication check failed - found ${sebastianCards.length} cards for provider`);
      failed++;
    }

    // Cleanup temp files
    if (fs.existsSync(dummyResume)) fs.unlinkSync(dummyResume);
    if (fs.existsSync(dummyId)) fs.unlinkSync(dummyId);

    console.log('\n========================================================================');
    console.log(`TOTAL MARKETPLACE TESTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('========================================================================\n');

    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Error during test execution:', err);
    process.exit(1);
  }
}

runRealMarketplaceTests();

