import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../lib/api';

export type UserRole = 'customer' | 'worker' | 'admin';

export interface User {
  user_id: string;
  email: string;
  name: string;
  phone: string;
  role: UserRole;
  is_super_admin?: boolean;
  picture?: string;
  unit_number?: string;
  block?: string;
  location?: string;
  created_at?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  checkAuth: () => Promise<void>;
  logout: () => Promise<void>;
  exchangeSession: (sessionId: string) => Promise<User>;
  register: (data: RegisterData) => Promise<{ message: string; email: string; requires_verification: boolean }>;
  verifyEmail: (email: string, otp: string) => Promise<{ user: User; token: string }>;
  resendVerification: (email: string) => Promise<{ message: string }>;
  login: (email: string, password: string) => Promise<{ user: User; token: string }>;
}

interface RegisterData {
  name: string;
  email: string;
  password: string;
  phone: string;
  role?: UserRole;
  unit_number?: string;
  block?: string;
  location?: string;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,

  setUser: (user) => set({ user, isAuthenticated: !!user }),

  checkAuth: async () => {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      if (!token) {
        set({ user: null, token: null, isAuthenticated: false, isLoading: false });
        return;
      }

      const response = await axios.get(`${API_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      set({ user: response.data, token, isAuthenticated: true, isLoading: false });
    } catch (error) {
      await AsyncStorage.removeItem('auth_token');
      set({ user: null, token: null, isAuthenticated: false, isLoading: false });
    }
  },

  register: async (data: RegisterData) => {
    try {
      const payload = {
        ...data,
        email: data.email.trim().toLowerCase(),
      };
      const response = await axios.post(`${API_URL}/api/auth/register`, payload);
      return response.data;
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Registration failed. Please try again.';
      throw new Error(message);
    }
  },

  verifyEmail: async (email: string, otp: string) => {
    try {
      const response = await axios.post(`${API_URL}/api/auth/verify-email`, {
        email: email.trim().toLowerCase(),
        otp,
      });
      const { user, token } = response.data;
      
      await AsyncStorage.setItem('auth_token', token);
      set({ user, token, isAuthenticated: true, isLoading: false });
      
      return { user, token };
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Verification failed';
      throw new Error(message);
    }
  },

  resendVerification: async (email: string) => {
    try {
      const response = await axios.post(`${API_URL}/api/auth/resend-verification`, {
        email: email.trim().toLowerCase(),
      });
      return response.data;
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Failed to resend OTP';
      throw new Error(message);
    }
  },

  login: async (email: string, password: string) => {
    try {
      const response = await axios.post(`${API_URL}/api/auth/login`, {
        email: email.trim().toLowerCase(),
        password,
      });
      const { user, token } = response.data;
      
      await AsyncStorage.setItem('auth_token', token);
      set({ user, token, isAuthenticated: true, isLoading: false });
      
      return { user, token };
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Login failed';
      throw new Error(message);
    }
  },

  exchangeSession: async (sessionId: string) => {
    try {
      const response = await axios.post(`${API_URL}/api/auth/session`, {
        session_id: sessionId,
      });

      const user = response.data;
      // Extract session token from Set-Cookie header or use a token from response
      const setCookieHeader = response.headers['set-cookie'];
      let sessionToken = '';

      if (setCookieHeader) {
        const tokenMatch = setCookieHeader[0]?.match(/session_token=([^;]+)/);
        if (tokenMatch) {
          sessionToken = tokenMatch[1];
        }
      }

      await AsyncStorage.setItem('auth_token', sessionToken || 'temp_token');

      set({ user, isAuthenticated: true, isLoading: false });
      return user;
    } catch (error) {
      throw error;
    }
  },

  logout: async () => {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      if (token) {
        await axios.post(`${API_URL}/api/auth/logout`, {}, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      await AsyncStorage.removeItem('auth_token');
      set({ user: null, token: null, isAuthenticated: false });
    }
  },
}));
