const express = require('express');
const router = express.Router();
const { getUserProfile, updateProfile, searchUsers, searchByPhone } = require('../controllers/userController');
const { protect } = require('../middlewares/authMiddleware');
const upload = require('../config/upload');

router.get('/profile', protect, getUserProfile);
router.put('/profile', protect, upload.single('avatar'), updateProfile);
router.get('/search', protect, searchUsers);
router.get('/search-phone', protect, searchByPhone);

module.exports = router;
