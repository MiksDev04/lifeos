import { Weekday } from '../types';

/** Local calendar date formatting (YYYY-MM-DD) — avoids UTC off-by-one shifts. */
export function toDateStr(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(dateStr: string): Date {
  if (!dateStr) return new Date();
  const clean = dateStr.includes('T') ? dateStr.slice(0, 10) : dateStr;
  const [y, m, d] = clean.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

export function addDays(dateStr: string, days: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + days);
  return toDateStr(d);
}

/** Monday is ALWAYS index 0, Sunday is index 6. */
export function getWeekdayIndex(dateStr: string): number {
  const day = parseLocalDate(dateStr).getDay();
  return (day + 6) % 7;
}

export function getWeekdayName(dateStr: string, weekdays: readonly Weekday[]): Weekday {
  return weekdays[getWeekdayIndex(dateStr)];
}

export function getMondayOfWeek(dateStr: string): string {
  return addDays(dateStr, -getWeekdayIndex(dateStr));
}

export function getWeekDates(mondayStr: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(mondayStr, i));
}

export function getMondaysInMonth(year: number, month: number): string[] {
  // Returns all Monday-start weeks that overlap the given (year, 1..12 month)
  const firstDay = toDateStr(new Date(year, month - 1, 1));
  const lastDay = toDateStr(new Date(year, month, 0));
  const mondays: string[] = [];
  let cursor = getMondayOfWeek(firstDay);
  while (cursor <= lastDay) {
    mondays.push(cursor);
    cursor = addDays(cursor, 7);
  }
  return mondays;
}

export function formatDisplayDate(
  dateStr: string | null | undefined,
  opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }
): string {
  if (!dateStr) return '—';
  const d = dateStr.includes('T') ? new Date(dateStr) : parseLocalDate(dateStr);
  return d.toLocaleDateString('en-US', opts);
}

export function formatDisplayDateTime(isoStr: string | null | undefined): string {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getYearFromDateStr(dateStr: string | null | undefined): number {
  return Number((dateStr || '').slice(0, 4));
}

export function getMonthFromDateStr(dateStr: string | null | undefined): number {
  return Number((dateStr || '').slice(5, 7));
}

export function matchesYearMonth(
  dateStr: string | null | undefined,
  year: number,
  month: number // 0 = All Months, 1..12
): boolean {
  if (!dateStr) return false;
  const clean = dateStr.includes('T') ? dateStr.slice(0, 10) : dateStr;
  if (year !== 0 && getYearFromDateStr(clean) !== year) return false;
  if (month !== 0 && getMonthFromDateStr(clean) !== month) return false;
  return true;
}
