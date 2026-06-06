const Message = require('../models/Message');
const Conversation = require('../models/Conversation');

// @desc    Send a message
// @route   POST /api/messages
// @access  Private
const sendMessage = async (req, res) => {
    try {
        const { content, conversationId, type } = req.body;

        if (!content || !conversationId) {
            return res.status(400).json({ message: 'Invalid data passed into request' });
        }

        const newMessage = {
            senderId: req.user._id,
            content: content,
            conversationId: conversationId,
            type: type || 'text',
            readBy: [req.user._id]
        };

        let message = await Message.create(newMessage);

        message = await message.populate([
            { path: 'senderId', select: 'username avatar' },
            { 
                path: 'conversationId', 
                populate: { path: 'participants', select: 'username avatar email' } 
            }
        ]);

        // Update conversation: latestMessage + updatedAt + clear deletedBy (để cả 2 bên thấy lại)
        await Conversation.findByIdAndUpdate(conversationId, { 
            latestMessage: message._id,
            updatedAt: new Date(),
            $set: { deletedBy: [] }
        });
        
        res.json(message);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all messages for a conversation
// @route   GET /api/messages/:conversationId
// @access  Private
const getMessages = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 50;
        const skip = (page - 1) * limit;

        const messages = await Message.find({ conversationId: req.params.conversationId })
            .populate('senderId', 'username avatar email')
            .populate('conversationId')
            .populate('readBy', '_id username avatar')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        res.json(messages.reverse());
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Mark messages as read
// @route   PUT /api/messages/read/:conversationId
// @access  Private
const markAsRead = async (req, res) => {
    try {
        await Message.updateMany(
            { 
                conversationId: req.params.conversationId,
                readBy: { $ne: req.user._id }
            },
            { $addToSet: { readBy: req.user._id } }
        );

        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Revoke a message
// @route   PUT /api/messages/revoke/:messageId
// @access  Private
const revokeMessage = async (req, res) => {
    try {
        const message = await Message.findById(req.params.messageId);

        if (!message) {
            return res.status(404).json({ message: 'Message not found' });
        }

        // Chỉ người gửi mới được thu hồi
        if (message.senderId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'You can only revoke your own messages' });
        }

        message.isRevoked = true;
        await message.save();

        res.json({ messageId: message._id, conversationId: message.conversationId });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    sendMessage,
    getMessages,
    markAsRead,
    revokeMessage
};
