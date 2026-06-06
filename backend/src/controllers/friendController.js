const FriendRequest = require('../models/FriendRequest');
const User = require('../models/User');
const Conversation = require('../models/Conversation');

// @desc    Send a friend request
// @route   POST /api/friends/request
// @access  Private
const sendFriendRequest = async (req, res) => {
    try {
        const { receiverId } = req.body;

        if (!receiverId) {
            return res.status(400).json({ message: 'receiverId is required' });
        }

        if (receiverId === req.user._id.toString()) {
            return res.status(400).json({ message: 'Cannot send friend request to yourself' });
        }

        const currentUser = await User.findById(req.user._id);
        if (currentUser.friends.includes(receiverId)) {
            return res.status(400).json({ message: 'Already friends' });
        }

        const existingRequest = await FriendRequest.findOne({
            $or: [
                { senderId: req.user._id, receiverId, status: 'pending' },
                { senderId: receiverId, receiverId: req.user._id, status: 'pending' }
            ]
        });

        if (existingRequest) {
            return res.status(400).json({ message: 'Friend request already exists' });
        }

        const friendRequest = await FriendRequest.create({
            senderId: req.user._id,
            receiverId
        });

        const populatedRequest = await FriendRequest.findById(friendRequest._id)
            .populate('senderId', 'username avatar email phoneNumber')
            .populate('receiverId', 'username avatar email phoneNumber');

        res.status(201).json(populatedRequest);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Respond to a friend request (accept/reject)
// @route   PUT /api/friends/respond/:requestId
// @access  Private
const respondFriendRequest = async (req, res) => {
    try {
        const { status } = req.body;
        const { requestId } = req.params;

        if (!['accepted', 'rejected'].includes(status)) {
            return res.status(400).json({ message: 'Status must be accepted or rejected' });
        }

        const friendRequest = await FriendRequest.findById(requestId);

        if (!friendRequest) {
            return res.status(404).json({ message: 'Friend request not found' });
        }

        if (friendRequest.receiverId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized to respond to this request' });
        }

        friendRequest.status = status;
        await friendRequest.save();

        let conversation = null;

        if (status === 'accepted') {
            await User.findByIdAndUpdate(friendRequest.senderId, {
                $addToSet: { friends: friendRequest.receiverId }
            });
            await User.findByIdAndUpdate(friendRequest.receiverId, {
                $addToSet: { friends: friendRequest.senderId }
            });

            const existingConv = await Conversation.findOne({
                isGroup: false,
                $and: [
                    { participants: { $elemMatch: { $eq: friendRequest.senderId } } },
                    { participants: { $elemMatch: { $eq: friendRequest.receiverId } } }
                ]
            });

            if (!existingConv) {
                const newConv = await Conversation.create({
                    name: 'sender',
                    isGroup: false,
                    participants: [friendRequest.senderId, friendRequest.receiverId]
                });
                conversation = await Conversation.findById(newConv._id)
                    .populate('participants', '-password');
            } else {
                conversation = await Conversation.findById(existingConv._id)
                    .populate('participants', '-password');
            }
        }

        const populatedRequest = await FriendRequest.findById(requestId)
            .populate('senderId', 'username avatar email phoneNumber')
            .populate('receiverId', 'username avatar email phoneNumber');

        res.json({ request: populatedRequest, conversation });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get pending friend requests for current user
// @route   GET /api/friends/requests
// @access  Private
const getPendingRequests = async (req, res) => {
    try {
        const requests = await FriendRequest.find({
            receiverId: req.user._id,
            status: 'pending'
        })
            .populate('senderId', 'username avatar email phoneNumber')
            .sort({ createdAt: -1 });

        res.json(requests);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get sent friend requests (lời mời đã gửi)
// @route   GET /api/friends/sent
// @access  Private
const getSentRequests = async (req, res) => {
    try {
        const requests = await FriendRequest.find({
            senderId: req.user._id,
            status: 'pending'
        })
            .populate('receiverId', 'username avatar email phoneNumber')
            .sort({ createdAt: -1 });

        res.json(requests);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Cancel/revoke a sent friend request
// @route   DELETE /api/friends/request/:requestId
// @access  Private
const cancelFriendRequest = async (req, res) => {
    try {
        const { requestId } = req.params;

        const friendRequest = await FriendRequest.findById(requestId);

        if (!friendRequest) {
            return res.status(404).json({ message: 'Friend request not found' });
        }

        // Only the sender can cancel
        if (friendRequest.senderId.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: 'Not authorized to cancel this request' });
        }

        if (friendRequest.status !== 'pending') {
            return res.status(400).json({ message: 'Can only cancel pending requests' });
        }

        await FriendRequest.findByIdAndDelete(requestId);

        res.json({ message: 'Friend request cancelled' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Check relationship status between 2 users
// @route   GET /api/friends/status/:userId
// @access  Private
const checkFriendStatus = async (req, res) => {
    try {
        const { userId } = req.params;
        const currentUserId = req.user._id;

        // Check if friends
        const currentUser = await User.findById(currentUserId);
        if (currentUser.friends.includes(userId)) {
            return res.json({ status: 'friends' });
        }

        // Check if pending request exists
        const sentRequest = await FriendRequest.findOne({
            senderId: currentUserId,
            receiverId: userId,
            status: 'pending'
        });
        if (sentRequest) {
            return res.json({ status: 'pending_sent', requestId: sentRequest._id });
        }

        const receivedRequest = await FriendRequest.findOne({
            senderId: userId,
            receiverId: currentUserId,
            status: 'pending'
        });
        if (receivedRequest) {
            return res.json({ status: 'pending_received', requestId: receivedRequest._id });
        }

        return res.json({ status: 'none' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get friends list
// @route   GET /api/friends
// @access  Private
const getFriendsList = async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .populate('friends', 'username avatar email phoneNumber status');

        res.json(user.friends);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    sendFriendRequest,
    respondFriendRequest,
    getPendingRequests,
    getSentRequests,
    cancelFriendRequest,
    checkFriendStatus,
    getFriendsList
};
