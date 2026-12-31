import { AppData, GoalItem, GoalProgressEntry, GoalStatus } from '../types';
import { toDateStr } from '../utils/dateUtils';
import { generateId } from '../utils/idUtils';

export interface GoalFields {
  title: string;
  description: string;
  category: string;
  targetDate: string;
}

export function isGoalOverdue(goal: GoalItem, todayStr: string = toDateStr()): boolean {
  return goal.status === 'active' && Boolean(goal.targetDate) && goal.targetDate < todayStr;
}

function appendHistory(
  entries: GoalProgressEntry[],
  goalId: string,
  goalTitleSnapshot: string,
  previousProgress: number,
  newProgress: number,
  note: string,
  eventType: GoalProgressEntry['eventType'],
  timestamp: string
): GoalProgressEntry[] {
  return [
    ...entries,
    {
      id: generateId('gph'),
      goalId,
      goalTitleSnapshot,
      previousProgress,
      newProgress,
      note,
      eventType,
      timestamp,
    },
  ];
}

export const goalService = {
  saveGoal(prev: AppData, editingId: string | null, fields: GoalFields): AppData {
    const nowIso = new Date().toISOString();
    if (editingId) {
      // Editing metadata MUST NOT erase previous progress or completion history
      return {
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === editingId ? { ...g, ...fields, updatedAt: nowIso } : g
        ),
      };
    }
    const newGoal: GoalItem = {
      id: generateId('gol'),
      ...fields,
      progress: 0,
      status: 'active',
      milestones: [],
      createdAt: nowIso,
      updatedAt: nowIso,
      completedAt: null,
    };
    return {
      ...prev,
      goals: [newGoal, ...prev.goals],
      goalProgressHistory: appendHistory(
        prev.goalProgressHistory,
        newGoal.id,
        newGoal.title,
        0,
        0,
        'Goal created.',
        'created',
        nowIso
      ),
    };
  },

  updateProgress(prev: AppData, goalId: string, rawProgress: number, noteRaw: string): AppData {
    const goal = prev.goals.find((g) => g.id === goalId);
    if (!goal) return prev;
    const nowIso = new Date().toISOString();
    const nextProgress = Math.max(0, Math.min(100, Math.round(rawProgress)));
    const wasCompleted = goal.status === 'completed';
    const nextStatus: GoalStatus =
      nextProgress >= 100
        ? 'completed'
        : goal.status === 'archived'
        ? 'archived'
        : 'active';
    const eventType: GoalProgressEntry['eventType'] =
      nextProgress >= 100 && !wasCompleted
        ? 'completed'
        : wasCompleted && nextProgress < 100
        ? 'reopened'
        : 'progress';
    const note =
      noteRaw.trim() ||
      (eventType === 'completed'
        ? 'Reached 100% — goal completed!'
        : eventType === 'reopened'
        ? `Progress updated to ${nextProgress}%, goal reopened.`
        : `Updated progress from ${goal.progress}% to ${nextProgress}%.`);

    return {
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              progress: nextProgress,
              status: nextStatus,
              completedAt: nextProgress >= 100 ? nowIso : g.completedAt,
              updatedAt: nowIso,
            }
          : g
      ),
      goalProgressHistory: appendHistory(
        prev.goalProgressHistory,
        goal.id,
        goal.title,
        goal.progress,
        nextProgress,
        note,
        eventType,
        nowIso
      ),
    };
  },

  addMilestone(prev: AppData, goalId: string, titleRaw: string): AppData {
    const goal = prev.goals.find((g) => g.id === goalId);
    if (!goal || !titleRaw.trim()) return prev;
    const nowIso = new Date().toISOString();
    const nextMilestones = [
      ...goal.milestones,
      { id: generateId('ms'), title: titleRaw.trim(), completed: false, completedAt: null },
    ];
    return {
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId ? { ...g, milestones: nextMilestones, updatedAt: nowIso } : g
      ),
    };
  },

  editMilestone(prev: AppData, goalId: string, milestoneId: string, titleRaw: string): AppData {
    if (!titleRaw.trim()) return prev;
    const nowIso = new Date().toISOString();
    return {
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              milestones: g.milestones.map((m) =>
                m.id === milestoneId ? { ...m, title: titleRaw.trim() } : m
              ),
              updatedAt: nowIso,
            }
          : g
      ),
    };
  },

  deleteMilestone(prev: AppData, goalId: string, milestoneId: string): AppData {
    const nowIso = new Date().toISOString();
    return {
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? { ...g, milestones: g.milestones.filter((m) => m.id !== milestoneId), updatedAt: nowIso }
          : g
      ),
    };
  },

  toggleMilestone(prev: AppData, goalId: string, milestoneId: string): AppData {
    const goal = prev.goals.find((g) => g.id === goalId);
    if (!goal) return prev;
    const targetMs = goal.milestones.find((m) => m.id === milestoneId);
    if (!targetMs) return prev;
    const nowIso = new Date().toISOString();
    const nextCompleted = !targetMs.completed;
    const nextMilestones = goal.milestones.map((m) =>
      m.id === milestoneId
        ? { ...m, completed: nextCompleted, completedAt: nextCompleted ? nowIso : null }
        : m
    );
    const doneCount = nextMilestones.filter((m) => m.completed).length;
    const nextProgress = Math.round((doneCount / nextMilestones.length) * 100);
    const wasCompleted = goal.status === 'completed';
    const nextStatus: GoalStatus =
      nextProgress >= 100 ? 'completed' : goal.status === 'archived' ? 'archived' : 'active';
    const eventType: GoalProgressEntry['eventType'] =
      nextProgress >= 100 && !wasCompleted
        ? 'completed'
        : wasCompleted && nextProgress < 100
        ? 'reopened'
        : 'milestone';
    const note = nextCompleted
      ? `Completed milestone: ${targetMs.title}`
      : `Unchecked milestone: ${targetMs.title}`;

    return {
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              milestones: nextMilestones,
              progress: nextProgress,
              status: nextStatus,
              completedAt: nextProgress >= 100 ? nowIso : g.completedAt,
              updatedAt: nowIso,
            }
          : g
      ),
      goalProgressHistory: appendHistory(
        prev.goalProgressHistory,
        goal.id,
        goal.title,
        goal.progress,
        nextProgress,
        note,
        eventType,
        nowIso
      ),
    };
  },

  reopenGoal(prev: AppData, goalId: string): AppData {
    const goal = prev.goals.find((g) => g.id === goalId);
    if (!goal) return prev;
    const nowIso = new Date().toISOString();
    return {
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId ? { ...g, status: 'active', updatedAt: nowIso } : g
      ),
      goalProgressHistory: appendHistory(
        prev.goalProgressHistory,
        goal.id,
        goal.title,
        goal.progress,
        goal.progress,
        'Goal reopened to Active (previous completion preserved).',
        'reopened',
        nowIso
      ),
    };
  },

  archiveGoal(prev: AppData, goalId: string): AppData {
    const goal = prev.goals.find((g) => g.id === goalId);
    if (!goal) return prev;
    const nowIso = new Date().toISOString();
    return {
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId ? { ...g, status: 'archived', updatedAt: nowIso } : g
      ),
      goalProgressHistory: appendHistory(
        prev.goalProgressHistory,
        goal.id,
        goal.title,
        goal.progress,
        goal.progress,
        'Goal moved to archive.',
        'archived',
        nowIso
      ),
    };
  },

  restoreGoal(prev: AppData, goalId: string): AppData {
    const goal = prev.goals.find((g) => g.id === goalId);
    if (!goal) return prev;
    const nowIso = new Date().toISOString();
    return {
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId ? { ...g, status: 'active', updatedAt: nowIso } : g
      ),
      goalProgressHistory: appendHistory(
        prev.goalProgressHistory,
        goal.id,
        goal.title,
        goal.progress,
        goal.progress,
        'Goal restored from archive.',
        'restored',
        nowIso
      ),
    };
  },

  deleteGoal(prev: AppData, goalId: string): AppData {
    return {
      ...prev,
      goals: prev.goals.filter((g) => g.id !== goalId),
      goalProgressHistory: prev.goalProgressHistory.filter((h) => h.goalId !== goalId),
    };
  },
};
