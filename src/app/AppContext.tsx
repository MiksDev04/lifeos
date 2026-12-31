import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { AppData } from '../types';
import { storageService } from '../services/storageService';
import { authService, type AuthResult } from '../services/authService';
import { useToast } from '../hooks/useToast';

interface StorageNotice {
  kind: 'warning' | 'info';
  message: string;
}

interface AppContextValue {
  data: AppData;
  updateData: (updater: (prev: AppData) => AppData) => void;
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
  setDefaultPageSize: (size: number) => void;
  login: (email: string) => AuthResult;
  demoLogin: () => AuthResult;
  register: (name: string, email: string) => AuthResult;
  updateUserProfile: (name: string, email: string) => AuthResult;
  signOut: () => void;
  resetToSample: () => void;
  clearToEmpty: () => void;
  storageNotice: StorageNotice | null;
  dismissStorageNotice: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { notify } = useToast();
  const [initialResult] = useState(() => storageService.load());
  const [data, setData] = useState<AppData>(initialResult.data);
  const [storageNotice, setStorageNotice] = useState<StorageNotice | null>(() => {
    if (initialResult.recovered && initialResult.notice) {
      return { kind: 'warning', message: initialResult.notice };
    }
    if (initialResult.migrated && initialResult.notice) {
      return { kind: 'info', message: initialResult.notice };
    }
    return null;
  });

  useEffect(() => {
    storageService.save(data);
  }, [data]);

  useEffect(() => {
    const root = document.documentElement;
    if (data.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [data.settings.theme]);

  const updateData = useCallback((updater: (prev: AppData) => AppData) => {
    setData((prev) => updater(prev));
  }, []);

  const setTheme = useCallback((theme: 'light' | 'dark') => {
    setData((prev) => ({ ...prev, settings: { ...prev.settings, theme } }));
  }, []);

  const toggleTheme = useCallback(() => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  }, []);

  const setDefaultPageSize = useCallback((defaultPageSize: number) => {
    setData((prev) => ({ ...prev, settings: { ...prev.settings, defaultPageSize } }));
    notify('Default page size updated.', 'success');
  }, [notify]);

  const login = useCallback((email: string): AuthResult => {
    const result = authService.login(data.auth, email);
    if (result.ok && result.auth) {
      setData((prev) => ({ ...prev, auth: result.auth! }));
      notify(`Welcome back, ${result.user?.name}!`, 'success');
    }
    return result;
  }, [data.auth, notify]);

  const demoLogin = useCallback((): AuthResult => {
    const result = authService.demoLogin(data.auth);
    if (result.ok && result.auth) {
      setData((prev) => ({ ...prev, auth: result.auth! }));
      notify('Signed in as Demo User (Alex Rivera).', 'success');
    }
    return result;
  }, [data.auth, notify]);

  const register = useCallback((name: string, email: string): AuthResult => {
    const result = authService.register(data.auth, name, email);
    if (result.ok && result.auth) {
      setData((prev) => ({ ...prev, auth: result.auth! }));
      notify('Account created successfully!', 'success');
    }
    return result;
  }, [data.auth, notify]);

  const updateUserProfile = useCallback((name: string, email: string): AuthResult => {
    const result = authService.updateProfile(data.auth, name, email);
    if (result.ok && result.auth) {
      setData((prev) => ({ ...prev, auth: result.auth! }));
      notify('Profile updated.', 'success');
    }
    return result;
  }, [data.auth, notify]);

  const signOut = useCallback(() => {
    setData((prev) => ({ ...prev, auth: authService.signOut(prev.auth) }));
    notify('Signed out.', 'info');
  }, [notify]);

  const resetToSample = useCallback(() => {
    const seeded = storageService.resetToSample();
    setData((prev) => ({
      ...seeded,
      settings: prev.settings,
      auth: { ...seeded.auth, isAuthenticated: true, currentUser: prev.auth.currentUser ?? seeded.auth.currentUser },
    }));
    notify('Workspace reset to realistic sample data.', 'success');
  }, [notify]);

  const clearToEmpty = useCallback(() => {
    setData((prev) => storageService.clearToEmpty(prev));
    notify('All workspace records cleared.', 'info');
  }, [notify]);

  return (
    <AppContext.Provider
      value={{
        data,
        updateData,
        toggleTheme,
        setTheme,
        setDefaultPageSize,
        login,
        demoLogin,
        register,
        updateUserProfile,
        signOut,
        resetToSample,
        clearToEmpty,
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
