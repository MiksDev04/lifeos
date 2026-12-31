import React, { useState, useEffect } from 'react';
import { OtakuCategory, OtakuItem, OtakuStatus } from '../../types';
import { DEFAULT_OTAKU_TYPES, OTAKU_STATUSES } from '../../lib/constants';
import { otakuItemSchema, mapZodErrors } from '../../lib/schemas';
import { type OtakuFields } from '../../services/otakuService';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormControls';

export interface OtakuFormModalProps {
  isOpen: boolean;
  editing: OtakuItem | null;
  categories: OtakuCategory[];
  knownTypes: string[];
  onClose: () => void;
  onSave: (fields: OtakuFields) => void;
}

export function OtakuFormModal({
  isOpen,
  editing,
  categories,
  knownTypes,
  onClose,
  onSave,
}: OtakuFormModalProps) {
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [type, setType] = useState('Anime');
  const [status, setStatus] = useState<OtakuStatus>('Plan to Watch/Read');
  const [rating, setRating] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) return;
    setTitle(editing?.title ?? '');
    setCategoryId(editing?.categoryId ?? categories[0]?.id ?? '');
    setType(editing?.type ?? 'Anime');
    setStatus(editing?.status ?? 'Plan to Watch/Read');
    setRating(editing?.rating !== null && editing?.rating !== undefined ? String(editing.rating) : '');
    setCoverUrl(editing?.coverUrl ?? '');
    setNotes(editing?.notes ?? '');
    setErrors({});
  }, [isOpen, editing, categories]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = otakuItemSchema.safeParse({
      title,
      categoryId,
      type,
      status,
      rating,
      coverUrl,
      notes,
    });
    if (!parsed.success) {
      setErrors(mapZodErrors(parsed.error));
      return;
    }
    setErrors({});
    onSave({
      title: parsed.data.title,
      categoryId: parsed.data.categoryId,
      type: parsed.data.type,
      status: parsed.data.status,
      rating: parsed.data.rating === '' ? null : Number(parsed.data.rating),
      coverUrl: parsed.data.coverUrl,
      notes: parsed.data.notes,
    });
    onClose();
  };

  const suggestedTypes = Array.from(new Set([...DEFAULT_OTAKU_TYPES, ...knownTypes]));

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editing ? 'Edit Record' : 'Add Collection Title'} size="md">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          error={errors.title}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="Category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            error={errors.categoryId}
            required
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>

          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as OtakuStatus)}
            error={errors.status}
          >
            {OTAKU_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Input
            label="Type (Preset or Custom)"
            list="otaku-type-suggestions"
            value={type}
            onChange={(e) => setType(e.target.value)}
            placeholder="e.g. Anime, Manga, Webtoon, Donghua..."
            error={errors.type}
            required
          />
          <datalist id="otaku-type-suggestions">
            {suggestedTypes.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {DEFAULT_OTAKU_TYPES.slice(0, 5).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setType(preset)}
                className={`px-2 py-0.5 rounded-full text-[11px] border transition-colors ${
                  type === preset
                    ? 'bg-primary-soft border-primary text-primary-ink font-medium'
                    : 'bg-surface-muted border-border text-ink-secondary hover:text-ink'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Rating (1–10)"
            type="number"
            min="1"
            max="10"
            value={rating}
            onChange={(e) => setRating(e.target.value)}
            placeholder="Optional"
            error={errors.rating}
          />
          <Input
            label="Cover Image URL"
            value={coverUrl}
            onChange={(e) => setCoverUrl(e.target.value)}
            placeholder="https://... (optional)"
            error={errors.coverUrl}
          />
        </div>

        <Textarea
          label="Description / Personal Notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Thoughts, favorite arcs, chapter progress..."
          error={errors.notes}
          rows={3}
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{editing ? 'Save Changes' : 'Add Title'}</Button>
        </div>
      </form>
    </Modal>
  );
}
