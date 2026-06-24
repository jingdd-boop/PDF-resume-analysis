import { create } from 'zustand';
import { authApi } from '@/api/auth';
import type { LoginParams, RegisterParams, UpdateProfileParams, User } from '@/types';

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
  initialized: boolean;
  setAuth: (user: User, token: string) => void;
  clearAuth: () => void;
  initAuth: () => Promise<void>;
  login: (params: LoginParams) => Promise<void>;
  register: (params: RegisterParams) => Promise<void>;
  logout: () => Promise<void>;
  fetchProfile: () => Promise<void>;
  updateProfile: (params: UpdateProfileParams) => Promise<void>;
}

const getStoredUser = (): User | null => {
  const raw = localStorage.getItem('user');
  if (!raw) return null;

  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
};

export const useAuthStore = create<AuthState>((set, get) => ({
  user: getStoredUser(),
  token: localStorage.getItem('token'),
  loading: false,
  initialized: false,

  setAuth: (user, token) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    set({ user, token });
  },

  clearAuth: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({ user: null, token: null });
  },

  initAuth: async () => {
    const token = localStorage.getItem('token');

    if (!token) {
      set({ initialized: true, user: null, token: null });
      return;
    }

    try {
      const res = await authApi.getProfile();
      localStorage.setItem('user', JSON.stringify(res.data));
      set({ user: res.data, token, initialized: true });
    } catch {
      get().clearAuth();
      set({ initialized: true });
    }
  },

  login: async (params) => {
    set({ loading: true });
    try {
      const res = await authApi.login(params);
      get().setAuth(res.data.user, res.data.token);
    } finally {
      set({ loading: false });
    }
  },

  register: async (params) => {
    set({ loading: true });
    try {
      const res = await authApi.register(params);
      get().setAuth(res.data.user, res.data.token);
    } finally {
      set({ loading: false });
    }
  },

  logout: async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore logout API errors
    } finally {
      get().clearAuth();
    }
  },

  fetchProfile: async () => {
    const res = await authApi.getProfile();
    localStorage.setItem('user', JSON.stringify(res.data));
    set({ user: res.data });
  },

  updateProfile: async (params) => {
    const res = await authApi.updateProfile(params);
    localStorage.setItem('user', JSON.stringify(res.data));
    set({ user: res.data });
  },
}));
