const multer = require('multer');
const path = require('path');
const fs = require('fs');
const os = require('os');

const isServerless = Boolean(
  process.env.VERCEL ||
  process.env.NOW_REGION ||
  process.env.AWS_LAMBDA_FUNCTION_NAME
);

let uploadsDir = isServerless
  ? path.join(os.tmpdir(), 'skillconnect_uploads')
  : path.join(__dirname, '..', 'uploads');

function ensureUploadsDir() {
  try {
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    return uploadsDir;
  } catch (err) {
    // Fallback to OS temp dir if deployment filesystem is read-only (e.g., Vercel)
    uploadsDir = path.join(os.tmpdir(), 'skillconnect_uploads');
    try {
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
    } catch (_) {
      // Ignore if unable to pre-create
    }
    return uploadsDir;
  }
}

ensureUploadsDir();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, ensureUploadsDir());
  },
  filename: (req, file, cb) => {
    let ext = path.extname(file.originalname || '');
    if (!ext && file.mimetype && (file.mimetype.startsWith('audio/') || file.mimetype.includes('webm'))) {
      ext = file.mimetype.includes('wav') ? '.wav' : '.webm';
    }
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext || '.bin'}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|webp|gif|svg|pdf|doc|docx|webm|wav|mp3|ogg|m4a|aac|mp4/;
  const ext = (path.extname(file.originalname || '') || '').toLowerCase().replace('.', '');
  // Also check mimetype for audio recordings where originalname might lack extension
  const isAudioMime = file.mimetype && (file.mimetype.startsWith('audio/') || file.mimetype.includes('webm'));
  if (allowed.test(ext) || isAudioMime) {
    cb(null, true);
  } else {
    cb(new Error('Only images, documents, and voice audio files are allowed'));
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter
});

upload.uploadsDir = uploadsDir;
upload.ensureUploadsDir = ensureUploadsDir;

module.exports = upload;

