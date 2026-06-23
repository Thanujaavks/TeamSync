import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthTokens } from '../types';

const KEYS = {
  ACCESS_TOKEN: 'teamsync_access_token',
  REFRESH_TOKEN: 'teamsync_refresh_token',
  TASKS_CACHE: 'teamsync_tasks_cache',
  TASKS_CACHE_TIME: 'teamsync_tasks_cache_time',
};

// ── Secure token storage (SecureStore / Keychain / Keystore) ─────────────────

export async function saveTokens(tokens: AuthTokens): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(KEYS.ACCESS_TOKEN, tokens.accessToken),
    SecureStore.setItemAsync(KEYS.REFRESH_TOKEN, tokens.refreshToken),
  ]);
}

export async function getTokens(): Promise<AuthTokens | null> {
  const [accessToken, refreshToken] = await Promise.all([
    SecureStore.getItemAsync(KEYS.ACCESS_TOKEN),
    SecureStore.getItemAsync(KEYS.REFRESH_TOKEN),
  ]);
  if (!accessToken || !refreshToken) return null;
  return { accessToken, refreshToken };
}

export async function clearTokens(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(KEYS.ACCESS_TOKEN),
    SecureStore.deleteItemAsync(KEYS.REFRESH_TOKEN),
  ]);
}

// ── Offline task cache (AsyncStorage — not sensitive data) ───────────────────

export async function saveTasksCache(data: unknown): Promise<void> {
  await Promise.all([
    AsyncStorage.setItem(KEYS.TASKS_CACHE, JSON.stringify(data)),
    AsyncStorage.setItem(KEYS.TASKS_CACHE_TIME, Date.now().toString()),
  ]);
}

export async function getTasksCache<T>(): Promise<{ data: T; cachedAt: number } | null> {
  const [raw, timeRaw] = await Promise.all([
    AsyncStorage.getItem(KEYS.TASKS_CACHE),
    AsyncStorage.getItem(KEYS.TASKS_CACHE_TIME),
  ]);
  if (!raw || !timeRaw) return null;
  return { data: JSON.parse(raw) as T, cachedAt: parseInt(timeRaw, 10) };
}

export async function clearTasksCache(): Promise<void> {
  await Promise.all([
    AsyncStorage.removeItem(KEYS.TASKS_CACHE),
    AsyncStorage.removeItem(KEYS.TASKS_CACHE_TIME),
  ]);
}
