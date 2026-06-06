const express = require('express');
const router = express.Router();
const { sendMessage, getMessages, markAsRead, revokeMessage } = require('../controllers/messageController');
const { protect } = require('../middlewares/authMiddleware');

router.post('/', protect, sendMessage);
router.get('/:conversationId', protect, getMessages);
router.put('/read/:conversationId', protect, markAsRead);
router.put('/revoke/:messageId', protect, revokeMessage);

module.exports = router;
