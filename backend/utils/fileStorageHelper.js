const fs = require('fs');
const StoredFile = require('../models/StoredFile');

/**
 * Persist an uploaded file (Buffer or multer disk file) into MongoDB StoredFile
 * so files survive Vercel serverless restarts and ephemeral /tmp storage.
 */
async function persistFileToMongo({
  file = null,
  buffer = null,
  filename,
  originalName = '',
  mimeType = 'application/octet-stream',
  owner = null,
  category = 'general',
  isPrivate = false
}) {
  try {
    let fileBuf = buffer;
    let finalFilename = filename || file?.filename;
    let finalOriginal = originalName || file?.originalname || finalFilename;
    let finalMime = mimeType || file?.mimetype || 'application/octet-stream';

    if (!fileBuf && file) {
      if (file.buffer) {
        fileBuf = file.buffer;
      } else if (file.path && fs.existsSync(file.path)) {
        fileBuf = fs.readFileSync(file.path);
      }
    }

    if (!fileBuf || !finalFilename) return null;

    const stored = await StoredFile.findOneAndUpdate(
      { filename: finalFilename },
      {
        filename: finalFilename,
        originalName: finalOriginal,
        mimeType: finalMime,
        size: fileBuf.length,
        data: fileBuf,
        owner: owner || undefined,
        category,
        isPrivate
      },
      { upsert: true, new: true }
    );

    return stored;
  } catch (err) {
    console.warn('[FileStorageHelper] Persist warning:', err.message);
    return null;
  }
}

/**
 * Retrieve file buffer from disk paths first, then MongoDB StoredFile fallback.
 */
async function getFileBuffer(filename, candidatePaths = []) {
  for (const p of candidatePaths) {
    try {
      if (p && fs.existsSync(p)) {
        return { buffer: fs.readFileSync(p), source: 'disk' };
      }
    } catch (_) {}
  }

  if (filename) {
    try {
      const record = await StoredFile.findOne({ filename });
      if (record && record.data) {
        return {
          buffer: record.data,
          mimeType: record.mimeType,
          originalName: record.originalName,
          source: 'mongodb'
        };
      }
    } catch (_) {}
  }

  return null;
}

module.exports = {
  persistFileToMongo,
  getFileBuffer
};
