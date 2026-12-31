import { AppData, GoalProgressEntry, StorageLoadResult } from '../types';
import { STORAGE_KEY, STORAGE_VERSION } from '../lib/constants';
import { storageEnvelopeSchema } from '../lib/schemas';
import { buildEmptyData, buildSeededData } from './seedData';

/**
 * Safely migrates legacy v1 (unversioned JS build) payloads to STORAGE_VERSION (v2)
 * without wiping existing user records.
 */
function migrateData(raw: Record<string, unknown>): { data: Record<string, unknown>; migrated: boolean } {
  const version = typeof raw.version === 'number' ? raw.version : 1;
  let migrated = false;
  const next: Record<string, unknown> = { ...raw };

  if (version < 2) {
    migrated = true;
    const settings = (raw.settings && typeof raw.settings === 'object' ? raw.settings : {}) as Record<string, unknown>;
    next.settings = {
      theme: settings.theme === 'dark' ? 'dark' : 'light',
      defaultPageSize: typeof settings.defaultPageSize === 'number' ? settings.defaultPageSize : 6,
    };

    const goals = Array.isArray(raw.goals) ? raw.goals : [];
    next.goals = goals.map((g) => {
      const rec = (g && typeof g === 'object' ? g : {}) as Record<string, unknown>;
      return {
        ...rec,
        milestones: Array.isArray(rec.milestones) ? rec.milestones : [],
      };
    });

    const history = Array.isArray(raw.goalProgressHistory) ? raw.goalProgressHistory : [];
    next.goalProgressHistory = history.map((h) => {
      const rec = (h && typeof h === 'object' ? h : {}) as Partial<GoalProgressEntry> & Record<string, unknown>;
      return {
        ...rec,
        eventType: rec.eventType || 'progress',
      };
    });

    const auth = (raw.auth && typeof raw.auth === 'object' ? raw.auth : {}) as Record<string, unknown>;
    next.auth = {
      isAuthenticated: Boolean(auth.isAuthenticated),
      currentUser: auth.currentUser ?? null,
      users: Array.isArray(auth.users) ? auth.users : [],
    };

    next.version = STORAGE_VERSION;
  }

  return { data: next, migrated };
}

/** Single boundary for browser storage — swap with API requests when adding a backend. */
export const storageService = {
  load(): StorageLoadResult {
    try {
      const rawStr = localStorage.getItem(STORAGE_KEY);
      if (!rawStr) {
        const seeded = buildSeededData();
        this.save(seeded);
        return { data: seeded, recovered: false, migrated: false };
      }

      const parsedUnknown: unknown = JSON.parse(rawStr);
      if (!parsedUnknown || typeof parsedUnknown !== 'object') {
        throw new Error('Stored payload is not an object.');
      }

      const { data: migratedObj, migrated } = migrateData(parsedUnknown as Record<string, unknown>);
      const validation = storageEnvelopeSchema.safeParse(migratedObj);
      if (!validation.success) {
        throw new Error('Stored payload failed schema validation.');
      }

      const validData = migratedObj as unknown as AppData;
      if (migrated) {
        this.save(validData);
      }
      return {
        data: validData,
        recovered: false,
        migrated,
        notice: migrated ? 'Your saved workspace was upgraded to v2 automatically.' : undefined,
      };
    } catch {
      const fallback = buildSeededData();
      this.save(fallback);
      return {
        data: fallback,
        recovered: true,
        migrated: false,
        notice: 'Stored workspace data was corrupted or invalid and has been safely reset to sample data.',
      };
    }
  },

  save(state: AppData): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, version: STORAGE_VERSION }));
    } catch (err) {
      console.error('Failed to persist state to LocalStorage:', err);
    }
  },

  resetToSample(): AppData {
    const seeded = buildSeededData();
    this.save(seeded);
    return seeded;
  },

  clearToEmpty(current: AppData): AppData {
    const emptied = buildEmptyData(current.auth.currentUser, current.auth.users);
    emptied.settings = current.settings;
    this.save(emptied);
    return emptied;
  },
};
