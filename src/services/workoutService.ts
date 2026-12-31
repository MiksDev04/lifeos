import {
  AppData,
  Exercise,
  PerformedExercise,
  Weekday,
  WorkoutDayPlan,
  WorkoutSession,
  WorkoutSessionStatus,
} from '../types';
import { WEEKDAYS } from '../lib/constants';
import { getWeekdayName } from '../utils/dateUtils';
import { generateId } from '../utils/idUtils';

function ensureSession(
  existing: WorkoutSession | undefined,
  dateStr: string,
  dayPlan: WorkoutDayPlan
): WorkoutSession {
  if (existing) {
    return {
      ...existing,
      plannedSnapshot: existing.plannedSnapshot.map((e) => ({ ...e })),
      actualExercises: existing.actualExercises.map((e) => ({ ...e })),
      editAudit: [...(existing.editAudit || [])],
    };
  }
  return {
    date: dateStr,
    dayName: getWeekdayName(dateStr, WEEKDAYS),
    focus: dayPlan.focus,
    status: 'in_progress',
    plannedSnapshot: dayPlan.exercises.map((e) => ({ ...e })),
    actualExercises: dayPlan.exercises.map((e) => ({ ...e, completed: false })),
    completedAt: null,
    notes: '',
    editAudit: [],
  };
}

export const workoutService = {
  // ---- Recurring Weekly Template Mutations (NEVER touch historical sessions) ----
  updateTemplateFocus(prev: AppData, dayName: Weekday, focus: string): AppData {
    const plan = prev.workoutPlans[dayName];
    return {
      ...prev,
      workoutPlans: {
        ...prev.workoutPlans,
        [dayName]: { ...plan, focus: focus.trim() },
      },
    };
  },

  saveTemplateExercise(
    prev: AppData,
    dayName: Weekday,
    editingId: string | null,
    fields: Omit<Exercise, 'id'>
  ): AppData {
    const plan = prev.workoutPlans[dayName];
    const nextExercises = editingId
      ? plan.exercises.map((e) => (e.id === editingId ? { ...e, ...fields } : e))
      : [...plan.exercises, { id: generateId('ex'), ...fields }];
    return {
      ...prev,
      workoutPlans: {
        ...prev.workoutPlans,
        [dayName]: { ...plan, exercises: nextExercises },
      },
    };
  },

  deleteTemplateExercise(prev: AppData, dayName: Weekday, exerciseId: string): AppData {
    const plan = prev.workoutPlans[dayName];
    return {
      ...prev,
      workoutPlans: {
        ...prev.workoutPlans,
        [dayName]: { ...plan, exercises: plan.exercises.filter((e) => e.id !== exerciseId) },
      },
    };
  },

  moveTemplateExercise(prev: AppData, dayName: Weekday, exerciseId: string, direction: -1 | 1): AppData {
    const plan = prev.workoutPlans[dayName];
    const idx = plan.exercises.findIndex((e) => e.id === exerciseId);
    const target = idx + direction;
    if (idx < 0 || target < 0 || target >= plan.exercises.length) return prev;
    const next = [...plan.exercises];
    [next[idx], next[target]] = [next[target], next[idx]];
    return {
      ...prev,
      workoutPlans: {
        ...prev.workoutPlans,
        [dayName]: { ...plan, exercises: next },
      },
    };
  },

  // ---- Specific Date Session Mutations (NEVER touch recurring weekday templates) ----
  updateSessionFocus(prev: AppData, dateStr: string, dayPlan: WorkoutDayPlan, focus: string): AppData {
    const session = ensureSession(prev.workoutSessions[dateStr], dateStr, dayPlan);
    return {
      ...prev,
      workoutSessions: {
        ...prev.workoutSessions,
        [dateStr]: { ...session, focus: focus.trim() },
      },
    };
  },

  saveSessionExercise(
    prev: AppData,
    dateStr: string,
    dayPlan: WorkoutDayPlan,
    editingId: string | null,
    fields: Omit<Exercise, 'id'>
  ): AppData {
    const session = ensureSession(prev.workoutSessions[dateStr], dateStr, dayPlan);
    const actualExercises: PerformedExercise[] = editingId
      ? session.actualExercises.map((e) => (e.id === editingId ? { ...e, ...fields } : e))
      : [...session.actualExercises, { id: generateId('ex_act'), ...fields, completed: false }];
    return {
      ...prev,
      workoutSessions: {
        ...prev.workoutSessions,
        [dateStr]: { ...session, actualExercises },
      },
    };
  },

  deleteSessionExercise(prev: AppData, dateStr: string, dayPlan: WorkoutDayPlan, exerciseId: string): AppData {
    const session = ensureSession(prev.workoutSessions[dateStr], dateStr, dayPlan);
    return {
      ...prev,
      workoutSessions: {
        ...prev.workoutSessions,
        [dateStr]: {
          ...session,
          actualExercises: session.actualExercises.filter((e) => e.id !== exerciseId),
        },
      },
    };
  },

  moveSessionExercise(
    prev: AppData,
    dateStr: string,
    dayPlan: WorkoutDayPlan,
    exerciseId: string,
    direction: -1 | 1
  ): AppData {
    const session = ensureSession(prev.workoutSessions[dateStr], dateStr, dayPlan);
    const idx = session.actualExercises.findIndex((e) => e.id === exerciseId);
    const target = idx + direction;
    if (idx < 0 || target < 0 || target >= session.actualExercises.length) return prev;
    const next = [...session.actualExercises];
    [next[idx], next[target]] = [next[target], next[idx]];
    return {
      ...prev,
      workoutSessions: {
        ...prev.workoutSessions,
        [dateStr]: { ...session, actualExercises: next },
      },
    };
  },

  toggleSessionExercise(prev: AppData, dateStr: string, dayPlan: WorkoutDayPlan, exerciseId: string): AppData {
    const session = ensureSession(prev.workoutSessions[dateStr], dateStr, dayPlan);
    const actualExercises = session.actualExercises.map((e) =>
      e.id === exerciseId ? { ...e, completed: !e.completed } : e
    );
    return {
      ...prev,
      workoutSessions: {
        ...prev.workoutSessions,
        [dateStr]: { ...session, actualExercises },
      },
    };
  },

  setSessionStatus(
    prev: AppData,
    dateStr: string,
    dayPlan: WorkoutDayPlan,
    status: WorkoutSessionStatus,
    notes?: string
  ): AppData {
    const session = ensureSession(prev.workoutSessions[dateStr], dateStr, dayPlan);
    const actualExercises =
      status === 'completed' && session.actualExercises.every((e) => !e.completed)
        ? session.actualExercises.map((e) => ({ ...e, completed: true }))
        : session.actualExercises;
    return {
      ...prev,
      workoutSessions: {
        ...prev.workoutSessions,
        [dateStr]: {
          ...session,
          status,
          actualExercises,
          notes: notes !== undefined ? notes : session.notes,
          completedAt: status === 'completed' ? new Date().toISOString() : null,
        },
      },
    };
  },

  /** Explicit read-only unlock edit with full audit trail; plannedSnapshot stays immutable. */
  saveHistoricalAuditEdit(
    prev: AppData,
    dateStr: string,
    auditReason: string,
    updatedNotes: string,
    updatedActualExercises: PerformedExercise[]
  ): AppData {
    const existing = prev.workoutSessions[dateStr];
    if (!existing) return prev;
    const prevDone = existing.actualExercises.filter((e) => e.completed).length;
    const nextDone = updatedActualExercises.filter((e) => e.completed).length;
    const summaryParts: string[] = [];
    if (updatedNotes !== existing.notes) summaryParts.push('Updated session notes');
    if (prevDone !== nextDone || JSON.stringify(existing.actualExercises) !== JSON.stringify(updatedActualExercises)) {
      summaryParts.push(`Adjusted performed exercises (${prevDone} → ${nextDone} completed)`);
    }
    const auditEntry = {
      editedAt: new Date().toISOString(),
      note: auditReason.trim(),
      changesSummary: summaryParts.join(' • ') || 'Reviewed record',
    };
    return {
      ...prev,
      workoutSessions: {
        ...prev.workoutSessions,
        [dateStr]: {
          ...existing,
          notes: updatedNotes.trim(),
          actualExercises: updatedActualExercises.map((e) => ({ ...e })),
          editAudit: [...(existing.editAudit || []), auditEntry],
        },
      },
    };
  },
};
