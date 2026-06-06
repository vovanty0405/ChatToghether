const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    phoneNumber: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    avatar: { type: String, default: '' },
    dateOfBirth: { type: Date },
    status: { type: String, enum: ['online', 'offline'], default: 'offline' },
    lastActive: { type: Date, default: Date.now },
    friends: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    refreshToken: { type: String }
}, {
    timestamps: true
});

module.exports = mongoose.model('User', userSchema);
