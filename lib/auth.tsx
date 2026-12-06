import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { api, getDeviceName, loadToken, saveToken, setUnauthorizedHandler } from './api';
import type { HomeData } from './types';

type Status = 'loading' | 'signedOut' | 'signedIn';

type AuthValue = {
  status: Status;
  home: HomeData | null;
  error: string;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithToken: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
  signOutEverywhere: () => Promise<void>;
  refresh: () => Promise<void>;
};

const HOME_CACHE = 'home-cache-v1';

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [home, setHome] = useState<HomeData | null>(null);
  const [error, setError] = useState('');

  const clearSession = useCallback(async () => {
    await saveToken(null);
    await AsyncStorage.removeItem(HOME_CACHE).catch(() => {});
    setHome(null);
    setStatus('signedOut');
  }, []);

  const refresh = useCallback(async () => {
    try {
      const data = await api<HomeData>('/home');

      setHome(data);
      setError('');
      AsyncStorage.setItem(HOME_CACHE, JSON.stringify(data)).catch(() => {});
    } catch (e: any) {
      setError(e.message);   // the last data stays on screen
    }
  }, []);

  // On start: a saved token means "open straight into the app", using the last data until fresh data arrives
  useEffect(() => {
    setUnauthorizedHandler(clearSession);

    (async () => {
      const saved = await loadToken();

      if (!saved) {
        setStatus('signedOut');
        return;
      }

      try {
        const cached = await AsyncStorage.getItem(HOME_CACHE);
        if (cached) setHome(JSON.parse(cached));
      } catch {}

      setStatus('signedIn');
      refresh();
    })();
  }, [clearSession, refresh]);

  useEffect(() => {
    if (status !== 'signedIn') return;

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });

    return () => sub.remove();
  }, [status, refresh]);

  const signIn = useCallback(async (email: string, password: string) => {
    const res = await api<{ token: string }>('/login', {
      method: 'POST',
      body: { email, password, device_name: await getDeviceName() },
    });

    await saveToken(res.token);
    setStatus('signedIn');
    await refresh();
  }, [refresh]);

  // Used after a parent chooses their password with a code
  const signInWithToken = useCallback(async (token: string) => {
    await saveToken(token);
    setStatus('signedIn');
    await refresh();
  }, [refresh]);

  const signOut = useCallback(async () => {
    try {
      await api('/logout', { method: 'POST' });
    } catch {}

    await clearSession();
  }, [clearSession]);

  // Lost phone: logs out every phone. If there is no signal this fails and nothing changes.
  const signOutEverywhere = useCallback(async () => {
    await api('/logout-all', { method: 'POST' });
    await clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({ status, home, error, signIn, signInWithToken, signOut, signOutEverywhere, refresh }),
    [status, home, error, signIn, signInWithToken, signOut, signOutEverywhere, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');

  return ctx;
}