import { AppData, WorkoutSession } from '../types';
import { MONTHS_SHORT } from '../lib/constants';
import {
  getMondayOfWeek,
  getMondaysInMonth,
  getWeekDates,
  getYearFromDateStr,
  getMonthFromDateStr,
  matchesYearMonth,
  toDateStr,
} from '../utils/dateUtils';
import { isGoalOverdue } from './goalService';

export interface WeeklyWorkoutSummary {
  completed: number;
  rest: number;
  skipped: number;
  inProgress: number;
  unrecorded: number;
  totalExercisesDone: number;
  recordedWorkouts: number;
  /** Completion % strictly across recorded workout days (completed / (completed + skipped)). Excludes rest & unrecorded days. */
  completionRate: number;
}

export function computeWeeklyWorkoutSummary(
  mondayStr: string,
  sessions: Record<string, WorkoutSession>
): WeeklyWorkoutSummary {
  const dates = getWeekDates(mondayStr);
  let completed = 0;
  let rest = 0;
  let skipped = 0;
  let inProgress = 0;
  let unrecorded = 0;
  let totalExercisesDone = 0;

  for (const d of dates) {
    const s = sessions[d];
    if (!s) {
      unrecorded++;
      continue;
    }
    if (s.status === 'completed') {
      completed++;
      totalExercisesDone += (s.actualExercises || []).filter((e) => e.completed).length;
    } else if (s.status === 'rest') {
      rest++;
    } else if (s.status === 'skipped') {
      skipped++;
    } else {
      inProgress++;
      totalExercisesDone += (s.actualExercises || []).filter((e) => e.completed).length;
    }
  }

  const recordedWorkouts = completed + skipped;
  const completionRate = recordedWorkouts > 0 ? Math.round((completed / recordedWorkouts) * 100) : 0;

  return {
    completed,
    rest,
    skipped,
    inProgress,
    unrecorded,
    totalExercisesDone,
    recordedWorkouts,
    completionRate,
  };
}

export function getPeriodWorkoutSummary(
  sessions: Record<string, WorkoutSession>,
  year: number,
  month: number
): WeeklyWorkoutSummary {
  let completed = 0;
  let rest = 0;
  let skipped = 0;
  let inProgress = 0;
  let totalExercisesDone = 0;

  for (const s of Object.values(sessions)) {
    if (!matchesYearMonth(s.date, year, month)) continue;
    if (s.status === 'completed') {
      completed++;
      totalExercisesDone += (s.actualExercises || []).filter((e) => e.completed).length;
    } else if (s.status === 'rest') {
      rest++;
    } else if (s.status === 'skipped') {
      skipped++;
    } else {
      inProgress++;
      totalExercisesDone += (s.actualExercises || []).filter((e) => e.completed).length;
    }
  }

  const recordedWorkouts = completed + skipped;
  return {
    completed,
    rest,
    skipped,
    inProgress,
    unrecorded: 0,
    totalExercisesDone,
    recordedWorkouts,
    completionRate: recordedWorkouts > 0 ? Math.round((completed / recordedWorkouts) * 100) : 0,
  };
}

export function getWorkoutWeeksForPeriod(
  sessions: Record<string, WorkoutSession>,
  year: number,
  month: number
): string[] {
  const mondaySet = new Set<string>();
  if (month > 0 && year > 0) {
    for (const m of getMondaysInMonth(year, month)) {
      mondaySet.add(m);
    }
  } else {
    for (const s of Object.values(sessions)) {
      if (year === 0 || getYearFromDateStr(s.date) === year) {
        mondaySet.add(getMondayOfWeek(s.date));
      }
    }
  }
  return Array.from(mondaySet).sort((a, b) => b.localeCompare(a));
}

export function getAvailableYears(data: AppData): number[] {
  const currentYear = new Date().getFullYear();
  const years = new Set<number>([currentYear - 1, currentYear, currentYear + 1]);
  for (const s of Object.values(data.workoutSessions)) {
    const y = getYearFromDateStr(s.date);
    if (y > 2000) years.add(y);
  }
  for (const t of data.tasks) {
    const y1 = getYearFromDateStr(t.dueDate);
    const y2 = getYearFromDateStr(t.completedAt);
    if (y1 > 2000) years.add(y1);
    if (y2 > 2000) years.add(y2);
  }
  for (const g of data.goals) {
    const y1 = getYearFromDateStr(g.targetDate);
    const y2 = getYearFromDateStr(g.completedAt);
    if (y1 > 2000) years.add(y1);
    if (y2 > 2000) years.add(y2);
  }
  return Array.from(years).sort((a, b) => b - a);
}

export interface DashboardActivityItem {
  id: string;
  title: string;
  subtitle: string;
  timestamp: string;
  kind: 'workout' | 'task' | 'goal';
}

export interface UpcomingItem {
  id: string;
  title: string;
  meta: string;
  date: string;
  kind: 'Task' | 'Goal';
  overdue: boolean;
}

export function getDashboardMetrics(data: AppData, selectedYear: number, selectedMonth: number) {
  const todayStr = toDateStr();
  const sessionsInPeriod = Object.values(data.workoutSessions).filter((s) =>
    matchesYearMonth(s.date, selectedYear, selectedMonth)
  );
  const completedWorkouts = sessionsInPeriod.filter((s) => s.status === 'completed').length;

  const pendingTasks = data.tasks.filter((t) => !t.archived && t.status !== 'Completed').length;
  const completedTasksInPeriod = data.tasks.filter(
    (t) => t.completedAt && matchesYearMonth(t.completedAt, selectedYear, selectedMonth)
  ).length;

  const activeGoals = data.goals.filter((g) => g.status === 'active');
  const overdueGoalsCount = activeGoals.filter((g) => isGoalOverdue(g, todayStr)).length;
  const otakuTotal = data.otakuItems.length;
  const otakuCompleted = data.otakuItems.filter((i) => i.status === 'Completed').length;

  // Build chart data points (monthly across year OR weekly buckets across month)
  const chartData: Array<{ label: string; Completed: number; Rest: number; Skipped: number; Tasks: number }> = [];
  if (selectedMonth === 0) {
    for (let m = 1; m <= 12; m++) {
      const mSessions = sessionsInPeriod.filter((s) => getMonthFromDateStr(s.date) === m);
      const mTasks = data.tasks.filter(
        (t) => t.completedAt && matchesYearMonth(t.completedAt, selectedYear, m)
      ).length;
      chartData.push({
        label: MONTHS_SHORT[m - 1],
        Completed: mSessions.filter((s) => s.status === 'completed').length,
        Rest: mSessions.filter((s) => s.status === 'rest').length,
        Skipped: mSessions.filter((s) => s.status === 'skipped').length,
        Tasks: mTasks,
      });
    }
  } else {
    const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
    const buckets = [
      { label: 'Wk 1', start: 1, end: 7 },
      { label: 'Wk 2', start: 8, end: 14 },
      { label: 'Wk 3', start: 15, end: 21 },
      { label: 'Wk 4+', start: 22, end: daysInMonth },
    ];
    for (const b of buckets) {
      const bSessions = sessionsInPeriod.filter((s) => {
        const day = Number(s.date.slice(8, 10));
        return day >= b.start && day <= b.end;
      });
      const bTasks = data.tasks.filter((t) => {
        if (!t.completedAt || !matchesYearMonth(t.completedAt, selectedYear, selectedMonth)) return false;
        const day = Number(t.completedAt.slice(8, 10));
        return day >= b.start && day <= b.end;
      }).length;
      chartData.push({
        label: b.label,
        Completed: bSessions.filter((s) => s.status === 'completed').length,
        Rest: bSessions.filter((s) => s.status === 'rest').length,
        Skipped: bSessions.filter((s) => s.status === 'skipped').length,
        Tasks: bTasks,
      });
    }
  }

  // Independent empty checks so one populated chart never leaves the other blank!
  const hasWorkoutChartData = chartData.some((d) => d.Completed + d.Rest + d.Skipped > 0);
  const hasTaskChartData = chartData.some((d) => d.Tasks > 0);

  const upcomingItems: UpcomingItem[] = [
    ...data.tasks
      .filter((t) => !t.archived && t.status !== 'Completed')
      .map((t) => ({
        id: `task_${t.id}`,
        title: t.title,
        meta: `${t.category} • ${t.priority}`,
        date: t.dueDate,
        kind: 'Task' as const,
        overdue: t.dueDate < todayStr,
      })),
    ...activeGoals.map((g) => ({
      id: `goal_${g.id}`,
      title: g.title,
      meta: `${g.category} • ${g.progress}%`,
      date: g.targetDate,
      kind: 'Goal' as const,
      overdue: isGoalOverdue(g, todayStr),
    })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 6);

  const recentActivities: DashboardActivityItem[] = [
    ...data.taskEvents.map((ev) => ({
      id: ev.id,
      title: ev.taskTitle,
      subtitle: ev.note,
      timestamp: ev.timestamp,
      kind: 'task' as const,
    })),
    ...data.goalProgressHistory.map((gh) => ({
      id: gh.id,
      title: gh.goalTitleSnapshot,
      subtitle: `${gh.previousProgress}% → ${gh.newProgress}% • ${gh.note}`,
      timestamp: gh.timestamp,
      kind: 'goal' as const,
    })),
    ...Object.values(data.workoutSessions)
      .filter((s) => s.completedAt || s.status === 'rest' || s.status === 'skipped')
      .map((s) => ({
        id: `ws_${s.date}`,
        title: `${s.dayName}: ${s.focus}`,
        subtitle: `Workout marked ${s.status}`,
        timestamp: s.completedAt || `${s.date}T12:00:00.000Z`,
        kind: 'workout' as const,
      })),
  ]
    .filter((item) => matchesYearMonth(item.timestamp, selectedYear, selectedMonth))
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 7);

  return {
    completedWorkouts,
    pendingTasks,
    completedTasksInPeriod,
    activeGoals,
    overdueGoalsCount,
    otakuTotal,
    otakuCompleted,
    chartData,
    hasWorkoutChartData,
    hasTaskChartData,
    upcomingItems,
    recentActivities,
  };
}
