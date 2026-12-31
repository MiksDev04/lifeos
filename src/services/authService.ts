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

  updateProfile: (current: UserProfile, name: string, email: string, currentPassword: string) =>
    attempt(async () => {
      let user = current;
      if (email.toLowerCase() !== current.email.toLowerCase()) {
        user = await api<UserProfile>('/me/credentials', 'PUT', { email, currentPassword });
      }
      if (name !== current.name) user = await api<UserProfile>('/me', 'PATCH', { name });
      return user;
    }),

  async signOut() {
    // Sign out locally even if the server cannot be reached.
    await api('/auth/logout', 'POST').catch(() => {});
    tokenStore.clear();
  },
};
