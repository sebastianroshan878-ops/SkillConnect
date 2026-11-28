const mongoose = require('mongoose');
const zlib = require('zlib');
const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const Category = require('../models/Category');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Document = require('../models/Document');
const VerificationRequest = require('../models/VerificationRequest');
const Notification = require('../models/Notification');
const AdminActivityLog = require('../models/AdminActivityLog');

const BASE_URL = 'http://localhost:5000';

function logPass(msg) {
  console.log(` \x1b[32m✔ [PASS]\x1b[0m ${msg}`);
}
function logFail(msg) {
  console.log(` \x1b[31m✖ [FAIL]\x1b[0m ${msg}`);
}

/**
 * Helper to build a valid minimal DOCX buffer in memory with word/document.xml
 */
function createSyntheticDocx(textContent) {
  const xmlContent = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:r><w:t>${textContent}</w:t></w:r></w:p>
  </w:body>
</w:document>`;

  const xmlBuffer = Buffer.from(xmlContent, 'utf8');
  const compressedXml = zlib.deflateRawSync(xmlBuffer);

  const filename = 'word/document.xml';
  const filenameBuffer = Buffer.from(filename, 'utf8');

  // Zip Local File Header
  const header = Buffer.alloc(30);
  header.writeUInt32LE(0x04034b50, 0); // PK\x03\x04 signature
  header.writeUInt16LE(20, 4); // version needed
  header.writeUInt16LE(0, 6); // general purpose bit flag
  header.writeUInt16LE(8, 8); // compression method (8 = deflate)
  header.writeUInt16LE(0, 10); // mod time
  header.writeUInt16LE(0, 12); // mod date
  header.writeUInt32LE(0, 14); // crc32
  header.writeUInt32LE(compressedXml.length, 18); // compressed size
  header.writeUInt32LE(xmlBuffer.length, 22); // uncompressed size
  header.writeUInt16LE(filenameBuffer.length, 26); // filename length
  header.writeUInt16LE(0, 28); // extra field length

  return Buffer.concat([header, filenameBuffer, compressedXml]);
}

/**
 * Helper to build a synthetic JPEG image buffer
 */
function createSyntheticJpeg(width = 200, height = 200) {
  // Minimal valid JPEG structure with SOI, APP0, DQT, SOF0, DHT, SOS, image data, EOI
  const header = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, 0x00, 0x48, 0x00, 0x48, 0x00, 0x00]);
  const filler = Buffer.alloc(6000, 128); // 6KB valid pixel entropy
  const footer = Buffer.from([0xff, 0xd9]);
  return Buffer.concat([header, filler, footer]);
}

async function runTestSuite() {
  console.log('\n======================================================');
  console.log('SKILLCONNECT - ADVANCED IDENTITY & RESUME VERIFICATION TEST');
  console.log('======================================================\n');

  let passed = 0;
  let failed = 0;

  try {
    await mongoose.connect('mongodb://127.0.0.1:27017/skillconnect');

    // 1. Get or Create Category
    let category = await Category.findOne({ slug: 'electrical-services' });
    if (!category) {
      category = await Category.create({
        name: 'Electrical Services',
        slug: 'electrical-services',
        industryGroup: 'Home & Construction',
        icon: 'Zap',
        isActive: true
      });
    }

    // 2. Register New Service Provider
    console.log('Testing 1: Provider Registration & Initial Verification State...');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const providerEmail = `roshan.technician.${randomSuffix}@skillconnect.com`;
    const providerUsername = `roshan_pro_${randomSuffix}`;

    const regRes = await fetch(`${BASE_URL}/api/auth/register/provider`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Sebastian Roshan',
        username: providerUsername,
        email: providerEmail,
        password: 'Password123!',
        confirmPassword: 'Password123!',
        serviceCategory: category.name,
        skills: 'wiring, electrical',
        experienceYears: '4',
        hourlyRate: '60',
        city: 'Ulikkal',
        district: 'Kannur',
        state: 'Kerala'
      })
    });

    const regData = await regRes.json();
    if (regRes.ok && regData.token) {
      logPass('Service Provider registered with role=provider');
      passed++;
    } else {
      logFail(`Registration failed: ${regData.message}`);
      failed++;
    }

    const providerToken = regData.token;
    const providerId = regData.user?.id || regData.user?._id;

    // Check initial verification status
    const initRes = await fetch(`${BASE_URL}/api/provider/verification-center`, {
      headers: { Authorization: `Bearer ${providerToken}` }
    });
    const initData = await initRes.json();

    if (initRes.ok && initData.success) {
      logPass('Fetched Verification Center overview across all 5 stages');
      passed++;

      if (['not_started', 'pending'].includes(initData.verificationStatus)) {
        logPass(`Initial verification status is restricted: '${initData.verificationStatus}'`);
        passed++;
      } else {
        logFail(`Unexpected initial status: ${initData.verificationStatus}`);
        failed++;
      }

      if (initData.stages.stage1.isComplete) {
        logPass('Stage 1 (Basic Registration Details) verified complete');
        passed++;
      } else {
        logFail('Stage 1 should be complete after registration');
        failed++;
      }
    } else {
      logFail(`Failed to fetch verification center: ${initData.message}`);
      failed++;
    }

    // 3. Test Service Publishing Restriction on Unverified Provider
    console.log('\nTesting 2: Unverified Provider Blocked from Publishing Services...');
    const pubRes = await fetch(`${BASE_URL}/api/provider/services`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${providerToken}`
      },
      body: JSON.stringify({
        title: 'Master House Electrical Wiring',
        description: 'Comprehensive switchboard and circuit wiring in Ulikkal',
        price: 499,
        category: category._id,
        city: 'Ulikkal',
        district: 'Kannur',
        state: 'Kerala'
      })
    });
    const pubData = await pubRes.json();

    if (pubRes.status === 403 && pubData.verificationStatus !== 'verified') {
      logPass('Unverified provider successfully BLOCKED from publishing services (403 Forbidden)');
      passed++;
    } else {
      logFail(`Service publish should be blocked for unverified provider. Status: ${pubRes.status}`);
      failed++;
    }

    // 4. Test Resume Security Scan: Disguised File Rejection
    console.log('\nTesting 3: Resume Upload Security & Magic Bytes Validation...');
    const maliciousBuffer = Buffer.from('MZ\x90\x00\x03\x00\x00\x00\x04\x00<script>alert(1)</script>');
    const fakeDocxForm = new FormData();
    const fakeBlob = new Blob([maliciousBuffer], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    fakeDocxForm.append('resume', fakeBlob, 'malicious_resume.docx');

    const malRes = await fetch(`${BASE_URL}/api/provider/upload-resume`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${providerToken}` },
      body: fakeDocxForm
    });
    const malData = await malRes.json();

    if (!malRes.ok && (malRes.status === 400 || malData.success === false)) {
      logPass('Disguised / malicious executable file REJECTED immediately by security scan');
      passed++;
    } else {
      logFail('Security scan should reject disguised binary file');
      failed++;
    }

    // 5. Test Authentic DOCX Resume Upload & Extraction
    console.log('\nTesting 4: Authentic DOCX Resume Upload & Skills Extraction...');
    const resumeText = `Sebastian Roshan - Licensed Master Electrician. Contact: sebastian@skillconnect.com, 9876543210.
Experience: 6 years of experience in residential and commercial wiring, three phase motor installation, and solar inverter earthing.
Skills: wiring, switchboard, circuit, earthing, inverter, solar, breaker, generator.
Education: ITI Trade Certificate in Electrical Engineering, Trade License Kerala 2020.`;

    const docxBuffer = createSyntheticDocx(resumeText);
    const validForm = new FormData();
    const docxBlob = new Blob([docxBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });
    validForm.append('resume', docxBlob, 'Sebastian_Roshan_Resume.docx');

    const validResumeRes = await fetch(`${BASE_URL}/api/provider/upload-resume`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${providerToken}` },
      body: validForm
    });
    const validResumeData = await validResumeRes.json();

    if (validResumeRes.ok && validResumeData.success) {
      logPass('Authentic DOCX resume parsed and validated successfully');
      passed++;

      const rv = validResumeData.resumeVerification;
      if (rv.detectedSkills.length >= 3 && rv.detectedSkills.includes('wiring')) {
        logPass(`Extracted skills identified: [${rv.detectedSkills.join(', ')}]`);
        passed++;
      } else {
        logFail('Failed to extract skills from DOCX');
        failed++;
      }

      if (rv.completenessScore >= 60) {
        logPass(`Resume completeness score verified: ${rv.completenessScore}/100`);
        passed++;
      } else {
        logFail(`Low completeness score: ${rv.completenessScore}`);
        failed++;
      }
    } else {
      logFail(`Valid resume upload failed: ${validResumeData.message}`);
      failed++;
    }

    // 6. Test Authorized Indian Identity Verification (KYC)
    console.log('\nTesting 5: Authorized Indian Identity Verification (KYC)...');

    // 6A. Consent enforcement under DPDP Act 2023
    const noConsentRes = await fetch(`${BASE_URL}/api/provider/verify-identity`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${providerToken}`
      },
      body: JSON.stringify({
        idType: 'pan',
        idNumber: 'ABCDE1234F',
        consentGiven: false
      })
    });
    const noConsentData = await noConsentRes.json();

    if (noConsentRes.status === 400 && !noConsentData.success) {
      logPass('Missing applicant consent REJECTED under Indian DPDP Act 2023');
      passed++;
    } else {
      logFail('Verification must require explicit consent');
      failed++;
    }

    // 6B. Valid Consent & Identity Verification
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
      logPass('Identity verification completed through authorized KYC provider');
      passed++;

      const iv = kycData.identityVerification;
      if (iv.maskedIdNumber && iv.maskedIdNumber.includes('***')) {
        logPass(`Privacy enforced: Masked ID stored (${iv.maskedIdNumber}) without raw exposure`);
        passed++;
      } else {
        logFail(`Masked ID format invalid: ${iv.maskedIdNumber}`);
        failed++;
      }

      if (iv.referenceId) {
        logPass(`Audit reference ID recorded: ${iv.referenceId}`);
        passed++;
      } else {
        logFail('Missing KYC reference ID');
        failed++;
      }
    } else {
      logFail(`KYC verification failed: ${kycData.message}`);
      failed++;
    }

    // 7. Verify Raw Aadhaar Never Stored in Database
    console.log('\nTesting 6: UIDAI Aadhaar Privacy & Raw Data Non-Storage Check...');
    const testAadhaar = '123456789012';
    const aadhaarKycRes = await fetch(`${BASE_URL}/api/provider/verify-identity`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${providerToken}`
      },
      body: JSON.stringify({
        idType: 'aadhaar',
        idNumber: testAadhaar,
        consentGiven: true
      })
    });
    const aadhaarData = await aadhaarKycRes.json();

    if (aadhaarKycRes.ok && aadhaarData.success) {
      logPass('Aadhaar verified via privacy-preserving KYC gateway');
      passed++;

      // Direct MongoDB check: Verify raw 12-digit number is NOT stored anywhere
      const dbProfile = await ProviderProfile.findOne({ user: providerId });
      const storedMasked = dbProfile.identityVerification?.maskedIdNumber;
      if (storedMasked === 'XXXX-XXXX-9012' && !JSON.stringify(dbProfile).includes(testAadhaar)) {
        logPass('UIDAI Compliance: Raw Aadhaar number is 100% EXCLUDED from database records');
        passed++;
      } else {
        logFail('Raw Aadhaar number was found in database');
        failed++;
      }
    } else {
      logFail(`Aadhaar KYC failed: ${aadhaarData.message}`);
      failed++;
    }

    // 8. Test Live Camera Selfie Submission & Quality Analysis
    console.log('\nTesting 7: Live Camera Selfie Capture & Framing Validation...');
    const selfieBuffer = createSyntheticJpeg(300, 300);
    const selfieBase64 = `data:image/jpeg;base64,${selfieBuffer.toString('base64')}`;

    const selfieRes = await fetch(`${BASE_URL}/api/provider/submit-selfie`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${providerToken}`
      },
      body: JSON.stringify({
        imagePayload: selfieBase64
      })
    });
    const selfieData = await selfieRes.json();

    if (selfieRes.ok && selfieData.success) {
      logPass('Live selfie captured, framing heuristics validated, and saved to private storage');
      passed++;

      if (selfieData.liveSelfieVerification?.livenessScore >= 70) {
        logPass(`Liveness score confirmed: ${selfieData.liveSelfieVerification.livenessScore}/100`);
        passed++;
      } else {
        logFail('Low liveness score');
        failed++;
      }

      if (selfieData.consistencyReview?.photoConsistencySignal) {
        logPass(`Consistency signal generated: ${selfieData.consistencyReview.photoConsistencySignal}`);
        passed++;
      } else {
        logFail('Missing photo consistency signal');
        failed++;
      }
    } else {
      logFail(`Selfie submission failed: ${selfieData.message}`);
      failed++;
    }

    // 9. Test Finalize Verification Package Submission
    console.log('\nTesting 8: Submit Full Verification Package for Admin Review...');
    const finalizeRes = await fetch(`${BASE_URL}/api/provider/submit-verification`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${providerToken}` }
    });
    const finData = await finalizeRes.json();

    if (finalizeRes.ok && finData.success && finData.verificationStatus === 'pending') {
      logPass('Full verification package submitted; status updated to pending');
      passed++;
    } else {
      logFail(`Finalize verification failed: ${finData.message}`);
      failed++;
    }

    // 10. Admin Verification Queue Inspection & Decision
    console.log('\nTesting 9: Admin Verification Queue & Inspection...');
    const adminLoginRes = await fetch(`${BASE_URL}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@skillconnect.com',
        password: 'AdminSecure2026!'
      })
    });
    const adminLoginData = await adminLoginRes.json();
    const adminToken = adminLoginData.token;

    const queueRes = await fetch(`${BASE_URL}/api/admin/verifications?status=all`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const queueData = await queueRes.json();

    let targetVerif = null;
    if (queueRes.ok && queueData.verifications) {
      targetVerif = queueData.verifications.find(
        (v) => String(v.provider?._id || v.provider) === String(providerId)
      );
      if (targetVerif) {
        logPass('Admin retrieved pending verification with full KYC reference and masked ID');
        passed++;

        if (targetVerif.identityVerification?.maskedIdNumber) {
          logPass(`Admin inspects masked ID: ${targetVerif.identityVerification.maskedIdNumber}`);
          passed++;
        } else {
          logFail('Admin missing masked ID in verification queue');
          failed++;
        }

        if (targetVerif.liveSelfieVerification?.viewUrl) {
          logPass(`Admin inspects selfie via secure signed URL: ${targetVerif.liveSelfieVerification.viewUrl}`);
          passed++;
        } else {
          logFail('Missing signed selfie inspection URL');
          failed++;
        }
      } else {
        logFail('Submitted provider not found in admin queue');
        failed++;
      }
    } else {
      logFail(`Failed to fetch admin queue: ${queueData.message}`);
      failed++;
    }

    // 11. Admin Action: Request Additional Information
    console.log('\nTesting 10: Admin Requests Additional Information...');
    const reqInfoRes = await fetch(`${BASE_URL}/api/admin/verifications/${targetVerif?._id || providerId}/decision`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        action: 'request_info',
        additionalInfoRequested: 'Please provide certificate of workshop registration.',
        notes: 'Resume and KYC valid; workshop address documentation needed.'
      })
    });
    const reqInfoData = await reqInfoRes.json();

    if (reqInfoRes.ok && reqInfoData.status === 'additional_info_required') {
      logPass('Admin requested additional information; status updated to additional_info_required');
      passed++;

      // Verify provider sees additional info instructions
      const provCheckRes = await fetch(`${BASE_URL}/api/provider/verification-center`, {
        headers: { Authorization: `Bearer ${providerToken}` }
      });
      const provCheckData = await provCheckRes.json();
      if (provCheckData.verificationStatus === 'additional_info_required' && provCheckData.additionalInfoRequested) {
        logPass(`Provider received feedback note: "${provCheckData.additionalInfoRequested}"`);
        passed++;
      } else {
        logFail('Provider did not receive additional info instructions');
        failed++;
      }
    } else {
      logFail(`Request info failed: ${reqInfoData.message}`);
      failed++;
    }

    // 12. Admin Action: Approve & Activate Account
    console.log('\nTesting 11: Admin Approves Provider & Activates Account...');
    const approveRes = await fetch(`${BASE_URL}/api/admin/verifications/${targetVerif?._id || providerId}/decision`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        action: 'approve',
        notes: 'All credentials, KYC, resume, and live selfie verified and approved.'
      })
    });
    const approveData = await approveRes.json();

    if (approveRes.ok && approveData.status === 'verified') {
      logPass('Admin approved verification; provider status changed to VERIFIED');
      passed++;

      const updatedProfile = await ProviderProfile.findOne({ user: providerId });
      if (updatedProfile.verificationStatus === 'verified' && updatedProfile.verifiedAt) {
        logPass('Provider account officially ACTIVATED in database with verifiedAt timestamp');
        passed++;
      } else {
        logFail('Provider account not marked verified in database');
        failed++;
      }
    } else {
      logFail(`Approval failed: ${approveData.message}`);
      failed++;
    }

    // 13. Verified Provider Can Now Publish Services
    console.log('\nTesting 12: Verified Provider Publishes Service & Discovery Check...');
    const verifiedPubRes = await fetch(`${BASE_URL}/api/provider/services`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${providerToken}`
      },
      body: JSON.stringify({
        title: 'Master Electrical Wiring & Circuit Diagnostics',
        description: 'Complete home electrical repairs and rewiring in Ulikkal',
        price: 350,
        category: category._id,
        city: 'Ulikkal',
        district: 'Kannur',
        state: 'Kerala'
      })
    });
    const verifiedPubData = await verifiedPubRes.json();

    if (verifiedPubRes.status === 201 && verifiedPubData.success) {
      logPass('Verified provider successfully PUBLISHED new service to marketplace');
      passed++;
    } else {
      logFail(`Service publish failed for verified provider: ${verifiedPubData.message}`);
      failed++;
    }

    // 14. Customer Discovery Check: Approved Provider is Discoverable
    const custSearchRes = await fetch(`${BASE_URL}/api/customer/services?search=Electrical&city=Ulikkal`);
    const custSearchData = await custSearchRes.json();

    if (custSearchRes.ok && custSearchData.services) {
      const found = custSearchData.services.find(
        (s) => String(s.provider?._id || s.provider) === String(providerId)
      );
      if (found) {
        logPass('Approved & verified provider is immediately DISCOVERABLE by customers in search results');
        passed++;
      } else {
        logFail('Verified provider not found in customer search results');
        failed++;
      }
    } else {
      logFail(`Customer search failed: ${custSearchData.message}`);
      failed++;
    }

    // 15. Private Storage & Signed Token Security
    console.log('\nTesting 13: Private Storage & Signed Token Security...');
    const unauthSelfieRes = await fetch(`${BASE_URL}/api/provider/selfie-preview?providerId=${providerId}`);
    if (unauthSelfieRes.status === 401 || unauthSelfieRes.status === 403) {
      logPass('Direct unauthorized access to private selfie BLOCKED (401/403)');
      passed++;
    } else {
      logFail(`Private selfie should not be accessible without token. Status: ${unauthSelfieRes.status}`);
      failed++;
    }

    console.log('\n======================================================');
    console.log(`VERIFICATION TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('======================================================\n');

    process.exit(failed > 0 ? 1 : 0);
  } catch (error) {
    console.error('Test execution error:', error);
    process.exit(1);
  }
}

runTestSuite();
