import React from 'react';
import { X, CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { useToast } from '../../hooks/useToast';
import { ToastType } from '../../types';

const STYLE_MAP: Record<ToastType, { cls: string; icon: React.ReactNode }> = {
  success: {
    cls: 'bg-surface border-success-border text-success-ink',
    icon: <CheckCircle2 className="w-4 h-4 shrink-0" />,
  },
  error: {
    cls: 'bg-surface border-danger-border text-danger-ink',
    icon: <AlertCircle className="w-4 h-4 shrink-0" />,
  },
  warning: {
    cls: 'bg-surface border-warning-border text-warning-ink',
    icon: <AlertTriangle className="w-4 h-4 shrink-0" />,
  },
  info: {
    cls: 'bg-surface border-info-border text-info-ink',
    icon: <Info className="w-4 h-4 shrink-0" />,
  },
};

export function ToastContainer() {
  const { toasts, dismiss } = useToast();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-full max-w-sm px-4 sm:px-0 pointer-events-none">
      {toasts.map((t) => {
        const meta = STYLE_MAP[t.type];
        return (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-card border shadow-card text-sm ${meta.cls}`}
          >
            {meta.icon}
            <span className="flex-1 text-ink text-xs font-medium">{t.message}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="text-ink-muted hover:text-ink"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
