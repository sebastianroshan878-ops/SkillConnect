const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const connectDB = require('../config/db');
const Document = require('../models/Document');
const { persistFileToMongo } = require('../utils/fileStorageHelper');

const MIME_MAP = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.webm': 'audio/webm',
  '.wav': 'audio/wav'
};

async function syncFiles() {
  await connectDB();

  const uploadsDir = path.join(__dirname, '..', 'uploads');
  const secureDir = path.join(__dirname, '..', 'secure_storage', 'documents');

  let synced = 0;

  for (const [dir, isPrivate] of [
    [uploadsDir, false],
    [secureDir, true]
  ]) {
    if (!fs.existsSync(dir)) continue;
    const files = fs.readdirSync(dir);
    for (const filename of files) {
      if (filename.startsWith('.')) continue;
      const fullPath = path.join(dir, filename);
      if (!fs.statSync(fullPath).isFile()) continue;
      const buf = fs.readFileSync(fullPath);
      const ext = path.extname(filename).toLowerCase();
      const mimeType = MIME_MAP[ext] || 'application/octet-stream';

      await persistFileToMongo({
        buffer: buf,
        filename,
        originalName: filename,
        mimeType,
        category: filename.startsWith('resume') ? 'resume' : isPrivate ? 'secure_doc' : 'upload',
        isPrivate
      });

      // Also backfill Document.fileData where missing
      await Document.updateMany(
        { storageFilename: filename, fileData: { $exists: false } },
        { $set: { fileData: buf } }
      );
      synced++;
    }
  }

  console.log(`[SyncComplete] Persisted ${synced} existing local files to MongoDB Atlas StoredFile/Document.`);
  process.exit(0);
}

syncFiles().catch((err) => {
  console.error('[SyncError]:', err);
  process.exit(1);
});
