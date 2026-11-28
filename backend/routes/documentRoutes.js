const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  upload,
  uploadDocument,
  viewDocument,
  getSignedUrl,
  getMyDocuments,
  deleteDocument,
  getMyResume
} = require('../controllers/documentController');

// Optional protect middleware for viewing: checks Bearer if present, otherwise continues to controller
const optionalProtect = async (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      const token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || 'skillconnect_super_secure_jwt_secret_key_2026_x89q2'
      );
      const user = await User.findById(decoded.id);
      if (user && !user.isBanned) {
        req.user = user;
      }
    } catch (e) {
      // Ignore token decode failure here if signed url token query param is used
    }
  }
  next();
};

// Private document viewing: supports either Bearer auth or HMAC ?token=... query param
router.get('/:id/view', optionalProtect, viewDocument);

// All routes below require standard user authentication
router.use(protect);

router.post('/upload', upload.single('file'), uploadDocument);
router.get('/my', getMyDocuments);
router.get('/resume', getMyResume);
router.get('/:id/signed-url', getSignedUrl);
router.delete('/:id', deleteDocument);

module.exports = router;

