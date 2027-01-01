import { useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  Coffee,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Lock,
  Unlock,
  Calendar,
  History,
  Check,
  X,
  Eye,
} from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { useToast } from '../../hooks/useToast';
import { MONTHS, WEEKDAYS, WEEKDAYS_SHORT } from '../../lib/constants';
import { workoutFocusSchema, mapZodErrors } from '../../lib/schemas';
import { workoutService } from '../../services/workoutService';
import {
  computeWeeklyWorkoutSummary,
  getAvailableYears,
  getPeriodWorkoutSummary,
  getWorkoutWeeksForPeriod,
} from '../../services/historyService';
import { AppData, Exercise, PerformedExercise, Weekday, WorkoutSession } from '../../types';
import {
  addDays,
  formatDisplayDate,
  formatDisplayDateTime,
  getMondayOfWeek,
  getWeekDates,
  toDateStr,
} from '../../utils/dateUtils';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/FormControls';
import { StatusChip } from '../../components/ui/StatusChip';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { Tabs } from '../../components/common/Tabs';
import { EmptyState } from '../../components/common/EmptyState';
import { ExerciseFormModal } from './ExerciseFormModal';

type WorkoutTab = 'plan' | 'history';
type PlanMode = 'session' | 'template';

export function WorkoutsPage() {
  const { data, updateData, updateDataOptimistically } = useApp();
  const { notify } = useToast();

  const todayStr = toDateStr();
  const thisMonday = getMondayOfWeek(todayStr);

  const [tab, setTab] = useState<WorkoutTab>('plan');
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(() => {
    const dates = getWeekDates(thisMonday);
    const idx = dates.indexOf(todayStr);
    return idx >= 0 ? idx : 0;
  });
  const [planMode, setPlanMode] = useState<PlanMode>('session');

  // Inline focus editing state
  const [editingFocus, setEditingFocus] = useState(false);
  const [focusDraft, setFocusDraft] = useState('');
  const [focusError, setFocusError] = useState('');

  // Exercise form & deletion
  const [exModal, setExModal] = useState<{ open: boolean; editing: Exercise | null }>({
    open: false,
    editing: null,
  });
  const [deleteExTarget, setDeleteExTarget] = useState<Exercise | null>(null);

  // Weekly History state
  const [historyMonday, setHistoryMonday] = useState<string>(thisMonday);
  const [historyMonth, setHistoryMonth] = useState<number>(0); // 0 = All Months
  const [historyYear, setHistoryYear] = useState<number>(new Date().getFullYear());

  // Detail & Audited Unlock state
  const [detailDate, setDetailDate] = useState<string | null>(null);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [auditReason, setAuditReason] = useState('');
  const [editNotesDraft, setEditNotesDraft] = useState('');
  const [editActualDraft, setEditActualDraft] = useState<PerformedExercise[]>([]);

  const currentWeekDates = useMemo(() => getWeekDates(thisMonday), [thisMonday]);
  const selectedDayName: Weekday = WEEKDAYS[selectedDayIdx];
  const selectedDateStr = currentWeekDates[selectedDayIdx];
  const dayPlan = data.workoutPlans[selectedDayName];
  const currentSession: WorkoutSession | undefined = data.workoutSessions[selectedDateStr];

  const activeFocus =
    planMode === 'template' ? dayPlan.focus : currentSession?.focus ?? dayPlan.focus;
  const activeSessionExercises: PerformedExercise[] = useMemo(() => {
    if (currentSession) return currentSession.actualExercises;
    return dayPlan.exercises.map((e) => ({ ...e, completed: false }));
  }, [currentSession, dayPlan.exercises]);

  const completedCount = activeSessionExercises.filter((e) => e.completed).length;
  const progressPct =
    activeSessionExercises.length > 0
      ? Math.round((completedCount / activeSessionExercises.length) * 100)
      : 0;

  // Focus save
  const handleStartEditFocus = () => {
    setFocusDraft(activeFocus);
    setFocusError('');
    setEditingFocus(true);
  };

  const handleSaveFocus = () => {
    const parsed = workoutFocusSchema.safeParse({ focus: focusDraft });
    if (!parsed.success) {
      setFocusError(mapZodErrors(parsed.error).focus || 'Invalid focus.');
      return;
    }
    if (planMode === 'template') {
      updateData((prev) => workoutService.updateTemplateFocus(prev, selectedDayName, parsed.data.focus));
      notify(`${selectedDayName} template focus updated.`, 'success');
    } else {
      updateData((prev) =>
        workoutService.updateSessionFocus(prev, selectedDateStr, dayPlan, parsed.data.focus)
      );
      notify(`Session focus updated for ${formatDisplayDate(selectedDateStr)}.`, 'success');
    }
    setEditingFocus(false);
    setFocusError('');
  };

  // Exercise CRUD (respects session vs recurring template boundary!)
  const handleSaveExercise = (fields: Omit<Exercise, 'id'>) => {
    if (planMode === 'template') {
      updateData((prev) =>
        workoutService.saveTemplateExercise(prev, selectedDayName, exModal.editing?.id ?? null, fields)
      );
      notify(
        exModal.editing ? `Updated ${selectedDayName} template exercise.` : `Added exercise to ${selectedDayName} template.`,
        'success'
      );
    } else {
      updateData((prev) =>
        workoutService.saveSessionExercise(
          prev,
          selectedDateStr,
          dayPlan,
          exModal.editing?.id ?? null,
          fields
        )
      );
      notify(
        exModal.editing
          ? 'Updated exercise for today’s session only.'
          : 'Added exercise to this session only (template unchanged).',
        'success'
      );
    }
  };

  const handleDeleteExercise = (exerciseId: string) => {
    if (planMode === 'template') {
      updateData((prev) => workoutService.deleteTemplateExercise(prev, selectedDayName, exerciseId));
      notify('Removed exercise from weekly template.', 'info');
    } else {
      updateData((prev) =>
        workoutService.deleteSessionExercise(prev, selectedDateStr, dayPlan, exerciseId)
      );
      notify('Removed exercise from this session only.', 'info');
    }
  };

  const handleMoveExercise = (exerciseId: string, dir: -1 | 1) => {
    if (planMode === 'template') {
      updateData((prev) => workoutService.moveTemplateExercise(prev, selectedDayName, exerciseId, dir));
    } else {
      updateData((prev) =>
        workoutService.moveSessionExercise(prev, selectedDateStr, dayPlan, exerciseId, dir)
      );
    }
  };

  const handleSetStatus = (status: 'completed' | 'rest' | 'skipped') => {
    updateData((prev) => workoutService.setSessionStatus(prev, selectedDateStr, dayPlan, status));
    notify(
      `${selectedDayName} marked as ${status === 'rest' ? 'Rest Day' : status}.`,
      status === 'completed' ? 'success' : 'info'
    );
  };

  // Weekly History derived stats
  const years = useMemo(() => getAvailableYears(data), [data]);
  const historyWeekDates = useMemo(() => getWeekDates(historyMonday), [historyMonday]);
  const weeklySummary = useMemo(
    () => computeWeeklyWorkoutSummary(historyMonday, data.workoutSessions),
    [historyMonday, data.workoutSessions]
  );
  const periodSummary = useMemo(
    () => getPeriodWorkoutSummary(data.workoutSessions, historyYear, historyMonth),
    [data.workoutSessions, historyYear, historyMonth]
  );
  const periodWeeks = useMemo(
    () => getWorkoutWeeksForPeriod(data.workoutSessions, historyYear, historyMonth),
    [data.workoutSessions, historyYear, historyMonth]
  );

  const detailSession: WorkoutSession | null = detailDate ? data.workoutSessions[detailDate] ?? null : null;

  const openSessionDetail = (dateStr: string) => {
    const s = data.workoutSessions[dateStr];
    if (!s) return;
    setDetailDate(dateStr);
    setIsUnlocked(false);
    setAuditReason('');
    setEditNotesDraft(s.notes || '');
    setEditActualDraft(s.actualExercises.map((e) => ({ ...e })));
  };

  const handleSaveAudit = () => {
    if (!detailDate || !auditReason.trim()) {
      notify('Enter an audit reason before saving historical changes.', 'warning');
      return;
    }
    updateData((prev) =>
      workoutService.saveHistoricalAuditEdit(
        prev,
        detailDate,
        auditReason,
        editNotesDraft,
        editActualDraft
      )
    );
    setIsUnlocked(false);
    setAuditReason('');
    notify('Historical record updated with audit entry.', 'success');
  };

  const updateDraftExercise = (id: string, patch: Partial<PerformedExercise>) => {
    setEditActualDraft((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  };

  return (
    <div>
      <PageHeader
        title="Workouts"
        subtitle="Plan Monday–Sunday templates, log individual sessions, and inspect immutable weekly history."
        actions={
          tab === 'plan' ? (
            <Button onClick={() => setExModal({ open: true, editing: null })}>
              <Plus className="w-4 h-4" /> Add Exercise
            </Button>
          ) : undefined
        }
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'plan', label: 'Weekly Plan' },
          { id: 'history', label: 'Weekly History' },
        ]}
      />

      {tab === 'plan' ? (
        <div className="space-y-5">
          {/* Mon–Sun Selector */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {WEEKDAYS.map((day, idx) => {
              const dStr = currentWeekDates[idx];
              const s = data.workoutSessions[dStr];
              const active = idx === selectedDayIdx;
              const isToday = dStr === todayStr;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => {
                    setSelectedDayIdx(idx);
                    setEditingFocus(false);
                  }}
                  className={`p-3 rounded-card border text-left transition-colors ${
                    active
                      ? 'bg-primary-soft border-primary text-ink'
                      : 'bg-surface border-border hover:bg-surface-hover text-ink'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold">{WEEKDAYS_SHORT[idx]}</span>
                    {isToday && (
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-primary text-white">
                        Today
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-ink-muted mt-0.5">
                    {formatDisplayDate(dStr, { month: 'short', day: 'numeric' })}
                  </p>
                  <div className="mt-2">
                    <StatusChip
                      status={s ? s.status : 'unrecorded'}
                      size="xs"
                      labelOverride={s ? undefined : 'Planned'}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <Card className="p-5">
            {/* Day Header + Editable Focus + Mode Toggle */}
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 pb-4 border-b border-border">
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-ink-muted">
                    {selectedDayName} • {formatDisplayDate(selectedDateStr)}
                  </span>
                  <StatusChip status={currentSession ? currentSession.status : 'unrecorded'} size="xs" />
                </div>

                {editingFocus ? (
                  <div className="flex flex-col sm:flex-row gap-2 items-start max-w-lg">
                    <div className="flex-1 w-full">
                      <Input
                        value={focusDraft}
                        onChange={(e) => {
                          setFocusDraft(e.target.value);
                          setFocusError('');
                        }}
                        placeholder="e.g. Upper Body Push"
                        error={focusError}
                      />
                    </div>
                    <div className="flex gap-1.5">
                      <Button size="sm" onClick={handleSaveFocus}>
                        <Check className="w-3.5 h-3.5" /> Save
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => setEditingFocus(false)}>
                        <X className="w-3.5 h-3.5" /> Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-ink truncate">
                      {activeFocus || 'Custom Workout'}
                    </h2>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleStartEditFocus}
                      aria-label="Edit workout focus"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                )}

                <p className="text-xs text-ink-muted">
                  {planMode === 'session'
                    ? `Editing only ${formatDisplayDate(selectedDateStr)}. Your recurring ${selectedDayName} template and past records stay untouched.`
                    : `Editing your recurring ${selectedDayName} template. Past completed snapshots are never modified.`}
                </p>
              </div>

              <div className="inline-flex rounded-control border border-border bg-surface-muted p-0.5 self-start shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setPlanMode('session');
                    setEditingFocus(false);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-control transition-colors ${
                    planMode === 'session' ? 'bg-surface text-ink shadow-card' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  This Day&apos;s Session
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlanMode('template');
                    setEditingFocus(false);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-control transition-colors ${
                    planMode === 'template' ? 'bg-surface text-ink shadow-card' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  Edit {selectedDayName} Template
                </button>
              </div>
            </div>

            {planMode === 'session' ? (
              <>
                {/* Daily Progress Bar */}
                <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border">
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-ink-secondary">
                        Session Progress ({completedCount} / {activeSessionExercises.length} exercises)
                      </span>
                      <span className="font-semibold text-primary-ink">{progressPct}%</span>
                    </div>
                    <div className="h-2 bg-surface-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <Button variant="success" size="sm" onClick={() => handleSetStatus('completed')}>
                      <CheckCircle2 className="w-3.5 h-3.5" /> Complete Day
                    </Button>
                    <Button variant="warning" size="sm" onClick={() => handleSetStatus('rest')}>
                      <Coffee className="w-3.5 h-3.5" /> Rest Day
                    </Button>
                    <Button variant="danger" size="sm" onClick={() => handleSetStatus('skipped')}>
                      <XCircle className="w-3.5 h-3.5" /> Skip Day
                    </Button>
                  </div>
                </div>

                {/* Session Exercises (editable without altering template!) */}
                <div className="mt-4 space-y-2">
                  {activeSessionExercises.length === 0 ? (
                    <EmptyState
                      icon={Calendar}
                      title="No exercises scheduled for this day"
                      description="Add exercises just for today or keep this as a rest day."
                      actionLabel="Add Exercise"
                      onAction={() => setExModal({ open: true, editing: null })}
                    />
                  ) : (
                    activeSessionExercises.map((ex, idx) => (
                      <div
                        key={ex.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-card border border-border bg-surface hover:bg-surface-hover transition-colors"
                      >
                        <label className="flex items-start gap-3 cursor-pointer flex-1 min-w-0">
                          <input
                            type="checkbox"
                            checked={ex.completed}
                            onChange={(e) => {
                              const completed = e.target.checked;
                              const set = (value: boolean) => (prev: AppData) =>
                                workoutService.setExerciseCompleted(prev, selectedDateStr, dayPlan, ex.id, value);
                              updateDataOptimistically(set(completed), (prev) => set(!completed)(prev).optimistic);
                            }}
                            className="mt-0.5 w-4 h-4 rounded border-border-strong text-primary focus:ring-primary"
                          />
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-medium ${
                                ex.completed ? 'line-through text-ink-muted' : 'text-ink'
                              }`}
                            >
                              {ex.name}
                            </p>
                            <p className="text-xs text-ink-muted mt-0.5">
                              {ex.sets} sets × {ex.reps}
                              {ex.weight ? ` • ${ex.weight}` : ''}
                              {ex.duration ? ` • ${ex.duration}` : ''}
                            </p>
                            {ex.notes && (
                              <p className="text-xs text-ink-secondary mt-1">{ex.notes}</p>
                            )}
                          </div>
                        </label>
                        <div className="flex items-center gap-0.5 self-end sm:self-center shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={idx === 0}
                            onClick={() => handleMoveExercise(ex.id, -1)}
                            aria-label="Move exercise up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={idx === activeSessionExercises.length - 1}
                            onClick={() => handleMoveExercise(ex.id, 1)}
                            aria-label="Move exercise down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setExModal({ open: true, editing: ex })}
                            aria-label={`Edit ${ex.name}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleteExTarget(ex)}
                            aria-label={`Remove ${ex.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5 text-danger" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : (
              /* Template Editor View */
              <div className="mt-4 space-y-2">
                {dayPlan.exercises.length === 0 ? (
                  <EmptyState
                    icon={Calendar}
                    title={`No exercises in ${selectedDayName} template`}
                    description="Add default exercises that repeat every week on this day."
                    actionLabel="Add Template Exercise"
                    onAction={() => setExModal({ open: true, editing: null })}
                  />
                ) : (
                  dayPlan.exercises.map((ex, idx) => (
                    <div
                      key={ex.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-card border border-border bg-surface hover:bg-surface-hover"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink">{ex.name}</p>
                        <p className="text-xs text-ink-muted mt-0.5">
                          {ex.sets} sets × {ex.reps}
                          {ex.weight ? ` • ${ex.weight}` : ''}
                          {ex.duration ? ` • ${ex.duration}` : ''}
                        </p>
                        {ex.notes && <p className="text-xs text-ink-secondary mt-1">{ex.notes}</p>}
                      </div>
                      <div className="flex items-center gap-0.5 self-end sm:self-center shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={idx === 0}
                          onClick={() => handleMoveExercise(ex.id, -1)}
                          aria-label="Move up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={idx === dayPlan.exercises.length - 1}
                          onClick={() => handleMoveExercise(ex.id, 1)}
                          aria-label="Move down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setExModal({ open: true, editing: ex })}
                          aria-label={`Edit ${ex.name}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteExTarget(ex)}
                          aria-label={`Delete ${ex.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-danger" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </Card>
        </div>
      ) : (
        /* ---------------- WEEKLY HISTORY TAB ---------------- */
        <div className="space-y-5">
          {/* Month & Year Period Filter */}
          <Card className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setHistoryMonday(addDays(historyMonday, -7))}
              >
                <ChevronLeft className="w-4 h-4" /> Prev Week
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setHistoryMonday(thisMonday)}
              >
                Current Week
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setHistoryMonday(addDays(historyMonday, 7))}
              >
                Next Week <ChevronRight className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter history by month"
                value={historyMonth}
                onChange={(e) => setHistoryMonth(Number(e.target.value))}
                className="h-9 px-2.5 rounded-control border border-border-strong bg-surface text-ink text-xs"
              >
                <option value={0}>All Months</option>
                {MONTHS.map((m, i) => (
                  <option key={m} value={i + 1}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter history by year"
                value={historyYear}
                onChange={(e) => setHistoryYear(Number(e.target.value))}
                className="h-9 px-2.5 rounded-control border border-border-strong bg-surface text-ink text-xs"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          </Card>

          {/* Filtered Period Totals + Week Quick-Picker */}
          <Card className="p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-ink">
                  Period Filter: {historyMonth === 0 ? `All ${historyYear}` : `${MONTHS[historyMonth - 1]} ${historyYear}`}
                </h2>
                <p className="text-xs text-ink-muted">
                  {periodSummary.completed} completed • {periodSummary.rest} rest • {periodSummary.skipped} skipped •{' '}
                  {periodSummary.totalExercisesDone} exercises performed ({periodSummary.completionRate}% of recorded workouts)
                </p>
              </div>
              <span className="text-xs text-ink-muted">
                {periodWeeks.length} matching {periodWeeks.length === 1 ? 'week' : 'weeks'}
              </span>
            </div>
            {periodWeeks.length === 0 ? (
              <p className="text-xs text-ink-muted">No recorded weeks in this period yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {periodWeeks.map((monday) => {
                  const ws = computeWeeklyWorkoutSummary(monday, data.workoutSessions);
                  const active = monday === historyMonday;
                  return (
                    <button
                      key={monday}
                      type="button"
                      onClick={() => setHistoryMonday(monday)}
                      className={`px-3 py-1.5 rounded-control border text-xs transition-colors ${
                        active
                          ? 'bg-primary-soft border-primary text-primary-ink font-semibold'
                          : 'bg-surface border-border text-ink-secondary hover:bg-surface-muted'
                      }`}
                    >
                      {formatDisplayDate(monday, { month: 'short', day: 'numeric' })} –{' '}
                      {formatDisplayDate(addDays(monday, 6), { month: 'short', day: 'numeric' })} ({ws.completed}✓ / {ws.skipped}×)
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Selected Week Summary Strip */}
          <div>
            <h3 className="text-sm font-semibold text-ink mb-2.5">
              Week of {formatDisplayDate(historyMonday)} – {formatDisplayDate(addDays(historyMonday, 6))}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <Card className="p-3">
                <p className="text-[11px] text-ink-muted">Completed Days</p>
                <p className="text-xl font-bold text-success-ink mt-0.5">{weeklySummary.completed}</p>
              </Card>
              <Card className="p-3">
                <p className="text-[11px] text-ink-muted">Rest Days</p>
                <p className="text-xl font-bold text-warning-ink mt-0.5">{weeklySummary.rest}</p>
              </Card>
              <Card className="p-3">
                <p className="text-[11px] text-ink-muted">Skipped Days</p>
                <p className="text-xl font-bold text-danger-ink mt-0.5">{weeklySummary.skipped}</p>
              </Card>
              <Card className="p-3">
                <p className="text-[11px] text-ink-muted">Unrecorded</p>
                <p className="text-xl font-bold text-ink-secondary mt-0.5">{weeklySummary.unrecorded}</p>
              </Card>
              <Card className="p-3">
                <p className="text-[11px] text-ink-muted">Exercises Done</p>
                <p className="text-xl font-bold text-ink mt-0.5">{weeklySummary.totalExercisesDone}</p>
              </Card>
              <Card className="p-3">
                <p className="text-[11px] text-ink-muted">Completion Rate</p>
                <p className="text-xl font-bold text-primary-ink mt-0.5">
                  {weeklySummary.recordedWorkouts > 0 ? `${weeklySummary.completionRate}%` : '—'}
                </p>
                <p className="text-[10px] text-ink-muted">excl. rest &amp; unrecorded</p>
              </Card>
            </div>
          </div>

          {/* 7 Daily Snapshot Rows */}
          <Card className="divide-y divide-border">
            {historyWeekDates.map((dStr, idx) => {
              const s = data.workoutSessions[dStr];
              const doneCount = s ? s.actualExercises.filter((e) => e.completed).length : 0;
              return (
                <div
                  key={dStr}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-ink">
                        {WEEKDAYS[idx]}, {formatDisplayDate(dStr)}
                      </span>
                      <StatusChip status={s ? s.status : 'unrecorded'} size="xs" />
                      {s?.editAudit?.length ? (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-warning-soft text-warning-ink border border-warning-border font-medium">
                          Audited ({s.editAudit.length})
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-ink-muted mt-1">
                      {s
                        ? `${s.focus} • ${doneCount} / ${s.actualExercises.length} actual completed (${s.plannedSnapshot.length} planned)`
                        : 'No workout activity recorded for this date.'}
                    </p>
                  </div>
                  {s && (
                    <Button variant="secondary" size="sm" onClick={() => openSessionDetail(dStr)}>
                      <Eye className="w-3.5 h-3.5" /> Review Snapshot
                    </Button>
                  )}
                </div>
              );
            })}
          </Card>
        </div>
      )}

      {/* Add / Edit Exercise Modal */}
      <ExerciseFormModal
        isOpen={exModal.open}
        editing={exModal.editing}
        contextLabel={
          planMode === 'template'
            ? `Editing recurring ${selectedDayName} template`
            : `Editing ${formatDisplayDate(selectedDateStr)} session only`
        }
        onClose={() => setExModal({ open: false, editing: null })}
        onSave={handleSaveExercise}
      />

      {/* Confirm Delete Exercise */}
      <ConfirmDialog
        isOpen={Boolean(deleteExTarget)}
        onClose={() => setDeleteExTarget(null)}
        onConfirm={() => {
          if (deleteExTarget) handleDeleteExercise(deleteExTarget.id);
        }}
        title="Remove Exercise?"
        message={
          planMode === 'template'
            ? `Remove "${deleteExTarget?.name}" from your recurring ${selectedDayName} template? Past snapshots remain untouched.`
            : `Remove "${deleteExTarget?.name}" from ${formatDisplayDate(selectedDateStr)} only? Your weekly template stays intact.`
        }
        confirmLabel="Remove"
      />

      {/* Historical Snapshot Detail & Audited Unlock Modal */}
      <Modal
        isOpen={Boolean(detailSession)}
        onClose={() => setDetailDate(null)}
        title={detailSession ? `${detailSession.dayName} — ${formatDisplayDate(detailSession.date)}` : 'Snapshot'}
        subtitle={detailSession ? detailSession.focus : undefined}
        size="xl"
      >
        {detailSession && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-control bg-surface-muted border border-border">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <StatusChip status={detailSession.status} />
                <span className="inline-flex items-center gap-1 text-ink-secondary font-medium">
                  {isUnlocked ? (
                    <>
                      <Unlock className="w-3.5 h-3.5 text-warning-ink" /> Unlocked for audited edit
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" /> Read-only historical snapshot
                    </>
                  )}
                </span>
                {detailSession.completedAt && (
                  <span className="text-ink-muted">
                    Completed {formatDisplayDateTime(detailSession.completedAt)}
                  </span>
                )}
              </div>
              {!isUnlocked && (
                <Button variant="secondary" size="xs" onClick={() => setIsUnlocked(true)}>
                  Unlock to Edit Record
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Immutable Planned Snapshot */}
              <div className="border border-border rounded-card p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted mb-3">
                  Original Planned Snapshot (Immutable)
                </h3>
                {detailSession.plannedSnapshot.length === 0 ? (
                  <p className="text-xs text-ink-muted">No planned exercises captured.</p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {detailSession.plannedSnapshot.map((ex) => (
                      <li key={ex.id} className="p-2.5 rounded-control bg-surface-muted">
                        <p className="font-medium text-ink">{ex.name}</p>
                        <p className="text-ink-muted mt-0.5">
                          {ex.sets} × {ex.reps}
                          {ex.weight ? ` • ${ex.weight}` : ''}
                          {ex.duration ? ` • ${ex.duration}` : ''}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Actual Performed (Read-only OR Audited Edit) */}
              <div className="border border-border rounded-card p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted mb-3">
                  Actual Performed Exercises
                </h3>
                {(isUnlocked ? editActualDraft : detailSession.actualExercises).length === 0 ? (
                  <p className="text-xs text-ink-muted">No exercises recorded.</p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {(isUnlocked ? editActualDraft : detailSession.actualExercises).map((ex) => (
                      <li key={ex.id} className="p-2.5 rounded-control border border-border bg-surface space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <label className="flex items-start gap-2 flex-1 min-w-0">
                            {isUnlocked ? (
                              <input
                                type="checkbox"
                                checked={ex.completed}
                                onChange={(e) => updateDraftExercise(ex.id, { completed: e.target.checked })}
                                className="mt-0.5 w-3.5 h-3.5"
                              />
                            ) : (
                              <CheckCircle2
                                className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                                  ex.completed ? 'text-success' : 'text-ink-muted'
                                }`}
                              />
                            )}
                            <span className="font-medium text-ink">{ex.name}</span>
                          </label>
                          {!isUnlocked && (
                            <span className="text-[11px] text-ink-muted shrink-0">
                              {ex.completed ? 'Done' : 'Incomplete'}
                            </span>
                          )}
                        </div>
                        {isUnlocked ? (
                          <div className="grid grid-cols-3 gap-2">
                            <input
                              type="number"
                              min={1}
                              value={ex.sets}
                              onChange={(e) => updateDraftExercise(ex.id, { sets: Number(e.target.value) || 1 })}
                              aria-label={`${ex.name} sets`}
                              className="h-7 px-2 rounded border border-border-strong bg-surface text-ink text-xs"
                              placeholder="Sets"
                            />
                            <input
                              type="text"
                              value={ex.reps}
                              onChange={(e) => updateDraftExercise(ex.id, { reps: e.target.value })}
                              aria-label={`${ex.name} reps`}
                              className="h-7 px-2 rounded border border-border-strong bg-surface text-ink text-xs"
                              placeholder="Reps"
                            />
                            <input
                              type="text"
                              value={ex.weight}
                              onChange={(e) => updateDraftExercise(ex.id, { weight: e.target.value })}
                              aria-label={`${ex.name} weight`}
                              className="h-7 px-2 rounded border border-border-strong bg-surface text-ink text-xs"
                              placeholder="Weight"
                            />
                          </div>
                        ) : (
                          <p className="text-ink-muted">
                            {ex.sets} × {ex.reps}
                            {ex.weight ? ` • ${ex.weight}` : ''}
                            {ex.duration ? ` • ${ex.duration}` : ''}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {isUnlocked ? (
              <div className="space-y-3 border-t border-border pt-4">
                <Textarea
                  label="Session notes"
                  value={editNotesDraft}
                  onChange={(e) => setEditNotesDraft(e.target.value)}
                  rows={2}
                />
                <Input
                  label="Audit reason (required)"
                  value={auditReason}
                  onChange={(e) => setAuditReason(e.target.value)}
                  placeholder="Why are you modifying this historical record?"
                  required
                />
                <div className="flex justify-end gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setIsUnlocked(false)}>
                    Cancel Edit
                  </Button>
                  <Button size="sm" onClick={handleSaveAudit}>
                    Save Audited Changes
                  </Button>
                </div>
              </div>
            ) : (
              detailSession.notes && (
                <div className="p-3 rounded-control bg-surface-muted text-xs text-ink-secondary">
                  <strong className="text-ink">Notes:</strong> {detailSession.notes}
                </div>
              )
            )}

            {/* Audit Trail */}
            <div className="border-t border-border pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted flex items-center gap-1.5 mb-2">
                <History className="w-3.5 h-3.5" /> Audit Log ({detailSession.editAudit?.length || 0})
              </h3>
              {!detailSession.editAudit?.length ? (
                <p className="text-xs text-ink-muted">No post-completion edits recorded.</p>
              ) : (
                <div className="space-y-2">
                  {detailSession.editAudit.map((entry, idx) => (
                    <div key={`${entry.editedAt}_${idx}`} className="p-2.5 rounded-control bg-warning-soft border border-warning-border text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-ink">{entry.note}</span>
                        <span className="text-ink-muted">{formatDisplayDateTime(entry.editedAt)}</span>
                      </div>
                      {entry.changesSummary && (
                        <p className="text-ink-secondary mt-0.5">{entry.changesSummary}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}