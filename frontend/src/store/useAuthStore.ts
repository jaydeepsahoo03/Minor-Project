import { create } from 'zustand';
import { User } from '../types';
import { api } from '../services/api';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: { username: string; password: string }) => Promise<void>;
  logout: () => void;
  checkAuth: () => Promise<void>;
  updateUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: localStorage.getItem('retailiq_token'),
  isAuthenticated: !!localStorage.getItem('retailiq_token'),
  isLoading: true,

  updateUser: (user: User) => {
    set({ user });
  },

  login: async (credentials) => {
    set({ isLoading: true });
    try {
      const res = await api.auth.login(credentials);
      localStorage.setItem('retailiq_token', res.token);
      set({
        user: res.user,
        token: res.token,
        isAuthenticated: true,
        isLoading: false
      });
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  logout: () => {
    localStorage.removeItem('retailiq_token');
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false
    });
  },

  checkAuth: async () => {
    const token = localStorage.getItem('retailiq_token');
    if (!token) {
      set({ user: null, isAuthenticated: false, isLoading: false });
      return;
    }

    try {
      const res = await api.auth.me();
      set({ user: res.user, isAuthenticated: true, isLoading: false });
    } catch {
      localStorage.removeItem('retailiq_token');
      set({ user: null, token: null, isAuthenticated: false, isLoading: false });
    }
  }
}));
