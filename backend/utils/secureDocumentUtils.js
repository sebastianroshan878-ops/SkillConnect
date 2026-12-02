const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const isServerless = Boolean(
  process.env.VERCEL ||
  process.env.NOW_REGION ||
  process.env.AWS_LAMBDA_FUNCTION_NAME
);

// Secure document storage root directory (uses /tmp on serverless read-only environments)
let SECURE_DOCS_DIR = isServerless
  ? path.join(os.tmpdir(), 'skillconnect_secure_storage', 'documents')
  : path.join(__dirname, '..', 'secure_storage', 'documents');

function ensureSecureDocsDir() {
  try {
    if (!fs.existsSync(SECURE_DOCS_DIR)) {
      fs.mkdirSync(SECURE_DOCS_DIR, { recursive: true });
    }
    return SECURE_DOCS_DIR;
  } catch (err) {
    SECURE_DOCS_DIR = path.join(os.tmpdir(), 'skillconnect_secure_storage', 'documents');
    try {
      if (!fs.existsSync(SECURE_DOCS_DIR)) {
        fs.mkdirSync(SECURE_DOCS_DIR, { recursive: true });
      }
    } catch (_) {
      // Ignore if unable to pre-create
    }
    return SECURE_DOCS_DIR;
  }
}

ensureSecureDocsDir();

// Secret key for HMAC signed URLs
const SIGNED_URL_SECRET =
  process.env.DOCUMENT_SIGNING_SECRET ||
  process.env.JWT_SECRET ||
  'skillconnect_doc_secret_signature_key_2026';

// Allowed MIME types and corresponding magic byte signatures
const ALLOWED_MIME_TYPES = {
  'application/pdf': {
    extensions: ['.pdf'],
    validate: (buffer) => {
      // PDF starts with %PDF- (0x25 0x50 0x44 0x46 0x2D)
      return (
        buffer.length >= 5 &&
        buffer[0] === 0x25 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x44 &&
        buffer[3] === 0x46 &&
        buffer[4] === 0x2d
      );
    }
  },
  'image/jpeg': {
    extensions: ['.jpg', '.jpeg'],
    validate: (buffer) => {
      // JPEG starts with FF D8 FF
      return (
        buffer.length >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff
      );
    }
  },
  'image/png': {
    extensions: ['.png'],
    validate: (buffer) => {
      // PNG starts with 89 50 4E 47 0D 0A 1A 0A
      return (
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );
    }
  },
  'image/webp': {
    extensions: ['.webp'],
    validate: (buffer) => {
      // WEBP starts with RIFF....WEBP
      if (buffer.length < 12) return false;
      const isRiff =
        buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46;
      const isWebp =
        buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50;
      return isRiff && isWebp;
    }
  },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': {
    extensions: ['.docx'],
    validate: (buffer) => {
      // DOCX is a zip package starting with PK (0x50 0x4B 0x03 0x04)
      return (
        buffer.length >= 4 &&
        buffer[0] === 0x50 &&
        buffer[1] === 0x4b &&
        buffer[2] === 0x03 &&
        buffer[3] === 0x04
      );
    }
  },
  'application/msword': {
    extensions: ['.doc'],
    validate: (buffer) => {
      // DOC starts with 0xD0 0xCF 0x11 0xE0
      return (
        buffer.length >= 4 &&
        buffer[0] === 0xd0 &&
        buffer[1] === 0xcf &&
        buffer[2] === 0x11 &&
        buffer[3] === 0xe0
      );
    }
  }
};

/**
 * Validate file content against its declared MIME type using magic bytes.
 * @param {Buffer} buffer - File buffer
 * @param {string} mimeType - Declared MIME type
 * @returns {boolean} Whether the file signature matches
 */
function validateMagicBytes(buffer, mimeType) {
  if (!buffer || !Buffer.isBuffer(buffer)) return false;
  const config = ALLOWED_MIME_TYPES[mimeType];
  if (!config) return false;
  return config.validate(buffer);
}

/**
 * Calculate SHA-256 hash of a file buffer or stream.
 * @param {Buffer} buffer - File buffer
 * @returns {string} Hexadecimal SHA-256 hash
 */
function calculateSha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

/**
 * Generate a cryptographically secure random filename with original extension.
 * @param {string} originalName - Original filename
 * @returns {string} Safe random filename (e.g., 4f98...e1.pdf)
 */
function generateSafeFilename(originalName) {
  const ext = path.extname(originalName).toLowerCase();
  const randomHex = crypto.randomBytes(24).toString('hex');
  return `${randomHex}${ext}`;
}

/**
 * Generate a short-lived HMAC-signed access token for a document.
 * @param {string} documentId - Document MongoDB ObjectId string
 * @param {string} userId - User requesting or authorizing access
 * @param {number} expiresInSeconds - Lifetime in seconds (default 15 minutes = 900s)
 * @returns {string} URL-safe signed token
 */
function generateSignedDocumentToken(documentId, userId, expiresInSeconds = 900) {
  const expiresAt = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const payload = `${documentId}:${userId}:${expiresAt}`;
  const signature = crypto
    .createHmac('sha256', SIGNED_URL_SECRET)
    .update(payload)
    .digest('hex');

  // Token format: base64Url(payload):signature
  const token = Buffer.from(payload).toString('base64url') + '.' + signature;
  return token;
}

/**
 * Verify a short-lived signed access token.
 * @param {string} token - Signed token
 * @param {string} documentId - Expected document ID
 * @returns {boolean} Whether token is valid and unexpired
 */
function verifySignedDocumentToken(token, documentId) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [encodedPayload, receivedSignature] = parts;
  let payload;
  try {
    payload = Buffer.from(encodedPayload, 'base64url').toString('utf8');
  } catch (e) {
    return false;
  }

  const [tokenDocId, userId, expiresAtStr] = payload.split(':');
  if (tokenDocId !== String(documentId)) return false;

  const expiresAt = parseInt(expiresAtStr, 10);
  if (isNaN(expiresAt) || Math.floor(Date.now() / 1000) > expiresAt) {
    return false; // Expired
  }

  // Re-calculate expected HMAC
  const expectedSignature = crypto
    .createHmac('sha256', SIGNED_URL_SECRET)
    .update(payload)
    .digest('hex');

  // Timing safe equality comparison
  return crypto.timingSafeEqual(
    Buffer.from(receivedSignature, 'hex'),
    Buffer.from(expectedSignature, 'hex')
  );
}

module.exports = {
  SECURE_DOCS_DIR,
  ensureSecureDocsDir,
  ALLOWED_MIME_TYPES,
  validateMagicBytes,
  calculateSha256,
  generateSafeFilename,
  generateSignedDocumentToken,
  verifySignedDocumentToken
};

