import { AuthState, UserProfile } from '../types';
import { generateId } from '../utils/idUtils';

/**
 * MOCK AUTHENTICATION SERVICE (Frontend-Only)
 * -------------------------------------------
 * - Never stores raw passwords or claims production security.
 * - Keeps authentication logic isolated so it can be replaced with a real API later.
 */
export interface AuthResult {
  ok: boolean;
  auth?: AuthState;
  user?: UserProfile;
  error?: string;
}

export const authService = {
  login(auth: AuthState, emailRaw: string): AuthResult {
    const email = emailRaw.trim().toLowerCase();
    const matched = auth.users.find((u) => u.email.toLowerCase() === email);
    if (!matched) {
      return {
        ok: false,
        error: 'No account found with that email address. Register an account or use Demo Sign In.',
      };
    }
    return {
      ok: true,
      user: matched,
      auth: { ...auth, isAuthenticated: true, currentUser: matched },
    };
  },

  demoLogin(auth: AuthState): AuthResult {
    const nowIso = new Date().toISOString();
    const existingDemo = auth.users.find((u) => u.id === 'usr_demo');
    const demoUser: UserProfile = existingDemo ?? {
      id: 'usr_demo',
      name: 'Alex Rivera',
      email: 'alex.rivera@lifeos.local',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const nextUsers = existingDemo ? auth.users : [...auth.users, demoUser];
    return {
      ok: true,
      user: demoUser,
      auth: { isAuthenticated: true, currentUser: demoUser, users: nextUsers },
    };
  },

  register(auth: AuthState, nameRaw: string, emailRaw: string): AuthResult {
    const email = emailRaw.trim().toLowerCase();
    const name = nameRaw.trim();
    const duplicate = auth.users.some((u) => u.email.toLowerCase() === email);
    if (duplicate) {
      return {
        ok: false,
        error: 'An account with this email address already exists. Please sign in instead.',
      };
    }
    const nowIso = new Date().toISOString();
    const newUser: UserProfile = {
      id: generateId('usr'),
      name,
      email,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    return {
      ok: true,
      user: newUser,
      auth: { isAuthenticated: true, currentUser: newUser, users: [...auth.users, newUser] },
    };
  },

  updateProfile(auth: AuthState, nameRaw: string, emailRaw: string): AuthResult {
    if (!auth.currentUser) {
      return { ok: false, error: 'You are not signed in.' };
    }
    const email = emailRaw.trim().toLowerCase();
    const name = nameRaw.trim();
    const duplicate = auth.users.some(
      (u) => u.id !== auth.currentUser!.id && u.email.toLowerCase() === email
    );
    if (duplicate) {
      return { ok: false, error: 'That email address is already registered to another profile.' };
    }
    const updatedUser: UserProfile = {
      ...auth.currentUser,
      name,
      email,
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      user: updatedUser,
      auth: {
        ...auth,
        currentUser: updatedUser,
        users: auth.users.map((u) => (u.id === updatedUser.id ? updatedUser : u)),
      },
    };
  },

  signOut(auth: AuthState): AuthState {
    return { ...auth, isAuthenticated: false };
  },
};
