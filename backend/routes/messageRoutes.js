const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const {
  getMessages,
  getThreadMessages,
  sendMessage,
  getMessageThreads,
  respondQuotation
} = require('../controllers/messageController');

router.use(protect);

router.get('/threads', getMessageThreads);
router.get('/thread/:partnerId', getThreadMessages);
router.get('/:bookingId', getMessages);
router.post('/', upload.any(), sendMessage);
router.patch('/:messageId/quotation', respondQuotation);

module.exports = router;
