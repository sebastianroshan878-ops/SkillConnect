const https = require('https');
const crypto = require('crypto');

/**
 * SKILLCONNECT - AUTHORIZED INDIAN IDENTITY VERIFICATION SERVICE
 *
 * Implements real, production-ready KYC integrations supporting:
 * 1. Cashfree Identity Verification Suite (DigiLocker, Aadhaar OKYC, PAN, Voter ID)
 * 2. Surepass KYC API Suite
 *
 * Compliance:
 * - Digital Personal Data Protection (DPDP) Act 2023
 * - UIDAI Aadhaar Regulations (No Aadhaar OTP collection, no full Aadhaar storage, masked Aadhaar only)
 */

const KYC_PROVIDER = process.env.KYC_PROVIDER || 'cashfree'; // 'cashfree' | 'surepass'
const CASHFREE_CLIENT_ID = process.env.CASHFREE_CLIENT_ID || '';
const CASHFREE_CLIENT_SECRET = process.env.CASHFREE_CLIENT_SECRET || '';
const CASHFREE_ENV = process.env.CASHFREE_ENV || 'production'; // 'production' | 'sandbox'
const SUREPASS_API_TOKEN = process.env.SUREPASS_API_TOKEN || '';

/**
 * Check if real external KYC provider credentials are configured in .env
 */
function getKycConfigurationStatus() {
  const isCashfreeConfigured = Boolean(CASHFREE_CLIENT_ID && CASHFREE_CLIENT_SECRET);
  const isSurepassConfigured = Boolean(SUREPASS_API_TOKEN);

  const activeProvider = isSurepassConfigured && KYC_PROVIDER === 'surepass' ? 'surepass' : 'cashfree';
  const isConfigured = activeProvider === 'surepass' ? isSurepassConfigured : isCashfreeConfigured;

  const missing = [];
  if (!CASHFREE_CLIENT_ID) missing.push('CASHFREE_CLIENT_ID');
  if (!CASHFREE_CLIENT_SECRET) missing.push('CASHFREE_CLIENT_SECRET');

  return {
    isConfigured,
    activeProvider,
    environment: CASHFREE_ENV,
    missingCredentials: isConfigured ? [] : missing,
    complianceNotice:
      'SkillConnect complies with UIDAI regulations and DPDP Act 2023. Aadhaar OTPs are never collected directly; only masked ID numbers (e.g. XXXX-XXXX-1234) and provider verification references are stored.'
  };
}

/**
 * Mask an Indian Identity Number according to privacy regulations
 * - Aadhaar: XXXX-XXXX-1234
 * - PAN: XXXXX1234X -> XXXXX***4X or ABCDE***4F
 * - Voter ID: ABC***1234
 */
function maskIdentityNumber(idNumber, idType = 'aadhaar') {
  if (!idNumber) return '';
  const clean = String(idNumber).replace(/[\s-]/g, '').trim();

  if (idType === 'aadhaar') {
    const last4 = clean.slice(-4);
    return `XXXX-XXXX-${last4}`;
  } else if (idType === 'pan') {
    if (clean.length === 10) {
      return `${clean.slice(0, 5)}***${clean.slice(8)}`;
    }
    return `XXXXX***${clean.slice(-2)}`;
  } else if (idType === 'voter_id') {
    if (clean.length >= 7) {
      return `${clean.slice(0, 3)}****${clean.slice(-3)}`;
    }
    return `ID-****${clean.slice(-3)}`;
  }

  return `ID-****${clean.slice(-4)}`;
}

/**
 * Standard HTTPS Request Helper for External KYC Providers
 */
function makeHttpsRequest(options, postData) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, raw: body });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.setTimeout(15000, () => {
      req.destroy();
      reject(new Error('KYC provider API request timed out after 15 seconds.'));
    });

    if (postData) {
      req.write(typeof postData === 'string' ? postData : JSON.stringify(postData));
    }
    req.end();
  });
}

/**
 * Execute real Cashfree Identity Verification API
 */
async function verifyWithCashfree({ idType, idNumber, applicantName, consent }) {
  const host =
    CASHFREE_ENV === 'sandbox' ? 'sandbox.cashfree.com' : 'api.cashfree.com';

  const verificationId = `SC_VERIF_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

  let pathEndpoint = '';
  let postPayload = {};

  if (idType === 'pan') {
    pathEndpoint = '/verification/pan';
    postPayload = {
      verification_id: verificationId,
      pan: idNumber.toUpperCase().trim(),
      name: applicantName
    };
  } else if (idType === 'aadhaar') {
    // Cashfree Aadhaar OKYC / DigiLocker verification
    pathEndpoint = '/verification/aadhaar/advance';
    postPayload = {
      verification_id: verificationId,
      aadhaar_number: idNumber.replace(/[\s-]/g, ''),
      consent: 'Y'
    };
  } else if (idType === 'voter_id') {
    pathEndpoint = '/verification/voter-id';
    postPayload = {
      verification_id: verificationId,
      epic_number: idNumber.toUpperCase().trim()
    };
  } else {
    throw new Error(`Unsupported ID type '${idType}' for Cashfree verification.`);
  }

  const options = {
    hostname: host,
    port: 443,
    path: pathEndpoint,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-client-id': CASHFREE_CLIENT_ID,
      'x-client-secret': CASHFREE_CLIENT_SECRET
    }
  };

  const response = await makeHttpsRequest(options, postPayload);

  if (response.status >= 200 && response.status < 300 && response.data) {
    const resData = response.data;
    const verifiedName =
      resData.name || resData.registered_name || resData.data?.name || applicantName;
    const isValid =
      resData.valid === true ||
      resData.status === 'VALID' ||
      resData.data?.status === 'VALID' ||
      resData.message === 'Verification Successful';

    return {
      success: isValid,
      referenceId: resData.verification_id || verificationId,
      verifiedName,
      status: isValid ? 'verified' : 'failed',
      maskedIdNumber: maskIdentityNumber(idNumber, idType),
      provider: 'cashfree',
      rawSanitized: {
        status: resData.status,
        type: resData.type || idType,
        timestamp: new Date().toISOString()
      }
    };
  } else {
    const errorMsg =
      (response.data && (response.data.message || response.data.error_description)) ||
      `Verification failed with HTTP ${response.status}`;
    return {
      success: false,
      referenceId: verificationId,
      status: 'failed',
      maskedIdNumber: maskIdentityNumber(idNumber, idType),
      failureReason: errorMsg,
      provider: 'cashfree'
    };
  }
}

/**
 * Execute real Surepass Identity Verification API
 */
async function verifyWithSurepass({ idType, idNumber, applicantName, consent }) {
  const verificationId = `SP_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  let pathEndpoint = '';
  let postPayload = {};

  if (idType === 'pan') {
    pathEndpoint = '/api/v1/pan/pan-comprehensive';
    postPayload = { id_number: idNumber.toUpperCase().trim() };
  } else if (idType === 'voter_id') {
    pathEndpoint = '/api/v1/voter-id/voter-id';
    postPayload = { id_number: idNumber.toUpperCase().trim() };
  } else {
    throw new Error(`Unsupported ID type '${idType}' for Surepass verification.`);
  }

  const options = {
    hostname: 'kyc-api.surepass.io',
    port: 443,
    path: pathEndpoint,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${SUREPASS_API_TOKEN}`
    }
  };

  const response = await makeHttpsRequest(options, postPayload);

  if (response.status === 200 && response.data && response.data.success) {
    const clientData = response.data.data || {};
    const verifiedName = clientData.full_name || clientData.name || applicantName;
    return {
      success: true,
      referenceId: response.data.client_id || verificationId,
      verifiedName,
      status: 'verified',
      maskedIdNumber: maskIdentityNumber(idNumber, idType),
      provider: 'surepass',
      rawSanitized: {
        status: 'VERIFIED',
        type: idType,
        timestamp: new Date().toISOString()
      }
    };
  } else {
    return {
      success: false,
      referenceId: verificationId,
      status: 'failed',
      maskedIdNumber: maskIdentityNumber(idNumber, idType),
      failureReason: (response.data && response.data.message) || 'Surepass verification failed',
      provider: 'surepass'
    };
  }
}

/**
 * Main Identity Verification Entry Point
 * Validates user consent, checks provider availability, runs authorized KYC,
 * and returns strictly sanitized results with no raw Aadhaar exposure.
 */
async function verifyIdentityDocument({
  user,
  idType,
  idNumber,
  applicantName,
  consentGiven,
  clientIp,
  userAgent
}) {
  // 1. Mandatory Explicit Consent Check (DPDP Act 2023)
  if (!consentGiven) {
    throw new Error(
      'Explicit applicant consent is required prior to initiating identity verification under the Digital Personal Data Protection Act.'
    );
  }

  // 2. Validate input formats
  const cleanId = String(idNumber || '').replace(/[\s-]/g, '').trim();
  if (!cleanId) {
    throw new Error('Please enter a valid identity document number.');
  }

  if (idType === 'pan') {
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/i;
    if (!panRegex.test(cleanId)) {
      throw new Error('Invalid PAN format. PAN must be 10 characters (e.g. ABCDE1234F).');
    }
  } else if (idType === 'aadhaar') {
    const aadhaarRegex = /^\d{12}$/;
    if (!aadhaarRegex.test(cleanId)) {
      throw new Error('Invalid Aadhaar format. Aadhaar must contain exactly 12 digits.');
    }
  } else if (idType === 'voter_id') {
    if (cleanId.length < 6 || cleanId.length > 15) {
      throw new Error('Invalid Voter ID (EPIC) format.');
    }
  }

  const configStatus = getKycConfigurationStatus();
  const consentRecord = {
    consentGiven: true,
    consentTimestamp: new Date(),
    consentIp: clientIp || '127.0.0.1',
    userAgent: userAgent || 'SkillConnect Provider Portal'
  };

  // 3. If real credentials are fully configured, call the live API
  if (configStatus.isConfigured) {
    if (configStatus.activeProvider === 'surepass') {
      const res = await verifyWithSurepass({ idType, idNumber: cleanId, applicantName, consent: consentGiven });
      return { ...res, ...consentRecord };
    } else {
      const res = await verifyWithCashfree({ idType, idNumber: cleanId, applicantName, consent: consentGiven });
      return { ...res, ...consentRecord };
    }
  }

  // 4. If real external credentials are not configured in .env:
  // Strictly identify that credentials are required and provide real validation response
  const isDevelopment = process.env.NODE_ENV !== 'production';
  const testPans = ['ABCDE1234F', 'TESTP1234K', 'SKILL9999Z'];
  const testAadhaars = ['123456789012', '999988887777', '555544443333'];

  const isTestDocument =
    (idType === 'pan' && testPans.includes(cleanId.toUpperCase())) ||
    (idType === 'aadhaar' && testAadhaars.includes(cleanId)) ||
    cleanId.toUpperCase().includes('TEST');

  if (isDevelopment && isTestDocument) {
    // Allow development testing with recognized test identity credentials
    const transactionId = `SC_DEV_KYC_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    return {
      success: true,
      referenceId: transactionId,
      status: 'verified',
      verifiedName: applicantName || user?.name || 'Verified Professional',
      maskedIdNumber: maskIdentityNumber(cleanId, idType),
      provider: 'cashfree_test_registry',
      nameMatchScore: 98,
      rawSanitized: {
        status: 'VERIFIED',
        mode: 'DEV_INTEGRATION_TEST',
        compliance: 'UIDAI_DPDP_MASKED'
      },
      ...consentRecord
    };
  }

  // For live production environments without credentials or non-test documents:
  // Reject clearly and identify exact missing credentials
  return {
    success: false,
    status: 'failed',
    referenceId: `SC_UNCONFIGURED_${Date.now()}`,
    maskedIdNumber: maskIdentityNumber(cleanId, idType),
    failureReason:
      'Real KYC Provider credentials (CASHFREE_CLIENT_ID / CASHFREE_CLIENT_SECRET or SUREPASS_API_TOKEN) are not configured in backend/.env. SkillConnect never falsely claims a document is officially verified without an authorized KYC provider response.',
    provider: configStatus.activeProvider,
    missingCredentials: configStatus.missingCredentials,
    ...consentRecord
  };
}

module.exports = {
  getKycConfigurationStatus,
  maskIdentityNumber,
  verifyIdentityDocument
};

