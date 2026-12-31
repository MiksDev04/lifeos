export type ThemeMode = 'light' | 'dark';

export type Weekday =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  currentUser: UserProfile | null;
  /** Mock user profiles ONLY — raw passwords are never stored. */
  users: UserProfile[];
}

export interface AppSettings {
  theme: ThemeMode;
  defaultPageSize: number;
}

export interface Exercise {
  id: string;
  name: string;
  sets: number;
  reps: string;
  weight: string;
  duration: string;
  notes: string;
}

export interface PerformedExercise extends Exercise {
  completed: boolean;
}

export interface WorkoutDayPlan {
  focus: string;
  exercises: Exercise[];
}

export type WorkoutPlans = Record<Weekday, WorkoutDayPlan>;

export type WorkoutSessionStatus = 'in_progress' | 'completed' | 'rest' | 'skipped';

export interface WorkoutAuditEntry {
  editedAt: string;
  note: string;
  changesSummary?: string;
}

export interface WorkoutSession {
  date: string; // YYYY-MM-DD (local calendar)
  dayName: Weekday;
  focus: string;
  status: WorkoutSessionStatus;
  plannedSnapshot: Exercise[];
  actualExercises: PerformedExercise[];
  completedAt: string | null;
  notes: string;
  editAudit: WorkoutAuditEntry[];
}

export type TaskPriority = 'High' | 'Medium' | 'Low';
export type TaskStatus = 'Pending' | 'In Progress' | 'Completed';

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  dueDate: string; // YYYY-MM-DD
  priority: TaskPriority;
  category: string;
  status: TaskStatus;
  pinned: boolean;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export type TaskEventType =
  | 'created'
  | 'updated'
  | 'status_changed'
  | 'completed'
  | 'reopened'
  | 'pinned'
  | 'unpinned'
  | 'archived'
  | 'restored';

export interface TaskEvent {
  id: string;
  taskId: string;
  taskTitle: string;
  type: TaskEventType;
  note: string;
  timestamp: string;
}

export type OtakuStatus =
  | 'Plan to Watch/Read'
  | 'Currently Watching/Reading'
  | 'Completed'
  | 'On Hold'
  | 'Dropped';

export interface OtakuCategory {
  id: string;
  name: string;
}

export interface OtakuItem {
  id: string;
  title: string;
  categoryId: string;
  type: string; // Supports custom types freely
  status: OtakuStatus;
  rating: number | null;
  notes: string;
  coverUrl: string;
  paletteIdx: number;
  updatedAt: string;
}

export type GoalStatus = 'active' | 'completed' | 'archived';

export interface GoalMilestone {
  id: string;
  title: string;
  completed: boolean;
  completedAt: string | null;
}

export interface GoalItem {
  id: string;
  title: string;
  description: string;
  category: string;
  targetDate: string; // YYYY-MM-DD
  progress: number; // 0..100
  status: GoalStatus;
  milestones: GoalMilestone[];
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export type GoalHistoryEventType =
  | 'created'
  | 'progress'
  | 'milestone'
  | 'completed'
  | 'reopened'
  | 'archived'
  | 'restored';

export interface GoalProgressEntry {
  id: string;
  goalId: string;
  goalTitleSnapshot: string;
  previousProgress: number;
  newProgress: number;
  note: string;
  eventType: GoalHistoryEventType;
  timestamp: string;
}

export interface AppData {
  version: number;
  auth: AuthState;
  settings: AppSettings;
  workoutPlans: WorkoutPlans;
  workoutSessions: Record<string, WorkoutSession>;
  tasks: TaskItem[];
  taskEvents: TaskEvent[];
  otakuCategories: OtakuCategory[];
  otakuItems: OtakuItem[];
  goals: GoalItem[];
  goalProgressHistory: GoalProgressEntry[];
}

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  message: string;
  type: ToastType;
}

export interface StorageLoadResult {
  data: AppData;
  recovered: boolean;
  migrated: boolean;
  notice?: string;
}
