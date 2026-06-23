import { create } from 'zustand';
import { User } from '../types';
import { login as apiLogin } from '../services/authService';
import { saveTokens, getTokens, clearTokens } from '../services/storage';
import { api, setForceLogoutHandler } from '../services/api';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  initialize: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => {
  // Wire up forced logout when refresh token expires
  setForceLogoutHandler(async () => {
    await clearTokens();
    set({ user: null, isAuthenticated: false });
  });

  return {
    user: null,
    isAuthenticated: false,
    isInitializing: true,

    initialize: async () => {
      try {
        const tokens = await getTokens();
        if (!tokens) {
          set({ isInitializing: false });
          return;
        }
        // Validate token by fetching current user profile
        const { data } = await api.get<User>('/auth/me');
        set({ user: data, isAuthenticated: true, isInitializing: false });
      } catch {
        await clearTokens();
        set({ user: null, isAuthenticated: false, isInitializing: false });
      }
    },

    login: async (email, password) => {
      const response = await apiLogin({ email, password });
      await saveTokens({
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
      });
      set({ user: response.user, isAuthenticated: true });
    },

    logout: async () => {
      await clearTokens();
      set({ user: null, isAuthenticated: false });
    },
  };
});
