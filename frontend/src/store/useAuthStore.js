import { create } from 'zustand';
import api from '../lib/axios';

const useAuthStore = create((set, get) => ({
    user: null,
    accessToken: localStorage.getItem('accessToken') || null,
    refreshToken: localStorage.getItem('refreshToken') || null,
    isCheckingAuth: true,
    isLoggingIn: false,
    isRegistering: false,

    checkAuth: async () => {
        try {
            const token = localStorage.getItem('accessToken');
            if (!token) {
                set({ user: null, isCheckingAuth: false });
                return;
            }
            const res = await api.get('/users/profile');
            set({ user: res.data });
        } catch (error) {
            console.error('Error checking auth:', error);
            // Don't clear everything yet, axios interceptor might handle it
            if (error.response?.status === 401) {
                await get().refreshAccessToken();
            } else {
                get().logout();
            }
        } finally {
            set({ isCheckingAuth: false });
        }
    },

    login: async (email, password) => {
        set({ isLoggingIn: true });
        try {
            const res = await api.post('/auth/login', { email, password });
            const { accessToken, refreshToken, ...userData } = res.data;
            
            localStorage.setItem('accessToken', accessToken);
            localStorage.setItem('refreshToken', refreshToken);
            
            set({ user: userData, accessToken, refreshToken });
            return { success: true };
        } catch (error) {
            return { success: false, message: error.response?.data?.message || 'Login failed' };
        } finally {
            set({ isLoggingIn: false });
        }
    },

    register: async (formData) => {
        set({ isRegistering: true });
        try {
            const res = await api.post('/auth/register', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            const { accessToken, refreshToken, ...userData } = res.data;

            localStorage.setItem('accessToken', accessToken);
            localStorage.setItem('refreshToken', refreshToken);

            set({ user: userData, accessToken, refreshToken });
            return { success: true };
        } catch (error) {
            return { success: false, message: error.response?.data?.message || 'Register failed' };
        } finally {
            set({ isRegistering: false });
        }
    },

    refreshAccessToken: async () => {
        const rt = get().refreshToken;
        if (!rt) {
            get().logout();
            return null;
        }

        try {
            const res = await api.post('/auth/refresh', { token: rt });
            const { accessToken, refreshToken: newRefreshToken } = res.data;

            localStorage.setItem('accessToken', accessToken);
            localStorage.setItem('refreshToken', newRefreshToken);

            set({ accessToken, refreshToken: newRefreshToken });
            return accessToken;
        } catch (error) {
            get().logout();
            return null;
        }
    },

    logout: () => {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        set({ user: null, accessToken: null, refreshToken: null });
    }
}));

export default useAuthStore;
