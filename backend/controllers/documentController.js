const fs = require('fs');
const path = require('path');
const multer = require('multer');
const Document = require('../models/Document');
const ProviderProfile = require('../models/ProviderProfile');
const VerificationRequest = require('../models/VerificationRequest');
const Booking = require('../models/Booking');
const {
  SECURE_DOCS_DIR,
  ensureSecureDocsDir,
  ALLOWED_MIME_TYPES,
  validateMagicBytes,
  calculateSha256,
  generateSafeFilename,
  generateSignedDocumentToken,
  verifySignedDocumentToken
} = require('../utils/secureDocumentUtils');
const { analyzeDocumentAuthenticity } = require('../services/aiVerificationService');

// Multer in-memory storage to validate magic bytes before writing to disk
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES[file.mimetype]) {
      return cb(
        new Error(
          'Unsupported file type. Only PDF, DOCX, DOC, JPEG, PNG, and WebP files are permitted for secure upload.'
        ),
        false
      );
    }
    cb(null, true);
  }
});

/**
 * Upload a private verification document or resume
 * POST /api/documents/upload
 */
const uploadDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please attach a document file.' });
    }

    const { documentType = 'other', title, expiryDate } = req.body;
    const fileBuffer = req.file.buffer;
    const mimeType = req.file.mimetype;
    const originalFilename = req.file.originalname;

    // 1. Magic bytes validation (reject renamed malicious files)
    const isMagicValid = validateMagicBytes(fileBuffer, mimeType);
    if (!isMagicValid) {
      return res.status(400).json({
        success: false,
        message: 'Security validation failed: File binary signature (magic bytes) does not match the declared MIME type. Executable or disguised files are strictly prohibited.'
      });
    }

    // 2. Compute SHA-256 hash
    const fileHash = calculateSha256(fileBuffer);

    // 3. Generate random safe filename and write to secure storage
    const safeFilename = generateSafeFilename(originalFilename);
    const docsDir = ensureSecureDocsDir ? ensureSecureDocsDir() : SECURE_DOCS_DIR;
    const destinationPath = path.join(docsDir, safeFilename);

    fs.writeFileSync(destinationPath, fileBuffer);

    // 4. Run automated AI verification & cross-checks
    const aiReport = await analyzeDocumentAuthenticity({
      fileBuffer,
      mimeType,
      fileHash,
      documentType,
      ownerId: req.user._id,
      ownerName: req.user.name
    });

    // Determine initial document status
    let initialStatus = 'automated_checks_completed';
    if (aiReport.isDuplicate && aiReport.duplicateOwnerId && String(aiReport.duplicateOwnerId) !== String(req.user._id)) {
      initialStatus = 'under_manual_review'; // High alert for admin
    }

    // 5. Create Document record (persisting binary buffer in MongoDB for cloud/serverless durability)
    const document = await Document.create({
      owner: req.user._id,
      documentType,
      title: title || originalFilename.replace(/\.[^/.]+$/, ''),
      originalFilename,
      storageFilename: safeFilename,
      storagePath: destinationPath,
      mimeType,
      fileSize: fileBuffer.length,
      fileHash,
      fileData: fileBuffer,
      magicBytesValidated: true,
      isPrivate: true,
      status: initialStatus,
      expiryDate: expiryDate ? new Date(expiryDate) : undefined,
      aiVerificationReport: aiReport
    });

    // 6. Update ProviderProfile if user is a provider
    const providerProfile = await ProviderProfile.findOne({ user: req.user._id });
    if (providerProfile) {
      if (!providerProfile.documents) {
        providerProfile.documents = [];
      }
      providerProfile.documents.push(document._id);

      if (documentType === 'resume') {
        providerProfile.resume = document._id;
      }
      await providerProfile.save();

      // Upsert VerificationRequest
      let verReq = await VerificationRequest.findOne({ provider: req.user._id });
      if (!verReq) {
        verReq = new VerificationRequest({
          provider: req.user._id,
          status: 'pending_review',
          documents: [document._id],
          hasDuplicateAlert: aiReport.isDuplicate,
          hasInconsistencyAlert: aiReport.inconsistencyWarnings.length > 0,
          overallConfidenceScore: aiReport.confidenceScore
        });
      } else {
        if (!verReq.documents.includes(document._id)) {
          verReq.documents.push(document._id);
        }
        if (aiReport.isDuplicate) verReq.hasDuplicateAlert = true;
        if (aiReport.inconsistencyWarnings.length > 0) verReq.hasInconsistencyAlert = true;
        verReq.overallConfidenceScore = Math.round(
          (verReq.overallConfidenceScore + aiReport.confidenceScore) / 2
        );
        verReq.status = 'pending_review';
      }
      await verReq.save();
    }

    // Generate signed preview token for immediate response
    const previewToken = generateSignedDocumentToken(document._id, req.user._id, 900);

    return res.status(201).json({
      success: true,
      message: 'Document uploaded and analyzed successfully.',
      document: {
        id: document._id,
        title: document.title,
        documentType: document.documentType,
        originalFilename: document.originalFilename,
        fileSize: document.fileSize,
        mimeType: document.mimeType,
        status: document.status,
        fileHash: document.fileHash,
        aiVerificationReport: document.aiVerificationReport,
        viewUrl: `/api/documents/${document._id}/view?token=${previewToken}`,
        createdAt: document.createdAt
      }
    });
  } catch (error) {
    console.error('[Document Upload Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to upload document.' });
  }
};

/**
 * View / Stream private document securely
 * GET /api/documents/:id/view
 * Accessible via:
 * 1. Bearer JWT token in Authorization header
 * 2. Short-lived signed HMAC token in ?token=... query parameter
 */
const viewDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const { token } = req.query;

    const document = await Document.findById(id);
    if (!document) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }

    let isAuthorized = false;

    // Check signed token query parameter
    if (token) {
      const isValidSignedToken = verifySignedDocumentToken(token, id);
      if (isValidSignedToken) {
        isAuthorized = true;
      }
    }

    // If not authorized by signed token, check request user from auth middleware
    if (!isAuthorized && req.user) {
      // 1. Owner has access
      if (String(document.owner) === String(req.user._id)) {
        isAuthorized = true;
      }
      // 2. Admin has access
      if (req.user.role === 'admin') {
        isAuthorized = true;
      }
      // 3. Customer with a booking with this provider has access to portfolio/resume
      if (req.user.role === 'customer' && (document.documentType === 'resume' || document.documentType === 'skill_certificate')) {
        const hasBooking = await Booking.findOne({
          customer: req.user._id,
          provider: document.owner
        });
        if (hasBooking) {
          isAuthorized = true;
        }
      }
    }

    if (!isAuthorized) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not possess valid credentials or a signed URL to view this private document.'
      });
    }

    // Check file on disk first, then fallback to MongoDB StoredFile / Document.fileData
    const filePath = document.storagePath;
    res.setHeader('Content-Type', document.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${path.basename(document.originalFilename || document.storageFilename)}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');

    if (filePath && fs.existsSync(filePath)) {
      const stream = fs.createReadStream(filePath);
      stream.on('error', (err) => {
        console.error('[Document Stream Error]:', err);
        if (!res.headersSent) {
          res.status(500).json({ success: false, message: 'Error streaming document.' });
        }
      });
      return stream.pipe(res);
    }

    // Fallback: load persistent binary stored in MongoDB
    const { getFileBuffer } = require('../utils/fileStorageHelper');
    const docWithData = await Document.findById(document._id).select('+fileData');
    if (docWithData && docWithData.fileData) {
      return res.send(docWithData.fileData);
    }
    const stored = await getFileBuffer(document.storageFilename, []);
    if (stored && stored.buffer) {
      return res.send(stored.buffer);
    }

    return res.status(404).json({ success: false, message: 'Document file not found in storage.' });
  } catch (error) {
    console.error('[View Document Error]:', error);
    return res.status(500).json({ success: false, message: 'Server error viewing document.' });
  }
};

/**
 * Generate a short-lived signed URL for a private document
 * GET /api/documents/:id/signed-url
 */
const getSignedUrl = async (req, res) => {
  try {
    const { id } = req.params;
    const document = await Document.findById(id);

    if (!document) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }

    // Only owner or admin can request signed URL
    if (String(document.owner) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Forbidden: You do not own this document.' });
    }

    const expiresInSeconds = 900; // 15 minutes
    const token = generateSignedDocumentToken(document._id, req.user._id, expiresInSeconds);

    return res.json({
      success: true,
      documentId: document._id,
      signedUrl: `/api/documents/${document._id}/view?token=${token}`,
      expiresIn: expiresInSeconds,
      expiresAt: new Date(Date.now() + expiresInSeconds * 1000).toISOString()
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get all documents for the authenticated provider
 * GET /api/documents/my
 */
const getMyDocuments = async (req, res) => {
  try {
    const documents = await Document.find({ owner: req.user._id }).sort({ createdAt: -1 });

    const formatted = documents.map((doc) => {
      const token = generateSignedDocumentToken(doc._id, req.user._id, 3600);
      return {
        _id: doc._id,
        id: doc._id,
        title: doc.title,
        documentType: doc.documentType,
        originalFilename: doc.originalFilename,
        fileSize: doc.fileSize,
        mimeType: doc.mimeType,
        status: doc.status,
        expiryDate: doc.expiryDate,
        aiVerificationReport: doc.aiVerificationReport,
        manualReview: doc.manualReview,
        viewUrl: `/api/documents/${doc._id}/view?token=${token}`,
        createdAt: doc.createdAt
      };
    });

    return res.json({ success: true, count: formatted.length, documents: formatted });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Delete a document
 * DELETE /api/documents/:id
 */
const deleteDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const document = await Document.findById(id);

    if (!document) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }

    if (String(document.owner) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Unauthorized to delete this document.' });
    }

    // Remove from filesystem
    if (fs.existsSync(document.storagePath)) {
      try {
        fs.unlinkSync(document.storagePath);
      } catch (e) {
        console.warn('[Doc Delete] Unlink warning:', e.message);
      }
    }

    // Clean up references in ProviderProfile
    await ProviderProfile.updateMany(
      { user: document.owner },
      {
        $pull: { documents: document._id },
        $unset: { ...(document.documentType === 'resume' ? { resume: '' } : {}) }
      }
    );

    // Clean up VerificationRequest references
    await VerificationRequest.updateMany(
      { provider: document.owner },
      { $pull: { documents: document._id } }
    );

    await Document.findByIdAndDelete(id);

    return res.json({ success: true, message: 'Document successfully removed.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get provider's active resume
 * GET /api/documents/resume
 */
const getMyResume = async (req, res) => {
  try {
    const resumeDoc = await Document.findOne({
      owner: req.user._id,
      documentType: 'resume'
    }).sort({ createdAt: -1 });

    if (!resumeDoc) {
      return res.json({ success: true, resume: null });
    }

    const token = generateSignedDocumentToken(resumeDoc._id, req.user._id, 3600);
    return res.json({
      success: true,
      resume: {
        _id: resumeDoc._id,
        title: resumeDoc.title,
        originalFilename: resumeDoc.originalFilename,
        fileSize: resumeDoc.fileSize,
        mimeType: resumeDoc.mimeType,
        status: resumeDoc.status,
        aiVerificationReport: resumeDoc.aiVerificationReport,
        viewUrl: `/api/documents/${resumeDoc._id}/view?token=${token}`,
        createdAt: resumeDoc.createdAt
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  upload,
  uploadDocument,
  viewDocument,
  getSignedUrl,
  getMyDocuments,
  deleteDocument,
  getMyResume
};

