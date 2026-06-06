const express = require('express');
const router = express.Router();
const { createOrGetConversation, createGroupConversation, getConversations, deleteConversation } = require('../controllers/conversationController');
const { protect } = require('../middlewares/authMiddleware');

router.post('/', protect, createOrGetConversation);
router.post('/group', protect, createGroupConversation);
router.get('/', protect, getConversations);
router.delete('/:id', protect, deleteConversation);

module.exports = router;
