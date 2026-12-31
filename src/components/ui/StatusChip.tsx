import React from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  PauseCircle,
  XCircle,
  Archive,
  PlayCircle,
  Coffee,
  MinusCircle,
} from 'lucide-react';

interface StatusStyle {
  className: string;
  label: string;
  icon: React.ReactNode;
}

const iconCls = 'w-3 h-3 shrink-0';

function getStatusMeta(status: string): StatusStyle {
  const key = status.toLowerCase();
  switch (key) {
    case 'completed':
      return {
        label: 'Completed',
        className: 'bg-success-soft text-success-ink border-success-border',
        icon: <CheckCircle2 className={iconCls} />,
      };
    case 'active':
    case 'in progress':
    case 'in_progress':
    case 'currently watching/reading':
      return {
        label: key === 'in_progress' ? 'In Progress' : status,
        className: 'bg-info-soft text-info-ink border-info-border',
        icon: <PlayCircle className={iconCls} />,
      };
    case 'rest':
      return {
        label: 'Rest Day',
        className: 'bg-warning-soft text-warning-ink border-warning-border',
        icon: <Coffee className={iconCls} />,
      };
    case 'on hold':
      return {
        label: 'On Hold',
        className: 'bg-warning-soft text-warning-ink border-warning-border',
        icon: <PauseCircle className={iconCls} />,
      };
    case 'skipped':
    case 'overdue':
    case 'high':
      return {
        label: status.charAt(0).toUpperCase() + status.slice(1),
        className: 'bg-danger-soft text-danger-ink border-danger-border',
        icon: <AlertCircle className={iconCls} />,
      };
    case 'dropped':
      return {
        label: 'Dropped',
        className: 'bg-danger-soft text-danger-ink border-danger-border',
        icon: <XCircle className={iconCls} />,
      };
    case 'archived':
      return {
        label: 'Archived',
        className: 'bg-surface-muted text-ink-secondary border-border-strong',
        icon: <Archive className={iconCls} />,
      };
    case 'unrecorded':
      return {
        label: 'Unrecorded',
        className: 'bg-surface-muted text-ink-muted border-border',
        icon: <MinusCircle className={iconCls} />,
      };
    case 'medium':
      return {
        label: 'Medium',
        className: 'bg-warning-soft text-warning-ink border-warning-border',
        icon: <Clock className={iconCls} />,
      };
    case 'low':
      return {
        label: 'Low',
        className: 'bg-surface-muted text-ink-secondary border-border',
        icon: <MinusCircle className={iconCls} />,
      };
    default:
      return {
        label: status,
        className: 'bg-surface-muted text-ink-secondary border-border',
        icon: <Clock className={iconCls} />,
      };
  }
}

export interface StatusChipProps {
  status: string;
  size?: 'xs' | 'sm';
  labelOverride?: string;
}

export function StatusChip({ status, size = 'sm', labelOverride }: StatusChipProps) {
  const meta = getStatusMeta(status);
  const pad = size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs';
  return (
    <span className={`inline-flex items-center gap-1 font-medium rounded-full border whitespace-nowrap ${pad} ${meta.className}`}>
      {meta.icon}
      {labelOverride ?? meta.label}
    </span>
  );
}
