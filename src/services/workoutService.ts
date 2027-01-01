import { AppData, Exercise, PerformedExercise, Weekday, WorkoutDayPlan, WorkoutSession, WorkoutSessionStatus } from '../types';
import { getWeekdayName, toDateStr } from '../utils/dateUtils';
import { WEEKDAYS } from '../lib/constants';
import { putPlan, putSession } from './sync';

type Fields = Omit<Exercise, 'id'>;

/** The exercises shown for a date: its saved session, or a fresh copy of the template. */
const performed = (prev: AppData, date: string, plan: WorkoutDayPlan): PerformedExercise[] =>
  prev.workoutSessions[date]?.actualExercises ?? plan.exercises.map((e) => ({ ...e, completed: false }));

/** The server requires a reason to change a recorded past day, and keeps it in the audit trail. */
const editSession = (prev: AppData, date: string, body: object) => {
  const s = prev.workoutSessions[date];
  const locked = s && s.status !== 'in_progress' && date < toDateStr();
  return putSession(date, { ...(locked && { auditReason: 'Edited in weekly planner' }), ...body });
};

const save = <T extends { id: string }>(list: T[], id: string | null, fields: Fields, extra: object) =>
  id ? list.map((e) => (e.id === id ? { ...e, ...fields } : e)) : [...list, { ...fields, ...extra }];

const move = <T extends { id: string }>(list: T[], id: string, direction: -1 | 1) => {
  const from = list.findIndex((e) => e.id === id), to = from + direction;
  const next = [...list];
  if (from >= 0 && to >= 0 && to < list.length) [next[from], next[to]] = [next[to], next[from]];
  return next;
};

const template = (prev: AppData, day: Weekday, edit: (list: Exercise[]) => object[]) => {
  const plan = prev.workoutPlans[day];
  return putPlan(day, { ...plan, exercises: edit(plan.exercises) as Exercise[] });
};

export const workoutService = {
  updateTemplateFocus: (prev: AppData, day: Weekday, focus: string) =>
    putPlan(day, { ...prev.workoutPlans[day], focus }),
  saveTemplateExercise: (prev: AppData, day: Weekday, id: string | null, fields: Fields) =>
    template(prev, day, (list) => save(list, id, fields, {})),
  deleteTemplateExercise: (prev: AppData, day: Weekday, id: string) =>
    template(prev, day, (list) => list.filter((e) => e.id !== id)),
  moveTemplateExercise: (prev: AppData, day: Weekday, id: string, direction: -1 | 1) =>
    template(prev, day, (list) => move(list, id, direction)),

  updateSessionFocus: (prev: AppData, date: string, _plan: WorkoutDayPlan, focus: string) =>
    editSession(prev, date, { focus }),
  saveSessionExercise: (prev: AppData, date: string, plan: WorkoutDayPlan, id: string | null, fields: Fields) =>
    editSession(prev, date, { actualExercises: save(performed(prev, date, plan), id, fields, { completed: false }) }),
  deleteSessionExercise: (prev: AppData, date: string, plan: WorkoutDayPlan, id: string) =>
    editSession(prev, date, { actualExercises: performed(prev, date, plan).filter((e) => e.id !== id) }),
  moveSessionExercise: (prev: AppData, date: string, plan: WorkoutDayPlan, id: string, direction: -1 | 1) =>
    editSession(prev, date, { actualExercises: move(performed(prev, date, plan), id, direction) }),
  /** Sets an explicit value (not a flip), so it is safe to apply on screen first and save afterwards. */
  setExerciseCompleted: (prev: AppData, date: string, plan: WorkoutDayPlan, id: string, completed: boolean) => {
    const actualExercises = performed(prev, date, plan).map((e) => (e.id === id ? { ...e, completed } : e));
    const session: WorkoutSession = prev.workoutSessions[date] ?? {
      date, dayName: getWeekdayName(date, WEEKDAYS), focus: plan.focus, status: 'in_progress', plannedSnapshot: plan.exercises,
      actualExercises, completedAt: null, notes: '', editAudit: [],
    };
    return {
      optimistic: (data: AppData): AppData => ({
        ...data,
        workoutSessions: { ...data.workoutSessions, [date]: { ...session, actualExercises } },
      }),
      send: editSession(prev, date, { actualExercises }),
    };
  },
  setSessionStatus: (prev: AppData, date: string, _plan: WorkoutDayPlan, status: WorkoutSessionStatus, notes?: string) =>
    editSession(prev, date, { status, notes }),
  saveHistoricalAuditEdit: (_prev: AppData, date: string, auditReason: string, notes: string, actualExercises: PerformedExercise[]) =>
    putSession(date, { auditReason, notes, actualExercises }),
};