import { create } from 'zustand';
import api from '../lib/axios';

const useChatStore = create((set, get) => ({
    conversations: [],
    selectedConversation: null,
    messages: [],
    isConversationsLoading: false,
    isMessagesLoading: false,

    getConversations: async () => {
        set({ isConversationsLoading: true });
        try {
            const res = await api.get('/conversations');
            set({ conversations: res.data });
        } catch (error) {
            console.error('Error fetching conversations:', error);
        } finally {
            set({ isConversationsLoading: false });
        }
    },

    getMessages: async (conversationId) => {
        set({ isMessagesLoading: true });
        try {
            const res = await api.get(`/messages/${conversationId}`);
            set({ messages: res.data });
        } catch (error) {
            console.error('Error fetching messages:', error);
        } finally {
            set({ isMessagesLoading: false });
        }
    },

    sendMessage: async (content, type = 'text') => {
        const { selectedConversation, messages } = get();
        if (!selectedConversation) return;

        try {
            const res = await api.post('/messages', {
                content,
                conversationId: selectedConversation._id,
                type
            });
            set({ messages: [...messages, res.data] });
            get().updateConversationLatestMessage(selectedConversation._id, res.data);
            return res.data;
        } catch (error) {
            console.error('Error sending message:', error);
        }
    },

    setSelectedConversation: (conversation) => {
        set({ selectedConversation: conversation });
        if (conversation) {
            get().getMessages(conversation._id);
        }
    },

    addMessage: (message) => {
        const { selectedConversation, messages } = get();
        const messageConvId = message.conversationId?._id || message.conversationId;
        
        if (selectedConversation && messageConvId === selectedConversation._id) {
            set({ messages: [...messages, message] });
        }

        get().updateConversationLatestMessage(messageConvId, message);
    },

    updateConversationLatestMessage: (conversationId, message) => {
        const { conversations } = get();
        const updated = conversations.map(c => {
            if (c._id === conversationId) {
                return { ...c, latestMessage: message, updatedAt: new Date().toISOString() };
            }
            return c;
        });
        updated.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
        set({ conversations: updated });
    },

    // Mark messages as read + cập nhật latestMessage.readBy trong conversations
    markMessagesAsRead: (conversationId, userId) => {
        const { conversations } = get();
        
        // Cập nhật readBy trong latestMessage của conversation trong sidebar
        const updated = conversations.map(c => {
            if (c._id === conversationId && c.latestMessage) {
                const currentReadBy = c.latestMessage.readBy || [];
                const alreadyRead = currentReadBy.some(r => (r._id || r) === userId);
                if (!alreadyRead) {
                    return {
                        ...c,
                        latestMessage: {
                            ...c.latestMessage,
                            readBy: [...currentReadBy, { _id: userId }]
                        }
                    };
                }
            }
            return c;
        });
        set({ conversations: updated });

        // Cũng cập nhật API
        api.put(`/messages/read/${conversationId}`).catch(err => 
            console.error('Error marking as read:', err)
        );
    },

    // Khi đối phương đọc tin nhắn - cập nhật cả messages lẫn conversations
    updateReadStatus: (conversationId, userId) => {
        const { messages, selectedConversation, conversations } = get();
        
        // Cập nhật messages trong khung chat
        if (selectedConversation && selectedConversation._id === conversationId) {
            const updatedMessages = messages.map(msg => {
                if (!msg.readBy) msg.readBy = [];
                const readByIds = msg.readBy.map(r => r._id || r);
                if (!readByIds.includes(userId)) {
                    return { ...msg, readBy: [...msg.readBy, { _id: userId }] };
                }
                return msg;
            });
            set({ messages: updatedMessages });
        }

        // Cập nhật latestMessage.readBy trong sidebar
        const updatedConvs = conversations.map(c => {
            if (c._id === conversationId && c.latestMessage) {
                const currentReadBy = c.latestMessage.readBy || [];
                const alreadyRead = currentReadBy.some(r => (r._id || r) === userId);
                if (!alreadyRead) {
                    return {
                        ...c,
                        latestMessage: {
                            ...c.latestMessage,
                            readBy: [...currentReadBy, { _id: userId }]
                        }
                    };
                }
            }
            return c;
        });
        set({ conversations: updatedConvs });
    },

    // Thêm conversation mới vào đầu danh sách (dùng khi kết bạn)
    addConversation: (conversation) => {
        const { conversations } = get();
        const exists = conversations.some(c => c._id === conversation._id);
        if (!exists) {
            set({ conversations: [conversation, ...conversations] });
        }
    },

    // Xóa cuộc trò chuyện (1 phía)
    deleteConversation: async (conversationId) => {
        try {
            await api.delete(`/conversations/${conversationId}`);
            const { conversations, selectedConversation } = get();
            set({ conversations: conversations.filter(c => c._id !== conversationId) });
            if (selectedConversation?._id === conversationId) {
                set({ selectedConversation: null, messages: [] });
            }
        } catch (error) {
            console.error('Error deleting conversation:', error);
        }
    },

    // Thu hồi tin nhắn
    revokeMessage: async (messageId) => {
        try {
            const res = await api.put(`/messages/revoke/${messageId}`);
            // Cập nhật message trong state
            const { messages } = get();
            set({
                messages: messages.map(m =>
                    m._id === messageId ? { ...m, isRevoked: true } : m
                )
            });
            return res.data; // { messageId, conversationId }
        } catch (error) {
            console.error('Error revoking message:', error);
        }
    },

    // Cập nhật khi nhận socket event message_revoked
    handleMessageRevoked: (messageId) => {
        const { messages } = get();
        set({
            messages: messages.map(m =>
                m._id === messageId ? { ...m, isRevoked: true } : m
            )
        });
    }
}));

export default useChatStore;

