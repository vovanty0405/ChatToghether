import { create } from 'zustand';
import api from '../lib/axios';

const useFriendStore = create((set, get) => ({
    friends: [],
    pendingRequests: [],
    sentRequests: [],
    isFriendsLoading: false,
    isRequestsLoading: false,
    searchResult: null,
    isSearching: false,

    getFriends: async () => {
        set({ isFriendsLoading: true });
        try {
            const res = await api.get('/friends');
            set({ friends: res.data });
        } catch (error) {
            console.error('Error fetching friends:', error);
        } finally {
            set({ isFriendsLoading: false });
        }
    },

    getPendingRequests: async () => {
        set({ isRequestsLoading: true });
        try {
            const res = await api.get('/friends/requests');
            set({ pendingRequests: res.data });
        } catch (error) {
            console.error('Error fetching requests:', error);
        } finally {
            set({ isRequestsLoading: false });
        }
    },

    getSentRequests: async () => {
        try {
            const res = await api.get('/friends/sent');
            set({ sentRequests: res.data });
        } catch (error) {
            console.error('Error fetching sent requests:', error);
        }
    },

    sendFriendRequest: async (receiverId) => {
        try {
            const res = await api.post('/friends/request', { receiverId });
            // Thêm vào sentRequests ngay
            set({ sentRequests: [res.data, ...get().sentRequests] });
            return res.data;
        } catch (error) {
            throw error.response?.data?.message || 'Failed to send request';
        }
    },

    cancelFriendRequest: async (requestId) => {
        try {
            await api.delete(`/friends/request/${requestId}`);
            set({ sentRequests: get().sentRequests.filter(r => r._id !== requestId) });
        } catch (error) {
            console.error('Error cancelling request:', error);
        }
    },

    checkFriendStatus: async (userId) => {
        try {
            const res = await api.get(`/friends/status/${userId}`);
            return res.data; // { status: 'friends'|'pending_sent'|'pending_received'|'none', requestId? }
        } catch (error) {
            console.error('Error checking status:', error);
            return { status: 'none' };
        }
    },

    respondToRequest: async (requestId, status) => {
        try {
            const res = await api.put(`/friends/respond/${requestId}`, { status });
            set({
                pendingRequests: get().pendingRequests.filter(r => r._id !== requestId)
            });
            if (status === 'accepted') {
                get().getFriends();
            }
            return res.data;
        } catch (error) {
            console.error('Error responding to request:', error);
        }
    },

    searchByPhone: async (phone) => {
        set({ isSearching: true, searchResult: null });
        try {
            const res = await api.get(`/users/search-phone?phone=${phone}`);
            set({ searchResult: res.data });
            return res.data;
        } catch (error) {
            set({ searchResult: null });
            throw error.response?.data?.message || 'User not found';
        } finally {
            set({ isSearching: false });
        }
    },

    clearSearch: () => set({ searchResult: null }),

    addPendingRequest: (request) => {
        set({ pendingRequests: [request, ...get().pendingRequests] });
    }
}));

export default useFriendStore;
