import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { loginSchema, mapZodErrors } from '../../lib/schemas';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/FormControls';

export function LoginPage() {
  const { login, demoLogin } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrors(mapZodErrors(parsed.error));
      return;
    }
    setErrors({});
    setLoading(true);
    window.setTimeout(() => {
      const result = login(parsed.data.email);
      setLoading(false);
      if (!result.ok) {
        setFormError(result.error || 'Unable to sign in.');
        return;
      }
      navigate('/dashboard');
    }, 250);
  };

  const handleDemo = () => {
    setFormError('');
    setLoading(true);
    window.setTimeout(() => {
      demoLogin();
      setLoading(false);
      navigate('/dashboard');
    }, 200);
  };

  return (
    <AuthLayout>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-ink">Sign in to LifeOS</h1>
        <p className="text-sm text-ink-muted mt-1">
          Organize workouts, tasks, collections, and long-term goals.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div role="alert" className="p-3 rounded-control bg-danger-soft border border-danger-border text-xs text-danger-ink">
            {formError}
          </div>
        )}

        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          error={errors.email}
          required
        />

        <Input
          label="Password"
          type={showPwd ? 'text' : 'password'}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          error={errors.password}
          required
          rightElement={
            <button
              type="button"
              onClick={() => setShowPwd((v) => !v)}
              aria-label={showPwd ? 'Hide password' : 'Show password'}
              className="p-1 text-ink-muted hover:text-ink"
            >
              {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          }
        />

        <Button type="submit" className="w-full" loading={loading}>
          <LogIn className="w-4 h-4" /> Sign In
        </Button>
      </form>

      <div className="my-4 flex items-center gap-3">
        <div className="flex-1 h-px bg-border" />
        <span className="text-xs text-ink-muted">or</span>
        <div className="flex-1 h-px bg-border" />
      </div>

      <Button variant="secondary" className="w-full" onClick={handleDemo} disabled={loading}>
        Try Demo Account (Alex Rivera)
      </Button>

      <p className="mt-6 text-center text-xs text-ink-muted">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="font-medium text-primary-ink hover:underline">
          Create one
        </Link>
      </p>
    </AuthLayout>
  );
}
