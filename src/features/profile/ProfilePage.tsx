import React, { useState, useEffect } from 'react';
import { useApp } from '../../app/AppContext';
import { profileSchema, mapZodErrors } from '../../lib/schemas';
import { formatDisplayDate, formatDisplayDateTime } from '../../utils/dateUtils';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/FormControls';
import { PageHeader } from '../../components/common/PageHeader';

export function ProfilePage() {
  const { data, updateUserProfile } = useApp();
  const user = data.auth.currentUser;

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setName(user?.name || '');
    setEmail(user?.email || '');
  }, [user?.name, user?.email]);

  const emailChanged = email.trim().toLowerCase() !== (user?.email ?? '').toLowerCase();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const parsed = profileSchema.safeParse({ name, email });
    if (!parsed.success) {
      setErrors(mapZodErrors(parsed.error));
      return;
    }
    setErrors({});
    const res = await updateUserProfile(parsed.data.name, parsed.data.email, currentPassword);
    if (!res.ok) {
      setFormError(res.error || 'Could not update profile.');
      return;
    }
    setCurrentPassword('');
  };

  const initials = (user?.name || 'U')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const completedWorkouts = Object.values(data.workoutSessions).filter((s) => s.status === 'completed').length;
  const completedTasks = data.tasks.filter((t) => t.status === 'Completed').length;
  const completedGoals = data.goals.filter((g) => g.status === 'completed').length;

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Profile" subtitle="Manage your personal account information." />

      <Card className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-6 mb-6 border-b border-border">
          <div className="w-16 h-16 rounded-card bg-primary text-white flex items-center justify-center text-xl font-bold shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-ink truncate">{user?.name}</h2>
            <p className="text-sm text-ink-muted truncate">{user?.email}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted mt-1.5">
              <span>Member since {formatDisplayDate(user?.createdAt)}</span>
              <span>Last updated {formatDisplayDateTime(user?.updatedAt)}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} noValidate className="space-y-4">
          {formError && (
            <div role="alert" className="p-3 rounded-control bg-danger-soft border border-danger-border text-xs text-danger-ink">
              {formError}
            </div>
          )}

          <Input
            label="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
            required
          />
          <Input
            label="Email address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            required
          />
          {emailChanged && (
            <Input
              label="Current password (needed to change email)"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          )}
          <div className="flex justify-end pt-2">
            <Button type="submit">Save Profile</Button>
          </div>
        </form>
      </Card>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4 text-center">
          <p className="text-xl font-bold text-ink">{completedWorkouts}</p>
          <p className="text-xs text-ink-muted mt-0.5">Workouts Done</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-xl font-bold text-ink">{completedTasks}</p>
          <p className="text-xs text-ink-muted mt-0.5">Tasks Done</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-xl font-bold text-ink">{completedGoals}</p>
          <p className="text-xs text-ink-muted mt-0.5">Goals Achieved</p>
        </Card>
        <Card className="p-4 text-center">
          <p className="text-xl font-bold text-ink">{data.otakuItems.length}</p>
          <p className="text-xs text-ink-muted mt-0.5">Collection Items</p>
        </Card>
      </div>
    </div>
  );
}
