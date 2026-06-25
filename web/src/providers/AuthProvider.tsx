'use client';

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import axios from 'axios';
import { User } from '@/types';
import { setAccessToken, onTokenRefreshed } from '@/lib/api';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string, remember?: boolean) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const initialized = useRef(false);

  const applySession = useCallback((token: string | null, u: unknown) => {
    setAccessToken(token);
    setUser(token ? (u as User) : null);
  }, []);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    // Subscribe to silent token refreshes triggered by the API interceptor
    const unsubscribe = onTokenRefreshed((token, u) => applySession(token, u));

    // Attempt to restore session from the httpOnly refresh cookie
    axios
      .post<{ accessToken: string; user: User }>('/api/auth/refresh')
      .then(({ data }) => applySession(data.accessToken, data.user))
      .catch(() => applySession(null, null))
      .finally(() => setIsLoading(false));

    return unsubscribe;
  }, [applySession]);

  const login = useCallback(
    async (email: string, password: string, remember = false) => {
      const { data } = await axios.post<{ accessToken: string; user: User }>('/api/auth/login', {
        email,
        password,
        remember,
      });
      applySession(data.accessToken, data.user);
    },
    [applySession]
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const { data } = await axios.post<{ accessToken: string; user: User }>(
        '/api/auth/register',
        { name, email, password }
      );
      applySession(data.accessToken, data.user);
    },
    [applySession]
  );

  const logout = useCallback(async () => {
    await axios.post('/api/auth/logout').catch(() => null);
    applySession(null, null);
  }, [applySession]);

  return (
    <AuthContext.Provider
      value={{ user, isLoading, isAuthenticated: !!user, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
