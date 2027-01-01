import { AppData, UserProfile, WorkoutPlans } from '../types';
import { STORAGE_VERSION, WEEKDAYS } from '../lib/constants';

export function buildEmptyData(currentUser: UserProfile | null = null, users: UserProfile[] = []): AppData {
  return {
    version: STORAGE_VERSION,
    auth: {
      isAuthenticated: Boolean(currentUser),
      currentUser,
      users,
    },
    settings: {
      theme: 'light',
      defaultPageSize: 8,
    },
    // Blank until the saved plan arrives from the server.
    workoutPlans: Object.fromEntries(
      WEEKDAYS.map((day) => [day, { focus: '', exercises: [] }])
    ) as unknown as WorkoutPlans,
    workoutSessions: {},
    tasks: [],
    taskEvents: [],
    otakuCategories: [
      { id: 'cat_favorites', name: 'Favorites' },
      { id: 'cat_watchlist', name: 'Watchlist' },
    ],
    otakuItems: [],
    goals: [],
    goalProgressHistory: [],
  };
}