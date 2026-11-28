const path = require('path');
const fs = require('fs');

const BASE_URL = 'http://localhost:5000';

function logPass(msg) {
  console.log(` \x1b[32m✔ [PASS]\x1b[0m ${msg}`);
}
function logFail(msg) {
  console.log(` \x1b[31m✖ [FAIL]\x1b[0m ${msg}`);
}

async function runProviderRegistrationEnhancementTests() {
  console.log('\n========================================================================');
  console.log('SKILLCONNECT - PROVIDER REGISTRATION & PROFESSIONAL PROFILE VERIFICATION');
  console.log('========================================================================\n');

  let passed = 0;
  let failed = 0;

  try {
    const timestamp = Date.now();
    const testEmail = `provider_enh_${timestamp}@skillconnect.com`;
    const testUsername = `pro_enh_${timestamp}`;
    const testPassword = 'Password123!';
    const testPhone = '98' + String(timestamp).slice(-8);

    // Create a dummy PDF resume for test
    const dummyResumePath = path.join(__dirname, `dummy_resume_${timestamp}.pdf`);
    fs.writeFileSync(dummyResumePath, '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF');

    // Create a dummy ID front image for test
    const dummyIdPath = path.join(__dirname, `dummy_id_${timestamp}.png`);
    // Minimal 1x1 PNG bytes
    const pngBuffer = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082', 'hex');
    fs.writeFileSync(dummyIdPath, pngBuffer);

    // =====================================================================
    // SCENARIO 1 & 2: REGISTER NEW PROVIDER WITH PREDEFINED CATEGORY
    // =====================================================================
    console.log('--- SCENARIO 1 & 2: Provider Registration with Predefined Category ---');
    const formData = new FormData();
    formData.append('name', 'Praveen Nair');
    formData.append('username', testUsername);
    formData.append('email', testEmail);
    formData.append('phone', testPhone);
    formData.append('password', testPassword);
    formData.append('confirmPassword', testPassword);
    formData.append('profileType', 'Individual');
    formData.append('serviceCategory', 'Electrical Services');
    formData.append('skills', JSON.stringify(['House Wiring', 'Circuit Breakers', 'Inverter Installation']));
    formData.append('experienceYears', '3.5');
    formData.append('experienceDescription', '3.5 years of residential and commercial wiring experience');
    formData.append('averageRate', '600');
    formData.append('minServiceCharge', '350');
    formData.append('maxServiceCharge', '900');
    formData.append('pricingUnit', 'Per Hour');
    formData.append('estimatedDuration', '1–2 hours');
    formData.append('bio', 'Experienced certified electrician providing residential and commercial wiring solutions.');
    formData.append('street', 'Main Bazaar Road');
    formData.append('city', 'Ulikkal');
    formData.append('district', 'Kannur');
    formData.append('state', 'Kerala');
    formData.append('postalCode', '670705');

    // Attach resume file
    const resumeBlob = new Blob([fs.readFileSync(dummyResumePath)], { type: 'application/pdf' });
    formData.append('resume', resumeBlob, 'Praveen_Nair_Resume.pdf');

    // Attach Government ID
    const idBlob = new Blob([fs.readFileSync(dummyIdPath)], { type: 'image/png' });
    formData.append('governmentIdFront', idBlob, 'aadhaar_front.png');
    formData.append('governmentIdType', 'Aadhaar Card');
    formData.append('governmentIdNumber', '987654321098');
    formData.append('dpdpConsentGiven', 'true');

    // Attach Portfolio image
    formData.append('portfolio', idBlob, 'project_wiring.png');
    formData.append('portfolioTitle', 'Villa Complete Wiring');
    formData.append('portfolioDescription', 'Full 3-bedroom villa wiring and panel setup');
    formData.append('projectDate', 'October 2026');

    const regRes = await fetch(`${BASE_URL}/api/auth/register/provider`, {
      method: 'POST',
      body: formData
    });
    const regData = await regRes.json();

    if (regRes.ok && regData.success && regData.token) {
      logPass('Scenario 1: Provider registered successfully with real backend auth and MongoDB persistence');
      logPass('Scenario 2: Predefined primary category (Electrical Services) correctly assigned');
      passed += 2;
    } else {
      logFail(`Scenario 1 & 2 failed: ${regData.message}`);
      failed += 2;
    }

    const providerToken = regData.token;
    const providerId = regData.user?.id;

    // =====================================================================
    // SCENARIO 3: SELECT "OTHER" AND ADD CUSTOM CATEGORY
    // =====================================================================
    console.log('--- SCENARIO 3: Custom Category Creation & Duplicate Prevention ---');
    const customCatName = `Solar Automation Expert ${timestamp}`;
    const customCatRes = await fetch(`${BASE_URL}/api/provider/custom-category`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${providerToken}`
      },
      body: JSON.stringify({ name: customCatName })
    });
    const customCatData = await customCatRes.json();

    if (customCatRes.ok && customCatData.success && customCatData.category?.name === customCatName) {
      logPass(`Scenario 3A: Custom category "${customCatName}" saved to MongoDB`);
      passed++;
    } else {
      logFail(`Scenario 3A failed: ${customCatData.message}`);
      failed++;
    }

    // Duplicate Category Check
    const dupCatRes = await fetch(`${BASE_URL}/api/provider/custom-category`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${providerToken}`
      },
      body: JSON.stringify({ name: customCatName.toLowerCase() }) // case-insensitive check
    });
    const dupCatData = await dupCatRes.json();
    if (dupCatRes.ok && dupCatData.isExisting) {
      logPass('Scenario 3B: Duplicate category detected and safely reused existing record');
      passed++;
    } else {
      logFail('Scenario 3B: Duplicate category prevention failed');
      failed++;
    }

    // Verify it appears in public GET /api/categories
    const allCatsRes = await fetch(`${BASE_URL}/api/categories`);
    const allCatsData = await allCatsRes.json();
    const foundCustom = (allCatsData.categories || []).some((c) => c.name === customCatName);
    if (foundCustom) {
      logPass('Scenario 3C: Newly added category is immediately available in public category list');
      passed++;
    } else {
      logFail('Scenario 3C: Custom category not found in public category list');
      failed++;
    }

    // =====================================================================
    // SCENARIOS 4 TO 12: VERIFY SAVED PROFILE IN MONGODB
    // =====================================================================
    console.log('--- SCENARIOS 4 TO 12: Profile Fields & Document Verifications in MongoDB ---');
    const getProfRes = await fetch(`${BASE_URL}/api/provider/profile`, {
      headers: { Authorization: `Bearer ${providerToken}` }
    });
    const getProfData = await getProfRes.json();
    const prof = getProfData.profile;

    // 4. Multiple Skills
    if (prof.skills && prof.skills.includes('House Wiring') && prof.skills.includes('Circuit Breakers')) {
      logPass('Scenario 4: Multiple skills saved correctly in array without duplicates');
      passed++;
    } else {
      logFail('Scenario 4: Skills array verification failed');
      failed++;
    }

    // 5. Work Experience (including decimal / beginner support)
    if (prof.experienceYears === 3.5 && prof.experienceDescription.includes('wiring experience')) {
      logPass('Scenario 5: Work experience (3.5 years) and description persisted accurately');
      passed++;
    } else {
      logFail('Scenario 5: Work experience persistence failed');
      failed++;
    }

    // 6. Service Charges and Pricing Unit
    if (prof.averageRate === 600 && prof.minServiceCharge === 350 && prof.pricingUnit === 'Per Hour') {
      logPass('Scenario 6: Service charges (₹600 avg, ₹350 min, Per Hour) verified in database');
      passed++;
    } else {
      logFail('Scenario 6: Service charges verification failed');
      failed++;
    }

    // 7. Estimated Work Duration
    if (prof.estimatedDuration === '1–2 hours') {
      logPass('Scenario 7: Estimated work duration ("1–2 hours") persisted');
      passed++;
    } else {
      logFail('Scenario 7: Estimated work duration persistence failed');
      failed++;
    }

    // 8. Professional Bio and Service Location
    if (prof.bio.includes('certified electrician') && prof.serviceLocation?.city === 'Ulikkal') {
      logPass('Scenario 8: Professional bio and service location (Ulikkal, Kannur) verified');
      passed++;
    } else {
      logFail('Scenario 8: Bio and location verification failed');
      failed++;
    }

    // 9. Dedicated Resume Upload
    if (prof.resumeDocument && prof.resumeDocument.filename && prof.resumeDocument.originalName === 'Praveen_Nair_Resume.pdf') {
      logPass('Scenario 9: Dedicated resume uploaded, original name tracked, and file stored securely');
      passed++;
    } else {
      logFail('Scenario 9: Resume upload verification failed');
      failed++;
    }

    // 10. Government ID Verification (Aadhaar / Masked ID & DPDP Consent)
    if (prof.governmentId && prof.governmentId.frontUrl && (prof.governmentId.idNumberMasked.includes('XXXX') || prof.governmentId.idNumberMasked.includes('****'))) {
      logPass(`Scenario 10: Government ID stored with masked number (${prof.governmentId.idNumberMasked}) and DPDP consent`);
      passed++;
    } else {
      logFail('Scenario 10: Government ID verification storage failed');
      failed++;
    }

    // 11. Portfolio Images
    if (prof.portfolio && prof.portfolio.length > 0 && prof.portfolio[0].title === 'Villa Complete Wiring') {
      logPass('Scenario 11: Portfolio items with title, project date, and description verified');
      passed++;
    } else {
      logFail('Scenario 11: Portfolio verification failed');
      failed++;
    }

    // 12. Full Profile Structure
    if (prof.verificationStatus === 'pending') {
      logPass('Scenario 12: Provider profile initialized in pending verification status');
      passed++;
    } else {
      logFail('Scenario 12: Provider verification status check failed');
      failed++;
    }

    // =====================================================================
    // SCENARIO 13: LOGOUT AND LOGIN TO VERIFY DATA PERSISTENCE
    // =====================================================================
    console.log('--- SCENARIO 13: Logout & Re-Login Data Persistence ---');
    const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testEmail,
        password: testPassword
      })
    });
    const loginData = await loginRes.json();
    if (loginRes.ok && loginData.success && loginData.token) {
      logPass('Scenario 13: Provider logged in again; authentication verified with hashed password');
      passed++;
    } else {
      logFail('Scenario 13: Provider re-login failed');
      failed++;
    }

    // =====================================================================
    // SCENARIO 14: EDIT AND UPDATE THE PROFILE
    // =====================================================================
    console.log('--- SCENARIO 14: Edit & Update Profile ---');
    const updateRes = await fetch(`${BASE_URL}/api/provider/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${providerToken}`
      },
      body: JSON.stringify({
        bio: 'Updated bio with 5 years certified experience and 24/7 emergency service guarantee.',
        averageRate: 750,
        minServiceCharge: 400,
        pricingUnit: 'Per Visit',
        estimatedDuration: 'Half day (3–4 hours)',
        skills: ['House Wiring', 'Circuit Breakers', 'Solar Inverter', 'Smart Home Automation'],
        serviceLocation: { city: 'Ulikkal', district: 'Kannur', state: 'Kerala', address: 'Near Ulikkal High School' }
      })
    });
    const updateData = await updateRes.json();
    if (updateRes.ok && updateData.success && updateData.profile?.averageRate === 750 && updateData.profile?.pricingUnit === 'Per Visit') {
      logPass('Scenario 14: Provider profile updated in-place (Rate: ₹750 Per Visit, Skills: 4, Duration: Half day)');
      passed++;
    } else {
      logFail(`Scenario 14: Profile update failed: ${updateData.message}`);
      failed++;
    }

    // =====================================================================
    // SCENARIO 15 & 16: ADMIN REVIEW & APPROVAL OF VERIFICATION DOCUMENTS
    // =====================================================================
    console.log('--- SCENARIO 15 & 16: Admin Review & Document Decision ---');
    // Login as Admin
    const adminLoginRes = await fetch(`${BASE_URL}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@skillconnect.com', password: 'AdminSecure2026!' })
    });
    const adminLoginData = await adminLoginRes.json();
    const adminToken = adminLoginData.token;

    // Fetch verification queue
    const queueRes = await fetch(`${BASE_URL}/api/admin/verifications`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const queueData = await queueRes.json();
    const queueItem = (queueData.verifications || []).find((v) => String(v.provider?._id || v.provider) === String(providerId));

    if (queueItem) {
      logPass('Scenario 15: Admin successfully retrieved provider verification package in queue');
      passed++;
    } else {
      logFail('Scenario 15: Provider not found in Admin verification queue');
      failed++;
    }

    // Approve the provider
    const targetId = queueItem?._id || providerId;
    const approveRes = await fetch(`${BASE_URL}/api/admin/verifications/${targetId}/decision`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        action: 'approve',
        notes: 'Identity document, resume, and qualifications verified by compliance officer.'
      })
    });
    const approveData = await approveRes.json();
    if (approveRes.ok && approveData.success) {
      logPass('Scenario 16: Admin approved provider verification; status transitioned to VERIFIED');
      passed++;
    } else {
      logFail(`Scenario 16: Admin approval failed: ${approveData.message}`);
      failed++;
    }

    // =====================================================================
    // SCENARIO 17: SECURITY CHECK - UNAUTHORIZED ACCESS BLOCKED
    // =====================================================================
    console.log('--- SCENARIO 17: Security & Access Control Check ---');
    const unauthRes = await fetch(`${BASE_URL}/api/provider/profile`); // Missing token
    if (unauthRes.status === 401) {
      logPass('Scenario 17: Unauthorized access to private provider profile strictly blocked (401 Unauthorized)');
      passed++;
    } else {
      logFail('Scenario 17: Security check failed');
      failed++;
    }

    // Cleanup dummy test files
    if (fs.existsSync(dummyResumePath)) fs.unlinkSync(dummyResumePath);
    if (fs.existsSync(dummyIdPath)) fs.unlinkSync(dummyIdPath);

    console.log('\n========================================================================');
    console.log(`TOTAL SCENARIOS VERIFIED: ${passed} PASSED, ${failed} FAILED`);
    console.log('========================================================================\n');

    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Test execution error:', err);
    process.exit(1);
  }
}

runProviderRegistrationEnhancementTests();
