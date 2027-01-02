import React, { useState, useEffect } from 'react';
import { Lock, Unlock, Eye, EyeOff } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { useToast } from '../../hooks/useToast';
import { authService } from '../../services/authService';
import { profileSchema } from '../../lib/schemas';
import { formatDisplayDate, formatDisplayDateTime } from '../../utils/dateUtils';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/FormControls';
import { PageHeader } from '../../components/common/PageHeader';

type Field = 'name' | 'email' | 'password';
const EMPTY = { name: '', email: '', currentPassword: '', otp: '', newPassword: '', confirm: '' };

export function ProfilePage() {
  const { data, updateUserProfile, refreshUser } = useApp();
  const { notify } = useToast();
  const user = data.auth.currentUser;

  const [open, setOpen] = useState<Field | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [codeSent, setCodeSent] = useState(false);
  const [pendingEmail, setPendingEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState<Record<string, boolean>>({});

  // Picks up an email change confirmed in another tab.
  useEffect(() => {
    window.addEventListener('focus', refreshUser);
    return () => window.removeEventListener('focus', refreshUser);
  }, [refreshUser]);

  useEffect(() => {
    if (user?.email.toLowerCase() === pendingEmail.toLowerCase()) setPendingEmail('');
  }, [user?.email, pendingEmail]);

  const toggle = (field: Field) => {
    setOpen(open === field ? null : field);
    setForm({ ...EMPTY, name: user?.name ?? '' });
    setCodeSent(false);
    setError('');
    setShown({});
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      if (open === 'name') {
        const parsed = profileSchema.shape.name.safeParse(form.name);
        if (!parsed.success) throw new Error(parsed.error.issues[0].message);
        const res = await updateUserProfile(parsed.data);
        if (!res.ok) throw new Error(res.error);
      } else if (open === 'email') {
        const parsed = profileSchema.shape.email.safeParse(form.email);
        if (!parsed.success) throw new Error('Enter a valid email address.');
        await authService.requestEmailChange(parsed.data, form.currentPassword);
        setPendingEmail(parsed.data);
      } else if (!codeSent) {
        await authService.requestPasswordOtp();
        setCodeSent(true);
        return;
      } else {
        if (form.newPassword.length < 8) throw new Error('Password must be at least 8 characters.');
        if (form.newPassword !== form.confirm) throw new Error('Passwords do not match.');
        await authService.changePassword(form.otp.trim(), form.currentPassword, form.newPassword);
        notify('Password changed.', 'success');
      }
      setOpen(null);
      setForm(EMPTY);
    });
  };

  const input = (key: keyof typeof EMPTY, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => {
    const isPassword = props.type === 'password';
    return (
      <Input
        label={label}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        required
        {...props}
        type={isPassword && shown[key] ? 'text' : props.type}
        rightElement={
          isPassword && (
            <button
              type="button"
              onClick={() => setShown({ ...shown, [key]: !shown[key] })}
              aria-label={`${shown[key] ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
              className="p-1 text-ink-muted hover:text-ink"
            >
              {shown[key] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          )
        }
      />
    );
  };

  const row = (field: Field, label: string, value: string, fields: React.ReactNode, action: string) => (
    <div className="py-4 border-b border-border last:border-0">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink-secondary">{label}</p>
          <p className="text-sm text-ink truncate">{value}</p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          disabled={busy}
          onClick={() => toggle(field)}
          aria-expanded={open === field}
          aria-label={`${open === field ? 'Lock' : 'Unlock'} ${label.toLowerCase()}`}
        >
          {open === field ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
          {open === field ? 'Lock' : 'Unlock'}
        </Button>
      </div>
      {open === field && (
        <form onSubmit={submit} noValidate className="mt-3 space-y-3">
          {error && <p role="alert" className="text-xs text-danger-ink">{error}</p>}
          {fields}
          <div className="flex justify-end gap-2">
            {field === 'password' && codeSent && (
              <Button variant="ghost" disabled={busy} onClick={() => run(authService.requestPasswordOtp)}>
                Resend code
              </Button>
            )}
            <Button type="submit" loading={busy}>{action}</Button>
          </div>
        </form>
      )}
    </div>
  );

  const stats: [number, string][] = [
    [Object.values(data.workoutSessions).filter((s) => s.status === 'completed').length, 'Workouts Done'],
    [data.tasks.filter((t) => t.status === 'Completed').length, 'Tasks Done'],
    [data.goals.filter((g) => g.status === 'completed').length, 'Goals Achieved'],
    [data.otakuItems.length, 'Collection Items'],
  ];

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Profile" subtitle="Unlock a field to change it." />

      <Card className="px-6 py-2">
        {row('name', 'Full name', user?.name ?? '', input('name', 'New name'), 'Save name')}
        {row(
          'email',
          'Email address',
          user?.email ?? '',
          <>
            {input('email', 'New email', { type: 'email', autoComplete: 'email' })}
            {input('currentPassword', 'Current password', { type: 'password', autoComplete: 'current-password' })}
          </>,
          'Send confirmation link',
        )}
        {pendingEmail && (
          <p role="status" className="py-3 text-xs text-ink-muted">
            Open the link sent to {pendingEmail}. Your email stays the same until you confirm.
          </p>
        )}
        {row(
          'password',
          'Password',
          '••••••••',
          codeSent ? (
            <>
              <p className="text-xs text-ink-muted">Enter the 6-digit code sent to {user?.email}. It expires in 10 minutes.</p>
              {input('otp', 'Code', { inputMode: 'numeric', autoComplete: 'one-time-code', maxLength: 6 })}
              {input('currentPassword', 'Current password', { type: 'password', autoComplete: 'current-password' })}
              {input('newPassword', 'New password', { type: 'password', autoComplete: 'new-password' })}
              {input('confirm', 'Confirm new password', { type: 'password', autoComplete: 'new-password' })}
            </>
          ) : (
            <p className="text-xs text-ink-muted">We’ll email a code to {user?.email}.</p>
          ),
          codeSent ? 'Change password' : 'Send code',
        )}
      </Card>

      <p className="text-xs text-ink-muted">
        Member since {formatDisplayDate(user?.createdAt)}. Last updated {formatDisplayDateTime(user?.updatedAt)}.
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stats.map(([count, label]) => (
          <Card key={label} className="p-4 text-center">
            <p className="text-xl font-bold text-ink">{count}</p>
            <p className="text-xs text-ink-muted mt-0.5">{label}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}