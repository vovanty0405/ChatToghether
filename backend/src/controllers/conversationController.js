const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');

// @desc    Create or get 1-1 conversation
// @route   POST /api/conversations
// @access  Private
const createOrGetConversation = async (req, res) => {
    try {
        const { userId } = req.body;

        if (!userId) {
            return res.status(400).json({ message: 'UserId param not sent with request' });
        }

        let conversation = await Conversation.findOne({
            isGroup: false,
            $and: [
                { participants: { $elemMatch: { $eq: req.user._id } } },
                { participants: { $elemMatch: { $eq: userId } } }
            ]
        })
            .populate('participants', '-password')
            .populate({
                path: 'latestMessage',
                populate: { path: 'senderId', select: 'username avatar' }
            });

        if (conversation) {
            // Nếu user trước đó đã xóa, bỏ ra khỏi deletedBy để hiện lại
            if (conversation.deletedBy.includes(req.user._id)) {
                conversation.deletedBy = conversation.deletedBy.filter(
                    id => id.toString() !== req.user._id.toString()
                );
                await conversation.save();
            }
            return res.json(conversation);
        }

        const newConversation = {
            name: 'sender',
            isGroup: false,
            participants: [req.user._id, userId]
        };

        const createdConversation = await Conversation.create(newConversation);
        const fullConversation = await Conversation.findById(createdConversation._id)
            .populate('participants', '-password');

        res.status(201).json(fullConversation);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Create a group conversation
// @route   POST /api/conversations/group
// @access  Private
const createGroupConversation = async (req, res) => {
    try {
        const { name, users } = req.body;

        if (!name || !users || users.length === 0) {
            return res.status(400).json({ message: 'Please fill all the fields' });
        }

        let participants = JSON.parse(users);
        participants.push(req.user._id);

        if (participants.length < 2) {
            return res.status(400).json({ message: 'More than 2 users are required to form a group chat' });
        }

        const groupConversation = await Conversation.create({
            name,
            isGroup: true,
            participants,
            admin: req.user._id
        });

        const fullGroupConversation = await Conversation.findById(groupConversation._id)
            .populate('participants', '-password')
            .populate('admin', '-password');

        res.status(201).json(fullGroupConversation);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all conversations for user (excluding deleted ones)
// @route   GET /api/conversations
// @access  Private
const getConversations = async (req, res) => {
    try {
        const conversations = await Conversation.find({
            participants: { $elemMatch: { $eq: req.user._id } },
            deletedBy: { $ne: req.user._id } // Lọc bỏ conversation đã xóa
        })
            .populate('participants', '-password')
            .populate('admin', '-password')
            .populate({
                path: 'latestMessage',
                populate: { path: 'senderId', select: 'username avatar' }
            })
            .sort({ updatedAt: -1 });

        res.json(conversations);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete conversation (one-sided)
// @route   DELETE /api/conversations/:id
// @access  Private
const deleteConversation = async (req, res) => {
    try {
        const conversation = await Conversation.findById(req.params.id);

        if (!conversation) {
            return res.status(404).json({ message: 'Conversation not found' });
        }

        // Push userId vào deletedBy (không xóa data)
        await Conversation.findByIdAndUpdate(req.params.id, {
            $addToSet: { deletedBy: req.user._id }
        });

        res.json({ message: 'Conversation deleted' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    createOrGetConversation,
    createGroupConversation,
    getConversations,
    deleteConversation
};
