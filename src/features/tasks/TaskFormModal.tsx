import React, { useState, useEffect } from 'react';
import { TaskItem, TaskPriority, TaskStatus } from '../../types';
import { TASK_CATEGORIES } from '../../lib/constants';
import { taskSchema, mapZodErrors } from '../../lib/schemas';
import { type TaskFields } from '../../services/taskService';
import { toDateStr } from '../../utils/dateUtils';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormControls';

export interface TaskFormModalProps {
  isOpen: boolean;
  editing: TaskItem | null;
  onClose: () => void;
  onSave: (fields: TaskFields) => void;
}

export function TaskFormModal({ isOpen, editing, onClose, onSave }: TaskFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(toDateStr());
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [category, setCategory] = useState<string>('Personal');
  const [status, setStatus] = useState<TaskStatus>('Pending');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) return;
    setTitle(editing?.title ?? '');
    setDescription(editing?.description ?? '');
    setDueDate(editing?.dueDate ?? toDateStr());
    setPriority(editing?.priority ?? 'Medium');
    setCategory(editing?.category ?? 'Personal');
    setStatus(editing?.status ?? 'Pending');
    setErrors({});
  }, [isOpen, editing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = taskSchema.safeParse({
      title,
      description,
      dueDate,
      priority,
      category,
      status,
    });
    if (!parsed.success) {
      setErrors(mapZodErrors(parsed.error));
      return;
    }
    setErrors({});
    onSave(parsed.data);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editing ? 'Edit Task' : 'Create Task'} size="md">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Task title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          error={errors.title}
          required
        />
        <Textarea
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          error={errors.description}
          rows={3}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Due date"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            error={errors.dueDate}
            required
          />
          <Select
            label="Priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
            error={errors.priority}
          >
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </Select>
          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            error={errors.category}
          >
            {TASK_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as TaskStatus)}
            error={errors.status}
          >
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </Select>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{editing ? 'Save Changes' : 'Create Task'}</Button>
        </div>
      </form>
    </Modal>
  );
}
