import { UserProfile } from '../types';
import { api, tokenStore } from './apiClient';

export interface AuthResult {
  ok: boolean;
  user?: UserProfile;
  error?: string;
}

const attempt = async (action: () => Promise<UserProfile>): Promise<AuthResult> => {
  try {
    return { ok: true, user: await action() };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Something went wrong.' };
  }
};

const startSession = async (path: string, body: unknown) => {
  const { token, user } = await api<{ token: string; user: UserProfile }>(path, 'POST', body);
  tokenStore.set(token);
  return user;
};

export const authService = {
  login: (email: string, password: string) => attempt(() => startSession('/auth/login', { email, password })),

  register: (name: string, email: string, password: string) =>
    attempt(() => startSession('/auth/register', { name, email, password })),

  me: () => api<UserProfile>('/me'),

  updateName: (name: string) => attempt(() => api<UserProfile>('/me', 'PATCH', { name })),

  requestEmailChange: (email: string, currentPassword: string) =>
    api<void>('/me/email-change', 'POST', { email, currentPassword }),

  confirmEmailChange: (token: string) => api<void>('/auth/email-change/confirm', 'POST', { token }),

  requestPasswordOtp: () => api<void>('/me/password/otp', 'POST'),

  changePassword: (otp: string, currentPassword: string, newPassword: string) =>
    api<void>('/me/password', 'PUT', { otp, currentPassword, newPassword }),

  async signOut() {
    // Sign out locally even if the server cannot be reached.
    await api('/auth/logout', 'POST').catch(() => {});
    tokenStore.clear();
  },
};