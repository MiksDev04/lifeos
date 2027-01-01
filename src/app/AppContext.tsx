import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { AppData, UserProfile } from '../types';
import { setUnauthorizedHandler, tokenStore } from '../services/apiClient';
import { buildEmptyData } from '../services/emptyData';
import { load, Mutation } from '../services/sync';
import { api } from '../services/apiClient';
import { authService, type AuthResult } from '../services/authService';
import { useToast } from '../hooks/useToast';

interface StorageNotice {
  kind: 'warning' | 'info';
  message: string;
}

const USER_CACHE = 'lifeos_user';
type ApiUser = UserProfile & Partial<AppData['settings']>;
type Patch = (data: AppData) => AppData;

const withUser = (data: AppData, user: ApiUser | null): AppData => ({
  ...data,
  auth: { isAuthenticated: Boolean(user), currentUser: user, users: [] },
  settings: {
    theme: user?.theme ?? data.settings.theme,
    defaultPageSize: user?.defaultPageSize ?? data.settings.defaultPageSize,
  },
});

interface AppContextValue {
  data: AppData;
  updateData: (action: (prev: AppData) => Mutation) => void;
  updateDataOptimistically: (action: (prev: AppData) => { optimistic: Patch; send: Mutation }, undo: (prev: AppData) => Patch) => void;
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
  setDefaultPageSize: (size: number) => void;
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (name: string, email: string, password: string) => Promise<AuthResult>;
  updateUserProfile: (name: string, email: string, currentPassword: string) => Promise<AuthResult>;
  signOut: () => void;
  storageNotice: StorageNotice | null;
  dismissStorageNotice: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { notify } = useToast();
  const [data, setData] = useState<AppData>(() => {
    // Only the signed-in user is cached in the browser. Records live on the server.
    const cached = tokenStore.get() ? localStorage.getItem(USER_CACHE) : null;
    return withUser(buildEmptyData(), cached ? (JSON.parse(cached) as ApiUser) : null);
  });
  const dataRef = useRef(data);
  dataRef.current = data;
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const [storageNotice, setStorageNotice] = useState<StorageNotice | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', data.settings.theme === 'dark');
  }, [data.settings.theme]);

  const apply = useCallback((patch: Patch) => {
    dataRef.current = patch(dataRef.current);
    setData(dataRef.current);
  }, []);

  const fail = useCallback((err: unknown) => {
    notify(err instanceof Error ? err.message : 'Something went wrong.', 'error');
  }, [notify]);

  const reload = useCallback(async () => {
    const userId = dataRef.current.auth.currentUser?.id;
    const patches = await Promise.all(Object.values(load).map((fetchFeature) => fetchFeature()));
    // Ignore the result if the user signed out or switched accounts meanwhile.
    if (dataRef.current.auth.currentUser?.id === userId) patches.forEach(apply);
  }, [apply]);

  /** Actions run one at a time, so each one sees the result of the one before. */
  const updateData = useCallback((action: (prev: AppData) => Mutation) => {
    queue.current = queue.current.then(async () => {
      try {
        apply(await action(dataRef.current)());
      } catch (err) {
        fail(err);
        await reload().catch(() => {});
      }
    });
  }, [apply, fail, reload]);

  /** Updates the screen at once, then saves in the same queue as every other action. */
  const pending = useRef(0);
  const updateDataOptimistically = useCallback((
    action: (prev: AppData) => { optimistic: Patch; send: Mutation },
    undo: (prev: AppData) => Patch,
  ) => {
    apply(action(dataRef.current).optimistic);
    pending.current += 1;
    queue.current = queue.current.then(async () => {
      try {
        // Rebuilt here so it includes anything saved while this was waiting.
        const confirmed = await action(dataRef.current).send();
        // An older reply must not overwrite newer clicks that are still saving.
        if (pending.current === 1) apply(confirmed);
      } catch (err) {
        apply(undo(dataRef.current));
        fail(err);
        await reload().catch(() => {});
      } finally {
        pending.current -= 1;
      }
    });
  }, [apply, fail, reload]);

  const saveSettings = useCallback((settings: Partial<AppData['settings']>) => {
    apply((d) => ({ ...d, settings: { ...d.settings, ...settings } }));
    api('/me', 'PATCH', settings).catch(fail);
  }, [apply, fail]);

  const setTheme = useCallback((theme: 'light' | 'dark') => saveSettings({ theme }), [saveSettings]);
  const toggleTheme = useCallback(
    () => setTheme(dataRef.current.settings.theme === 'dark' ? 'light' : 'dark'), [setTheme]);
  const setDefaultPageSize = useCallback((defaultPageSize: number) => {
    saveSettings({ defaultPageSize });
    notify('Default page size updated.', 'success');
  }, [saveSettings, notify]);

  const setUser = useCallback((user: UserProfile | null) => {
    if (user) localStorage.setItem(USER_CACHE, JSON.stringify(user));
    else localStorage.removeItem(USER_CACHE);
    // Signing out, or switching accounts, starts from a blank slate.
    apply((d) => withUser(user && d.auth.currentUser?.id === user.id ? d : buildEmptyData(), user));
  }, [apply]);

  const userId = data.auth.currentUser?.id;
  useEffect(() => {
    if (userId) reload().catch(fail);
  }, [userId, reload, fail]);

  /** Shared follow-up for every action that returns a signed-in user. */
  const applyAuth = useCallback((result: AuthResult, message: string) => {
    if (result.ok && result.user) {
      setUser(result.user);
      notify(message, 'success');
    }
    return result;
  }, [notify, setUser]);

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    // Refresh the profile on load. If offline, keep the cached one.
    if (tokenStore.get()) authService.me().then(setUser).catch(() => {});
  }, [setUser]);

  const login = useCallback(async (email: string, password: string) =>
    applyAuth(await authService.login(email, password), 'Welcome back!'), [applyAuth]);

  const register = useCallback(async (name: string, email: string, password: string) =>
    applyAuth(await authService.register(name, email, password), 'Account created successfully!'), [applyAuth]);

  const updateUserProfile = useCallback(async (name: string, email: string, currentPassword: string): Promise<AuthResult> => {
    const current = data.auth.currentUser;
    if (!current) return { ok: false, error: 'You are not signed in.' };
    return applyAuth(await authService.updateProfile(current, name, email, currentPassword), 'Profile updated.');
  }, [data.auth.currentUser, applyAuth]);

  const signOut = useCallback(() => {
    authService.signOut().then(() => {
      setUser(null);
      notify('Signed out.', 'info');
    });
  }, [notify, setUser]);

  return (
    <AppContext.Provider
      value={{
        data,
        updateData,
        updateDataOptimistically,
        toggleTheme,
        setTheme,
        setDefaultPageSize,
        login,
        register,
        updateUserProfile,
        signOut,
        storageNotice,
        dismissStorageNotice: () => setStorageNotice(null),
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
} 