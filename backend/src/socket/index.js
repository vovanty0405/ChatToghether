const User = require('../models/User');
const Message = require('../models/Message');

const initSocket = (io) => {
    const connectedUsers = new Map();

    io.on('connection', (socket) => {
        console.log('Connected to socket.io');

        socket.on('setup', async (userData) => {
            socket.join(userData._id);
            connectedUsers.set(socket.id, userData._id);
            console.log('User joined room: ' + userData._id);
            socket.emit('connected');
            
            if (userData._id) {
                await User.findByIdAndUpdate(userData._id, { 
                    status: 'online', 
                    lastActive: new Date() 
                });
                socket.broadcast.emit('user_status_change', { 
                    userId: userData._id, 
                    status: 'online',
                    lastActive: new Date()
                });
            }
        });

        socket.on('user_activity', async () => {
            const userId = connectedUsers.get(socket.id);
            if (userId) {
                await User.findByIdAndUpdate(userId, { lastActive: new Date() });
            }
        });

        socket.on('join_room', (room) => {
            socket.join(room);
            console.log('User joined Room: ' + room);
        });

        socket.on('send_message', (newMessageRecieved) => {
            var conversation = newMessageRecieved.conversationId;

            if (!conversation.participants) return console.log('conversation.participants not defined');

            conversation.participants.forEach(user => {
                const participantId = user._id ? user._id.toString() : user.toString();
                const senderId = newMessageRecieved.senderId._id ? newMessageRecieved.senderId._id.toString() : newMessageRecieved.senderId.toString();

                if (participantId === senderId) return;

                socket.to(participantId).emit('message_received', newMessageRecieved);
            });
        });

        // Mark messages as read via socket
        socket.on('mark_as_read', async (data) => {
            try {
                await Message.updateMany(
                    { 
                        conversationId: data.conversationId,
                        readBy: { $ne: data.userId }
                    },
                    { $addToSet: { readBy: data.userId } }
                );

                // Notify others in this conversation that user has read
                socket.to(data.conversationId).emit('messages_read', {
                    conversationId: data.conversationId,
                    userId: data.userId
                });
            } catch (error) {
                console.error('Error marking messages as read:', error);
            }
        });

        // Friend request events
        socket.on('send_friend_request', (data) => {
            socket.to(data.receiverId).emit('friend_request_received', data.request);
        });

        // Khi chấp nhận kết bạn - gửi cả conversation cho đối phương
        socket.on('respond_friend_request', (data) => {
            socket.to(data.senderId).emit('friend_request_response', {
                request: data.request,
                conversation: data.conversation
            });
        });

        // Thu hồi tin nhắn real-time
        socket.on('revoke_message', (data) => {
            // data = { messageId, conversationId }
            socket.to(data.conversationId).emit('message_revoked', {
                messageId: data.messageId
            });
        });


        // Typing events - FIX: gửi kèm conversationId để frontend lọc đúng cuộc trò chuyện
        socket.on('typing', (data) => {
            if (typeof data === 'string') {
                socket.to(data).emit('typing', { conversationId: data });
            } else {
                socket.to(data.room).emit('typing', { 
                    username: data.username, 
                    conversationId: data.room 
                });
            }
        });

        socket.on('stop_typing', (data) => {
            if (typeof data === 'string') {
                socket.to(data).emit('stop_typing', { conversationId: data });
            } else {
                socket.to(data.room).emit('stop_typing', { conversationId: data.room });
            }
        });

        socket.on('disconnect', async () => {
            const userId = connectedUsers.get(socket.id);
            if (userId) {
                await User.findByIdAndUpdate(userId, { 
                    status: 'offline', 
                    lastActive: new Date() 
                });
                socket.broadcast.emit('user_status_change', { 
                    userId, 
                    status: 'offline',
                    lastActive: new Date()
                });
                connectedUsers.delete(socket.id);
            }
            console.log('USER DISCONNECTED');
        });
    });
};

module.exports = initSocket;
