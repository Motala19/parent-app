import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// EXPO_PUBLIC_ variables from .env are baked in when the app starts
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000').replace(/\/$/, '');

const TOKEN_KEY = 'auth-token';
const DEVICE_KEY = 'device-id';

// Readable after the phone has been unlocked once since it started (also when the app opens in the background)
const SECURE = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK };

let token: string | null = null;
let deviceId: string | null = null;
let onUnauthorized: (() => void) | null = null;

// A read can fail for a moment right after the phone starts. Try again, and never delete the token because of a read error.
export async function loadToken() {
  for (let i = 0; i < 3; i++) {
    try {
      token = await SecureStore.getItemAsync(TOKEN_KEY, SECURE);
      return token;
    } catch {
      await new Promise((r) => setTimeout(r, 400));
    }
  }

  return null;
}

export async function saveToken(value: string | null) {
  token = value;

  if (value) await SecureStore.setItemAsync(TOKEN_KEY, value, SECURE);
  else await SecureStore.deleteItemAsync(TOKEN_KEY);
}

// One name per phone, so the server keeps one token per phone
export async function getDeviceName() {
  if (!deviceId) {
    try {
      deviceId = await SecureStore.getItemAsync(DEVICE_KEY, SECURE);
    } catch {}

    if (!deviceId) {
      deviceId = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

      try {
        await SecureStore.setItemAsync(DEVICE_KEY, deviceId, SECURE);
      } catch {}
    }
  }

  return `${Platform.OS}-${deviceId}`;
}

export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.status = status;
  }
}

type Options = { method?: string; body?: unknown };

// A 401 on these just means "wrong details", not "your phone was signed out"
const KEEP_SIGNED_IN = ['/login', '/auth/code', '/auth/verify', '/auth/password'];

export async function api<T = any>(path: string, { method = 'GET', body }: Options = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/v1${path}`, {
      method,
      signal: controller.signal,
      headers: {
        Accept: 'application/json', // makes Laravel answer with JSON errors
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // No signal or a slow server: nothing here ever logs the parent out
    throw new ApiError(
      __DEV__
        ? `Cannot reach the school server at ${API_URL}. Is "php artisan serve --host=0.0.0.0" running, and is this phone on the same Wi-Fi as the PC?`
        : 'Cannot reach the school server. Check your internet connection and try again.'
    );
  } finally {
    clearTimeout(timer);
  }

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {}

  // The only thing that signs the parent out: the server says this token is no longer valid
  if (res.status === 401 && token && !KEEP_SIGNED_IN.includes(path)) {
    onUnauthorized?.();
    throw new ApiError('Your session has ended. Please log in again.', 401);
  }

  if (res.status >= 500) {
    console.warn('Server error', res.status, data?.message);

    throw new ApiError(
      __DEV__
        ? `Server error: ${String(data?.message ?? 'unknown').slice(0, 300)}`
        : 'The school server had a problem. Please try again in a moment.',
      res.status
    );
  }

  if (!res.ok) {
    const first = data?.errors ? (Object.values(data.errors)[0] as string[])?.[0] : '';
    throw new ApiError(first || data?.message || 'Something went wrong. Please try again.', res.status);
  }

  return data as T;
}