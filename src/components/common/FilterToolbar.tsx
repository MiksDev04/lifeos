import React from 'react';
import { Search, RotateCcw } from 'lucide-react';
import { Button } from '../ui/Button';

export interface FilterToolbarProps {
  search: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder?: string;
  onReset?: () => void;
  children?: React.ReactNode;
}

export function FilterToolbar({
  search,
  onSearchChange,
  searchPlaceholder = 'Search...',
  onReset,
  children,
}: FilterToolbarProps) {
  return (
    <div className="bg-surface border border-border rounded-card p-3 mb-4 flex flex-col lg:flex-row lg:items-center gap-2.5">
      <div className="relative flex-1 min-w-[200px]">
        <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="w-full h-9 pl-9 pr-3 rounded-control border border-border-strong bg-surface text-ink placeholder:text-ink-muted text-sm"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {children}
        {onReset && (
          <Button variant="ghost" size="sm" onClick={onReset}>
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </Button>
        )}
      </div>
    </div>
  );
}
