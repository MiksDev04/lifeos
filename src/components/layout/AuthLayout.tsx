import React from 'react';
import { Layers, Sun, Moon } from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { Button } from '../ui/Button';

export function AuthLayout({ children }: { children: React.ReactNode }) {
  const { data, toggleTheme } = useApp();

  return (
    <div className="min-h-screen bg-bg text-ink flex flex-col">
      <header className="h-14 px-6 border-b border-border bg-surface flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-control bg-primary text-white flex items-center justify-center">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-ink leading-none">LifeOS</p>
            <p className="text-[11px] text-ink-muted mt-0.5">Personal Organizer</p>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle color theme">
          {data.settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </Button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-surface border border-border rounded-card shadow-card p-6 sm:p-8">
          {children}
        </div>
      </main>
      <footer className="py-4 text-center text-xs text-ink-muted">
        © {new Date().getFullYear()} LifeOS. Your tasks, goals and workouts in one place. All rights reserved.
      </footer>
    </div>
  );
}
