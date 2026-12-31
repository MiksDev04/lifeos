import { AppData, Weekday } from '../types';
import { api } from './apiClient';
import { toDateStr } from '../utils/dateUtils';

/** Applies what the server saved to the on-screen data. */
export type Patch = (data: AppData) => AppData;
/** One user action: talk to the API, then return how to update the screen. */
export type Mutation = () => Promise<Patch>;

async function fetchAll<T>(path: string): Promise<T[]> {
  const out: T[] = [];
  const join = path.includes('?') ? '&' : '?';
  for (let page = 1; ; page++) {
    const res = await api<{ data: T[]; meta: { total: number } }>(`${path}${join}pageSize=50&page=${page}`);
    out.push(...res.data);
    if (!res.data.length || out.length >= res.meta.total) return out;
  }
}
const merge = (part: Partial<AppData>): Patch => (data) => ({ ...data, ...part });

export const load = {
  async tasks() {
    const [open, archived, taskEvents] = await Promise.all([
      fetchAll<AppData['tasks'][number]>('/tasks?archived=false'),
      fetchAll<AppData['tasks'][number]>('/tasks?archived=true'),
      fetchAll<AppData['taskEvents'][number]>('/tasks/events'),
    ]);
    return merge({ tasks: [...open, ...archived], taskEvents });
  },
  async goals() {
    const [goals, goalProgressHistory] = await Promise.all([
      fetchAll<AppData['goals'][number]>('/goals'),
      fetchAll<AppData['goalProgressHistory'][number]>('/goals/history'),
    ]);
    return merge({ goals, goalProgressHistory });
  },
  async otaku() {
    const [otakuCategories, otakuItems] = await Promise.all([
      api<AppData['otakuCategories']>('/otaku/categories'),
      fetchAll<AppData['otakuItems'][number]>('/otaku/items'),
    ]);
    return merge({ otakuCategories, otakuItems });
  },
  async workouts() {
    // The API returns at most one year per request: load two years back through next year.
    const year = Number(toDateStr().slice(0, 4));
    const [workoutPlans, ...years] = await Promise.all([
      api<AppData['workoutPlans']>('/workouts/plan'),
      ...[year - 2, year - 1, year, year + 1].map((y) =>
        api<AppData['workoutSessions'][string][]>(`/workouts/sessions?from=${y}-01-01&to=${y}-12-31`)),
    ]);
    return merge({ workoutPlans, workoutSessions: Object.fromEntries(years.flat().map((s) => [s.date, s])) });
  },
};

/** Run a request, then reload that feature so ids, history and progress come from the server. */
export const change = (feature: keyof typeof load, path: string, method: string, body?: unknown): Mutation =>
  async () => {
    await api(path, method, body);
    return load[feature]();
  };

export const putPlan = (day: Weekday, plan: AppData['workoutPlans'][Weekday]): Mutation => async () => {
  const saved = await api<typeof plan>(`/workouts/plan/${day}`, 'PUT', { ...plan, focus: plan.focus || 'Training' });
  return (data) => ({ ...data, workoutPlans: { ...data.workoutPlans, [day]: saved } });
};

export const putSession = (date: string, body: object): Mutation => async () => {
  const saved = await api<AppData['workoutSessions'][string]>(`/workouts/sessions/${date}`, 'PUT', { ...body, today: toDateStr() });
  return (data) => ({ ...data, workoutSessions: { ...data.workoutSessions, [date]: saved } });
};
