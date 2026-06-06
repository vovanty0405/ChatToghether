const User = require('../models/User');
const upload = require('../config/upload');

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
const getUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);

        if (user) {
            res.json({
                _id: user._id,
                username: user.username,
                email: user.email,
                avatar: user.avatar,
                phoneNumber: user.phoneNumber,
                dateOfBirth: user.dateOfBirth,
                status: user.status,
                lastActive: user.lastActive
            });
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
const updateProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const { username, phoneNumber, dateOfBirth } = req.body;

        // Update username if provided
        if (username) {
            // Check uniqueness
            const existing = await User.findOne({ username, _id: { $ne: req.user._id } });
            if (existing) {
                return res.status(400).json({ message: 'Username already taken' });
            }
            user.username = username;
        }

        // Update phone number if provided
        if (phoneNumber !== undefined) {
            if (phoneNumber) {
                const phoneExists = await User.findOne({ phoneNumber, _id: { $ne: req.user._id } });
                if (phoneExists) {
                    return res.status(400).json({ message: 'Phone number already in use' });
                }
                user.phoneNumber = phoneNumber;
            } else {
                user.phoneNumber = undefined;
            }
        }

        // Update date of birth if provided
        if (dateOfBirth !== undefined) {
            user.dateOfBirth = dateOfBirth || undefined;
        }

        // Update avatar if file uploaded
        if (req.file) {
            user.avatar = `/uploads/${req.file.filename}`;
        }

        await user.save();

        res.json({
            _id: user._id,
            username: user.username,
            email: user.email,
            avatar: user.avatar,
            phoneNumber: user.phoneNumber,
            dateOfBirth: user.dateOfBirth,
            status: user.status,
            lastActive: user.lastActive
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Search users by username or email
// @route   GET /api/users/search?keyword=abc
// @access  Private
const searchUsers = async (req, res) => {
    try {
        const keyword = req.query.keyword
            ? {
                $or: [
                    { username: { $regex: req.query.keyword, $options: 'i' } },
                    { email: { $regex: req.query.keyword, $options: 'i' } }
                ]
            }
            : {};

        // Exclude current user from search results
        const users = await User.find({ ...keyword, _id: { $ne: req.user._id } }).select('-password -refreshToken');
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Search user by exact phone number
// @route   GET /api/users/search-phone?phone=0123456789
// @access  Private
const searchByPhone = async (req, res) => {
    try {
        const { phone } = req.query;
        if (!phone) {
            return res.status(400).json({ message: 'Phone number is required' });
        }

        const user = await User.findOne({
            phoneNumber: phone,
            _id: { $ne: req.user._id }
        }).select('-password -refreshToken');

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json(user);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    getUserProfile,
    updateProfile,
    searchUsers,
    searchByPhone
};
