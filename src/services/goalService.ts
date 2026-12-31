import { AppData, GoalItem } from '../types';
import { toDateStr } from '../utils/dateUtils';
import { change } from './sync';

export interface GoalFields {
  title: string;
  description: string;
  category: string;
  targetDate: string;
}

export function isGoalOverdue(goal: GoalItem, todayStr: string = toDateStr()): boolean {
  return goal.status === 'active' && Boolean(goal.targetDate) && goal.targetDate < todayStr;
}

const send = (path: string, method: string, body?: unknown) => change('goals', `/goals${path}`, method, body);
const act = (id: string, action: 'archive' | 'restore' | 'reopen') => send(`/${id}/actions`, 'POST', { action });
const ms = (goalId: string, id: string) => `/${goalId}/milestones/${id}`;

export const goalService = {
  saveGoal: (_prev: AppData, id: string | null, fields: GoalFields) =>
    id ? send(`/${id}`, 'PATCH', fields) : send('', 'POST', fields),
  updateProgress: (_prev: AppData, id: string, progress: number, note: string) =>
    send(`/${id}/progress`, 'PUT', { progress, note }),
  addMilestone: (_prev: AppData, id: string, title: string) => send(`/${id}/milestones`, 'POST', { title }),
  editMilestone: (_prev: AppData, goalId: string, id: string, title: string) => send(ms(goalId, id), 'PATCH', { title }),
  deleteMilestone: (_prev: AppData, goalId: string, id: string) => send(ms(goalId, id), 'DELETE'),
  toggleMilestone: (prev: AppData, goalId: string, id: string) => {
    const current = prev.goals.find((g) => g.id === goalId)?.milestones.find((m) => m.id === id);
    return send(ms(goalId, id), 'PATCH', { completed: !current?.completed });
  },
  reopenGoal: (_prev: AppData, id: string) => act(id, 'reopen'),
  archiveGoal: (_prev: AppData, id: string) => act(id, 'archive'),
  restoreGoal: (_prev: AppData, id: string) => act(id, 'restore'),
  deleteGoal: (_prev: AppData, id: string) => send(`/${id}`, 'DELETE'),
};
