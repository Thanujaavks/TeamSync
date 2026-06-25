import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// ── Token management (in-memory — never touches localStorage) ────────────────
// The refresh token lives in an httpOnly cookie (set by /api/auth/* route handlers).
// The access token lives only in React state + this module-level variable.

let _accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  _accessToken = token;
}

// Callbacks notified when the interceptor silently refreshes the token
type RefreshCallback = (token: string | null, user: unknown) => void;
let _refreshCallbacks: RefreshCallback[] = [];

export function onTokenRefreshed(cb: RefreshCallback): () => void {
  _refreshCallbacks.push(cb);
  return () => {
    _refreshCallbacks = _refreshCallbacks.filter((fn) => fn !== cb);
  };
}

// ── Request interceptor — attach access token ─────────────────────────────────

api.interceptors.request.use((config) => {
  if (_accessToken) {
    config.headers.Authorization = `Bearer ${_accessToken}`;
  }
  return config;
});

// ── Response interceptor — silent token refresh on 401 ───────────────────────

let _isRefreshing = false;
let _pendingQueue: Array<{ resolve: (v: string) => void; reject: (e: unknown) => void }> = [];

function drainQueue(error: unknown, token: string | null) {
  _pendingQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token!)));
  _pendingQueue = [];
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config as typeof error.config & { _retry?: boolean };

    if (error.response?.status !== 401 || original._retry) {
      return Promise.reject(error);
    }

    if (_isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        _pendingQueue.push({ resolve, reject });
      }).then((token) => {
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      });
    }

    original._retry = true;
    _isRefreshing = true;

    try {
      // Call the Next.js route handler — reads the httpOnly refresh cookie
      const { data } = await axios.post<{ accessToken: string; user: unknown }>('/api/auth/refresh');
      _accessToken = data.accessToken;
      _refreshCallbacks.forEach((cb) => cb(data.accessToken, data.user));
      drainQueue(null, data.accessToken);
      original.headers.Authorization = `Bearer ${data.accessToken}`;
      return api(original);
    } catch (refreshError) {
      drainQueue(refreshError, null);
      _accessToken = null;
      _refreshCallbacks.forEach((cb) => cb(null, null));
      return Promise.reject(refreshError);
    } finally {
      _isRefreshing = false;
    }
  }
);
