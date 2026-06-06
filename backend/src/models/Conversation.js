const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
    name: { type: String },
    isGroup: { type: Boolean, default: false },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    latestMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
    deletedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
}, {
    timestamps: true
});

module.exports = mongoose.model('Conversation', conversationSchema);


