import { AppData, TaskEvent, TaskEventType, TaskItem, TaskPriority, TaskStatus } from '../types';
import { generateId } from '../utils/idUtils';

function appendEvent(
  events: TaskEvent[],
  taskId: string,
  taskTitle: string,
  type: TaskEventType,
  note: string,
  timestamp: string
): TaskEvent[] {
  return [
    ...events,
    { id: generateId('tev'), taskId, taskTitle, type, note, timestamp },
  ];
}

export interface TaskFields {
  title: string;
  description: string;
  dueDate: string;
  priority: TaskPriority;
  category: string;
  status: TaskStatus;
}

export const taskService = {
  saveTask(prev: AppData, editing: TaskItem | null, fields: TaskFields): AppData {
    const nowIso = new Date().toISOString();
    if (editing) {
      const statusChanged = editing.status !== fields.status;
      let completedAt = editing.completedAt;
      let events = prev.taskEvents;

      if (statusChanged) {
        if (fields.status === 'Completed') {
          completedAt = nowIso;
          events = appendEvent(events, editing.id, fields.title, 'completed', 'Status updated to Completed.', nowIso);
        } else if (editing.status === 'Completed') {
          // Retain previous completion event in history and log reopening
          events = appendEvent(
            events,
            editing.id,
            fields.title,
            'reopened',
            `Reopened from Completed to ${fields.status}.`,
            nowIso
          );
        } else {
          events = appendEvent(
            events,
            editing.id,
            fields.title,
            'status_changed',
            `Moved from ${editing.status} to ${fields.status}.`,
            nowIso
          );
        }
      } else {
        events = appendEvent(events, editing.id, fields.title, 'updated', 'Updated task details.', nowIso);
      }

      const tasks = prev.tasks.map((t) =>
        t.id === editing.id ? { ...t, ...fields, completedAt, updatedAt: nowIso } : t
      );
      return { ...prev, tasks, taskEvents: events };
    }

    const newTask: TaskItem = {
      id: generateId('tsk'),
      ...fields,
      pinned: false,
      archived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
      completedAt: fields.status === 'Completed' ? nowIso : null,
    };
    let events = appendEvent(prev.taskEvents, newTask.id, newTask.title, 'created', 'Task created.', nowIso);
    if (fields.status === 'Completed') {
      events = appendEvent(events, newTask.id, newTask.title, 'completed', 'Marked as Completed on creation.', nowIso);
    }
    return {
      ...prev,
      tasks: [newTask, ...prev.tasks],
      taskEvents: events,
    };
  },

  togglePin(prev: AppData, taskId: string): AppData {
    const task = prev.tasks.find((t) => t.id === taskId);
    if (!task) return prev;
    const nowIso = new Date().toISOString();
    const nextPinned = !task.pinned;
    return {
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, pinned: nextPinned, updatedAt: nowIso } : t)),
      taskEvents: appendEvent(
        prev.taskEvents,
        task.id,
        task.title,
        nextPinned ? 'pinned' : 'unpinned',
        nextPinned ? 'Task pinned for priority.' : 'Task unpinned.',
        nowIso
      ),
    };
  },

  transitionStatus(prev: AppData, taskId: string, nextStatus: TaskStatus): AppData {
    const task = prev.tasks.find((t) => t.id === taskId);
    if (!task) return prev;
    const nowIso = new Date().toISOString();
    const wasCompleted = task.status === 'Completed';
    const isCompleting = nextStatus === 'Completed';
    const eventType: TaskEventType = isCompleting
      ? 'completed'
      : wasCompleted
      ? 'reopened'
      : 'status_changed';
    const note = isCompleting
      ? 'Marked as Completed.'
      : wasCompleted
      ? `Reopened to ${nextStatus}.`
      : `Moved from ${task.status} to ${nextStatus}.`;

    return {
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: nextStatus,
              archived: false,
              // Retain previous completedAt on reopen unless newly completed
              completedAt: isCompleting ? nowIso : t.completedAt,
              updatedAt: nowIso,
            }
          : t
      ),
      taskEvents: appendEvent(prev.taskEvents, task.id, task.title, eventType, note, nowIso),
    };
  },

  archiveTask(prev: AppData, taskId: string): AppData {
    const task = prev.tasks.find((t) => t.id === taskId);
    if (!task) return prev;
    const nowIso = new Date().toISOString();
    return {
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, archived: true, updatedAt: nowIso } : t)),
      taskEvents: appendEvent(prev.taskEvents, task.id, task.title, 'archived', 'Task archived.', nowIso),
    };
  },

  restoreTask(prev: AppData, taskId: string): AppData {
    const task = prev.tasks.find((t) => t.id === taskId);
    if (!task) return prev;
    const nowIso = new Date().toISOString();
    return {
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              archived: false,
              status: t.status === 'Completed' ? 'Pending' : t.status,
              updatedAt: nowIso,
            }
          : t
      ),
      taskEvents: appendEvent(
        prev.taskEvents,
        task.id,
        task.title,
        task.status === 'Completed' ? 'reopened' : 'restored',
        task.status === 'Completed' ? 'Restored & reopened to Pending.' : 'Restored from archive.',
        nowIso
      ),
    };
  },

  permanentlyDelete(prev: AppData, taskId: string): AppData {
    return {
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
      taskEvents: prev.taskEvents.filter((ev) => ev.taskId !== taskId),
    };
  },
};
