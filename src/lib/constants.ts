import {
  LayoutDashboard,
  Dumbbell,
  CheckSquare,
  Library,
  Target,
  User,
  Settings,
  type LucideIcon,
} from 'lucide-react';
import { OtakuStatus, Weekday } from '../types';

export const STORAGE_KEY = 'plo_app_data_v1';
export const STORAGE_VERSION = 2;

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

export const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

export const WEEKDAYS: readonly Weekday[] = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
];

export const WEEKDAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const TASK_CATEGORIES = [
  'Work', 'Personal', 'Health', 'Finance', 'Learning', 'Errands',
] as const;

export const GOAL_CATEGORIES = [
  'Fitness', 'Career', 'Learning', 'Finance', 'Personal', 'Health',
] as const;

export const OTAKU_STATUSES: readonly OtakuStatus[] = [
  'Plan to Watch/Read',
  'Currently Watching/Reading',
  'Completed',
  'On Hold',
  'Dropped',
];

export const DEFAULT_OTAKU_TYPES = [
  'Anime',
  'Manga',
  'Manhwa',
  'Light Novel',
  'Movie',
  'Visual Novel',
] as const;

export interface CoverPalette {
  bg: string;
  accent: string;
  text: string;
}

export const COVER_PALETTES: readonly CoverPalette[] = [
  { bg: 'bg-blue-900', accent: 'bg-blue-600', text: 'text-blue-100' },
  { bg: 'bg-slate-800', accent: 'bg-blue-500', text: 'text-slate-100' },
  { bg: 'bg-emerald-900', accent: 'bg-emerald-600', text: 'text-emerald-100' },
  { bg: 'bg-amber-900', accent: 'bg-amber-600', text: 'text-amber-100' },
  { bg: 'bg-rose-900', accent: 'bg-rose-600', text: 'text-rose-100' },
  { bg: 'bg-indigo-900', accent: 'bg-blue-500', text: 'text-indigo-100' },
];

export interface NavItemConfig {
  path: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: readonly NavItemConfig[] = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/workouts', label: 'Workouts', icon: Dumbbell },
  { path: '/tasks', label: 'Tasks', icon: CheckSquare },
  { path: '/otaku', label: 'Otaku Collection', icon: Library },
  { path: '/goals', label: 'Goals', icon: Target },
];

export const SECONDARY_NAV: readonly NavItemConfig[] = [
  { path: '/profile', label: 'Profile', icon: User },
  { path: '/settings', label: 'Settings', icon: Settings },
];
