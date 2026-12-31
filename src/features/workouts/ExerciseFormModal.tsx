import React, { useState, useEffect } from 'react';
import { Exercise } from '../../types';
import { exerciseSchema, mapZodErrors } from '../../lib/schemas';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/FormControls';

export interface ExerciseFormModalProps {
  isOpen: boolean;
  editing: Exercise | null;
  contextLabel: string;
  onClose: () => void;
  onSave: (fields: Omit<Exercise, 'id'>) => void;
}

export function ExerciseFormModal({
  isOpen,
  editing,
  contextLabel,
  onClose,
  onSave,
}: ExerciseFormModalProps) {
  const [name, setName] = useState('');
  const [sets, setSets] = useState('3');
  const [reps, setReps] = useState('10');
  const [weight, setWeight] = useState('');
  const [duration, setDuration] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) return;
    setName(editing?.name ?? '');
    setSets(editing ? String(editing.sets) : '3');
    setReps(editing?.reps ?? '10');
    setWeight(editing?.weight ?? '');
    setDuration(editing?.duration ?? '');
    setNotes(editing?.notes ?? '');
    setErrors({});
  }, [isOpen, editing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = exerciseSchema.safeParse({ name, sets, reps, weight, duration, notes });
    if (!parsed.success) {
      setErrors(mapZodErrors(parsed.error));
      return;
    }
    setErrors({});
    onSave(parsed.data);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editing ? 'Edit Exercise' : 'Add Exercise'}
      subtitle={contextLabel}
      size="md"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Exercise name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Barbell Bench Press"
          error={errors.name}
          required
        />
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Sets"
            type="number"
            min="1"
            max="50"
            value={sets}
            onChange={(e) => setSets(e.target.value)}
            error={errors.sets}
            required
          />
          <Input
            label="Repetitions"
            value={reps}
            onChange={(e) => setReps(e.target.value)}
            placeholder="e.g. 8–10 or 1"
            error={errors.reps}
            required
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Weight / Resistance"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            placeholder="e.g. 60 kg or Bodyweight"
            error={errors.weight}
          />
          <Input
            label="Duration"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            placeholder="e.g. 30 min or 60 sec"
            error={errors.duration}
          />
        </div>
        <Textarea
          label="Notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Form cues, tempo, rest interval..."
          error={errors.notes}
          rows={2}
        />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{editing ? 'Save Exercise' : 'Add Exercise'}</Button>
        </div>
      </form>
    </Modal>
  );
}
