import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp } from '../../app/AppContext';
import { authService } from '../../services/authService';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

export function ConfirmEmailPage() {
  const token = useSearchParams()[0].get('token');
  const { refreshUser } = useApp();
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [error, setError] = useState(token ? '' : 'This link is incomplete.');

  // A button press, so that email scanners opening the link cannot confirm it.
  const confirm = async () => {
    setState('busy');
    try {
      await authService.confirmEmailChange(token!);
      refreshUser();
      setState('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not confirm.');
      setState('idle');
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <Card className="p-6 w-full max-w-sm space-y-4 text-center">
        <h1 className="text-lg font-bold text-ink">{state === 'done' ? 'Email changed' : 'Confirm your new email'}</h1>
        {error && <p role="alert" className="text-sm text-danger-ink">{error}</p>}
        {state !== 'done' && token && (
          <Button onClick={confirm} loading={state === 'busy'}>Confirm email</Button>
        )}
        <Link to="/profile" className="block text-sm underline text-ink-secondary">Go to LifeOS</Link>
      </Card>
    </main>
  );
}