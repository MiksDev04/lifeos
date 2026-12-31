import React, { useState, useEffect } from 'react';
import { GoalItem } from '../../types';
import { GOAL_CATEGORIES } from '../../lib/constants';
import { goalSchema, mapZodErrors } from '../../lib/schemas';
import { type GoalFields } from '../../services/goalService';
import { addDays, toDateStr } from '../../utils/dateUtils';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormControls';

export interface GoalFormModalProps {
  isOpen: boolean;
  editing: GoalItem | null;
  onClose: () => void;
  onSave: (fields: GoalFields) => void;
}

export function GoalFormModal({ isOpen, editing, onClose, onSave }: GoalFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('Personal');
  const [targetDate, setTargetDate] = useState(addDays(toDateStr(), 30));
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) return;
    setTitle(editing?.title ?? '');
    setDescription(editing?.description ?? '');
    setCategory(editing?.category ?? 'Personal');
    setTargetDate(editing?.targetDate ?? addDays(toDateStr(), 30));
    setErrors({});
  }, [isOpen, editing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = goalSchema.safeParse({ title, description, category, targetDate });
    if (!parsed.success) {
      setErrors(mapZodErrors(parsed.error));
      return;
    }
    setErrors({});
    onSave(parsed.data);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editing ? 'Edit Goal' : 'Add Goal'} size="md">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Goal title"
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
          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            error={errors.category}
          >
            {GOAL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
          <Input
            label="Target date"
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            error={errors.targetDate}
            required
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{editing ? 'Save Changes' : 'Create Goal'}</Button>
        </div>
      </form>
    </Modal>
  );
}
