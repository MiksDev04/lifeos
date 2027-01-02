import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sun, Moon, LogOut } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/Modal';
import { PageHeader } from '../../components/common/PageHeader';

export function SettingsPage() {
  const { data, setTheme, setDefaultPageSize, signOut } = useApp();
  const navigate = useNavigate();
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  return (
    <div className="max-w-2xl space-y-5">
      <PageHeader title="Settings" subtitle="Configure your preferences." />

      <Card className="p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-ink">Appearance</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Switch between light and dark themes using shared design tokens.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={data.settings.theme === 'light' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setTheme('light')}
          >
            <Sun className="w-4 h-4" /> Light Mode
          </Button>
          <Button
            variant={data.settings.theme === 'dark' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setTheme('dark')}
          >
            <Moon className="w-4 h-4" /> Dark Mode
          </Button>
        </div>
      </Card>

      <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-ink">Default Pagination Size</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Initial items displayed per page across Tasks, Otaku Collection, and Goals.
          </p>
        </div>
        <select
          aria-label="Default page size"
          value={data.settings.defaultPageSize}
          onChange={(e) => setDefaultPageSize(Number(e.target.value))}
          className="h-9 px-3 rounded-control border border-border-strong bg-surface text-ink text-sm"
        >
          {[4, 6, 8, 9, 12, 24].map((n) => (
            <option key={n} value={n}>
              {n} per page
            </option>
          ))}
        </select>
      </Card>

      <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-ink">Session</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            Signed in as <strong className="text-ink">{data.auth.currentUser?.email}</strong>.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => setConfirmSignOut(true)}>
          <LogOut className="w-4 h-4" /> Sign Out
        </Button>
      </Card>

      <ConfirmDialog
        isOpen={confirmSignOut}
        onClose={() => setConfirmSignOut(false)}
        onConfirm={() => {
          signOut();
          navigate('/login');
        }}
        title="Sign out?"
        message="You’ll need to log in again to access your account."
        confirmLabel="Sign Out"
      />
    </div>
  );
}