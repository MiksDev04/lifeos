import React, { useEffect, useState } from 'react';
import { X, CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { useToast } from '../../hooks/useToast';
import { ToastType } from '../../types';

const STYLE_MAP: Record<ToastType, { cls: string; icon: React.ReactNode }> = {
  success: {
    cls: 'bg-success-soft border-success-border text-success-ink',
    icon: <CheckCircle2 className="w-4 h-4 shrink-0" />,
  },
  error: {
    cls: 'bg-danger-soft border-danger-border text-danger-ink',
    icon: <AlertCircle className="w-4 h-4 shrink-0" />,
  },
  warning: {
    cls: 'bg-warning-soft border-warning-border text-warning-ink',
    icon: <AlertTriangle className="w-4 h-4 shrink-0" />,
  },
  info: {
    cls: 'bg-info-soft border-info-border text-info-ink',
    icon: <Info className="w-4 h-4 shrink-0" />,
  },
};

const DURATION_MS = 300;

interface ToastItemProps {
  type: ToastType;
  message: React.ReactNode;
  onDismiss: () => void;
}

function ToastItem({ type, message, onDismiss }: ToastItemProps) {
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);
  const meta = STYLE_MAP[type];

  // Slide in on the frame after mount
  useEffect(() => {
    const frame = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  // Remove the toast once the exit transition has played
  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(onDismiss, DURATION_MS);
    return () => clearTimeout(timer);
    // onDismiss is left out so parent re-renders don't restart the timer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closing]);

  return (
    <div
      role="status"
      className={`pointer-events-auto flex items-center gap-2.5 px-3.5 py-2.5 rounded-card border shadow-card text-sm transition-all duration-300 ease-in-out motion-reduce:transition-none ${
        visible && !closing ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'
      } ${meta.cls}`}
    >
      {meta.icon}
      <span className="flex-1 text-ink text-xs font-medium">{message}</span>
      <button
        type="button"
        onClick={() => setClosing(true)}
        aria-label="Dismiss notification"
        className="text-ink-muted hover:text-ink transition-colors ease-in-out"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function ToastContainer() {
  const { toasts, dismiss } = useToast();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[60] flex flex-col gap-2 w-full max-w-sm px-4 sm:px-0 pointer-events-none">
      {toasts.map((t) => (
        <ToastItem key={t.id} type={t.type} message={t.message} onDismiss={() => dismiss(t.id)} />
      ))}
    </div>
  );
}