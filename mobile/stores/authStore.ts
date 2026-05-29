import { create } from 'zustand';
import api from '../utils/api';
import storage from '../utils/storage';

export type Gender = 'MALE' | 'FEMALE' | 'NON_BINARY' | 'PREFER_NOT';

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  subscriptionTier: 'FREE' | 'BASIC' | 'PREMIUM';
  creditsRemaining: number;
  gender?: Gender;
  age?: number;
  stylePreferences?: string[];
  onboardingCompleted?: boolean;
  isDemo?: boolean;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  saveOnboarding: (gender: Gender, age: number, styles: string[]) => Promise<void>;
  logout: () => Promise<void>;
  loadUser: () => Promise<void>;
  updateUser: (user: Partial<User>) => void;
}

const parseStylePreferences = (raw: any): string[] => {
  if (Array.isArray(raw)) return raw;
  try { return JSON.parse(raw || '[]'); } catch { return []; }
};

const normalizeUser = (u: any): User => ({
  ...u,
  stylePreferences: parseStylePreferences(u.stylePreferences),
});

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,

  login: async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    await storage.setItem('accessToken', data.accessToken);
    await storage.setItem('refreshToken', data.refreshToken);
    set({ user: normalizeUser(data.user), isAuthenticated: true });
  },

  register: async (email, password, name) => {
    const { data } = await api.post('/auth/register', { email, password, name });
    await storage.setItem('accessToken', data.accessToken);
    await storage.setItem('refreshToken', data.refreshToken);
    set({ user: normalizeUser(data.user), isAuthenticated: true });
  },

  saveOnboarding: async (gender, age, styles) => {
    const { data } = await api.post('/users/onboarding', {
      gender,
      age,
      stylePreferences: styles,
    });
    set({ user: normalizeUser(data.user) });
  },

  logout: async () => {
    try {
      const refreshToken = await storage.getItem('refreshToken');
      await api.post('/auth/logout', { refreshToken });
    } catch {}
    await storage.deleteItem('accessToken');
    await storage.deleteItem('refreshToken');
    set({ user: null, isAuthenticated: false });
  },

  loadUser: async () => {
    try {
      const token = await storage.getItem('accessToken');
      if (!token) {
        set({ isLoading: false, isAuthenticated: false });
        return;
      }
      const { data } = await api.get('/auth/me');
      set({ user: normalizeUser(data.user), isAuthenticated: true, isLoading: false });
    } catch {
      set({ isLoading: false, isAuthenticated: false });
    }
  },

  updateUser: (updates) => {
    const current = get().user;
    if (current) set({ user: { ...current, ...updates } });
  },
}));
