const express = require('express');
const router = express.Router();
const { registerUser, loginUser, refreshToken } = require('../controllers/authController');
const upload = require('../config/upload');

router.post('/register', upload.single('avatar'), registerUser);
router.post('/login', loginUser);
router.post('/refresh', refreshToken);

module.exports = router;
