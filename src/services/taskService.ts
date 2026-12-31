import { TaskItem, AppData, TaskPriority, TaskStatus } from '../types';
import { change } from './sync';

export interface TaskFields {
  title: string;
  description: string;
  dueDate: string;
  priority: TaskPriority;
  category: string;
  status: TaskStatus;
}

const patch = (id: string, body: object) => change('tasks', `/tasks/${id}`, 'PATCH', body);

export const taskService = {
  saveTask: (_prev: AppData, editing: TaskItem | null, fields: TaskFields) =>
    editing ? patch(editing.id, fields) : change('tasks', '/tasks', 'POST', fields),
  togglePin: (prev: AppData, id: string) => patch(id, { pinned: !prev.tasks.find((t) => t.id === id)?.pinned }),
  transitionStatus: (_prev: AppData, id: string, status: TaskStatus) => patch(id, { status, archived: false }),
  archiveTask: (_prev: AppData, id: string) => patch(id, { archived: true }),
  restoreTask: (_prev: AppData, id: string) => patch(id, { archived: false }),
  permanentlyDelete: (_prev: AppData, id: string) => change('tasks', `/tasks/${id}`, 'DELETE'),
};
