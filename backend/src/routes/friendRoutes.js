const express = require('express');
const router = express.Router();
const { sendFriendRequest, respondFriendRequest, getPendingRequests, getSentRequests, cancelFriendRequest, checkFriendStatus, getFriendsList } = require('../controllers/friendController');
const { protect } = require('../middlewares/authMiddleware');

router.post('/request', protect, sendFriendRequest);
router.delete('/request/:requestId', protect, cancelFriendRequest);
router.put('/respond/:requestId', protect, respondFriendRequest);
router.get('/requests', protect, getPendingRequests);
router.get('/sent', protect, getSentRequests);
router.get('/status/:userId', protect, checkFriendStatus);
router.get('/', protect, getFriendsList);

module.exports = router;
