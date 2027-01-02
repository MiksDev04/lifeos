import { useMemo, useState } from 'react';
import {
  Plus,
  Target,
  Pencil,
  Trash2,
  TrendingUp,
  History,
  Archive,
  RotateCcw,
  Calendar,
  CheckCircle2,
  Check,
  X,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useApp } from '../../app/AppContext';
import { useToast } from '../../hooks/useToast';
import { usePagination } from '../../hooks/usePagination';
import { GOAL_CATEGORIES, MONTHS } from '../../lib/constants';
import { goalProgressSchema, milestoneSchema, mapZodErrors } from '../../lib/schemas';
import { goalService, isGoalOverdue, type GoalFields } from '../../services/goalService';
import { getAvailableYears } from '../../services/historyService';
import { GoalItem } from '../../types';
import { formatDisplayDate, formatDisplayDateTime, matchesYearMonth, toDateStr } from '../../utils/dateUtils';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/FormControls';
import { StatusChip } from '../../components/ui/StatusChip';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { Tabs } from '../../components/common/Tabs';
import { FilterToolbar } from '../../components/common/FilterToolbar';
import { PaginationBar } from '../../components/common/PaginationBar';
import { EmptyState } from '../../components/common/EmptyState';
import { GoalFormModal } from './GoalFormModal';

type GoalTab = 'active' | 'history';

export function GoalsPage() {
  const { data, updateData, updateDataOptimistically } = useApp();
  const { notify } = useToast();
  const todayStr = toDateStr();

  const [tab, setTab] = useState<GoalTab>('active');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [monthFilter, setMonthFilter] = useState<number>(0);
  const [yearFilter, setYearFilter] = useState<number>(0);

  const [goalModal, setGoalModal] = useState<{ open: boolean; editing: GoalItem | null }>({
    open: false,
    editing: null,
  });
  const [detailGoalId, setDetailGoalId] = useState<string | null>(null);
  const [deleteGoal, setDeleteGoal] = useState<GoalItem | null>(null);

  // Manual progress update state inside detail modal
  const [progressDraft, setProgressDraft] = useState<string>('0');
  const [progressNote, setProgressNote] = useState<string>('');
  const [progressError, setProgressError] = useState<string>('');

  // Milestone inline CRUD inside detail modal
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneError, setNewMilestoneError] = useState('');
  const [editingMs, setEditingMs] = useState<{ id: string; title: string } | null>(null);

  const years = useMemo(() => getAvailableYears(data), [data]);
  const detailGoal = useMemo(
    () => (detailGoalId ? data.goals.find((g) => g.id === detailGoalId) ?? null : null),
    [data.goals, detailGoalId]
  );

  const upcomingDeadlines = useMemo(
    () =>
      data.goals
        .filter((g) => g.status === 'active' && g.targetDate >= todayStr)
        .sort((a, b) => a.targetDate.localeCompare(b.targetDate))
        .slice(0, 3),
    [data.goals, todayStr]
  );

  const recentlyCompleted = useMemo(
    () =>
      data.goals
        .filter((g) => g.status === 'completed')
        .sort((a, b) => (b.completedAt || b.updatedAt).localeCompare(a.completedAt || a.updatedAt))
        .slice(0, 3),
    [data.goals]
  );

  const filteredGoals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.goals
      .filter((g) => {
        const overdue = isGoalOverdue(g, todayStr);
        if (tab === 'active' && g.status !== 'active') return false;
        if (tab === 'history' && g.status === 'active' && statusFilter !== 'Overdue' && statusFilter !== 'Active') {
          // Goal History tab shows completed, archived, and overdue (plus all if user explicitly filters)
          if (!overdue && statusFilter === 'All') return false;
        }
        if (q && !`${g.title} ${g.description} ${g.category}`.toLowerCase().includes(q)) return false;
        if (categoryFilter !== 'All' && g.category !== categoryFilter) return false;

        if (statusFilter === 'Active' && (g.status !== 'active' || overdue)) return false;
        if (statusFilter === 'Overdue' && !overdue) return false;
        if (statusFilter === 'Completed' && g.status !== 'completed') return false;
        if (statusFilter === 'Archived' && g.status !== 'archived') return false;

        const refDate = tab === 'history' ? g.completedAt || g.updatedAt : g.targetDate;
        if ((monthFilter !== 0 || yearFilter !== 0) && !matchesYearMonth(refDate, yearFilter, monthFilter)) {
          return false;
        }
        return true;
      })
      .sort((a, b) =>
        tab === 'active'
          ? a.targetDate.localeCompare(b.targetDate)
          : (b.completedAt || b.updatedAt).localeCompare(a.completedAt || a.updatedAt)
      );
  }, [data.goals, tab, search, statusFilter, categoryFilter, monthFilter, yearFilter, todayStr]);

  const pagination = usePagination(
    filteredGoals,
    data.settings.defaultPageSize,
    [tab, search, statusFilter, categoryFilter, monthFilter, yearFilter]
  );

  const detailHistory = useMemo(
    () =>
      detailGoal
        ? data.goalProgressHistory
          .filter((h) => h.goalId === detailGoal.id)
          .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
        : [],
    [data.goalProgressHistory, detailGoal]
  );

  const openDetail = (g: GoalItem) => {
    setDetailGoalId(g.id);
    setProgressDraft(String(g.progress));
    setProgressNote('');
    setProgressError('');
    setNewMilestoneTitle('');
    setNewMilestoneError('');
    setEditingMs(null);
  };

  const handleSaveGoal = (fields: GoalFields) => {
    updateData((prev) => goalService.saveGoal(prev, goalModal.editing?.id ?? null, fields));
    notify(goalModal.editing ? 'Goal updated (progress history preserved).' : 'Goal created.', 'success');
  };

  const handleUpdateProgress = () => {
    if (!detailGoal) return;
    const parsed = goalProgressSchema.safeParse({
      progress: progressDraft,
      note: progressNote,
    });
    if (!parsed.success) {
      const errs = mapZodErrors(parsed.error);
      setProgressError(errs.progress || errs.note || 'Invalid progress update.');
      return;
    }
    updateData((prev) =>
      goalService.updateProgress(prev, detailGoal.id, parsed.data.progress, parsed.data.note)
    );
    setProgressNote('');
    setProgressError('');
    notify('Progress entry logged to history.', 'success');
  };

  const handleAddMilestone = () => {
    if (!detailGoal) return;
    const parsed = milestoneSchema.safeParse({ title: newMilestoneTitle });
    if (!parsed.success) {
      setNewMilestoneError(mapZodErrors(parsed.error).title || 'Milestone title is required.');
      return;
    }
    updateData((prev) => goalService.addMilestone(prev, detailGoal.id, parsed.data.title));
    setNewMilestoneTitle('');
    setNewMilestoneError('');
    notify('Milestone added.', 'success');
  };

  const handleSaveMilestoneEdit = () => {
    if (!detailGoal || !editingMs) return;
    const parsed = milestoneSchema.safeParse({ title: editingMs.title });
    if (!parsed.success) {
      notify('Milestone title cannot be empty.', 'warning');
      return;
    }
    updateData((prev) => goalService.editMilestone(prev, detailGoal.id, editingMs.id, parsed.data.title));
    setEditingMs(null);
    notify('Milestone updated.', 'success');
  };

  const handleToggleMs = (goal: GoalItem, msId: string) => {
    const completed = !goal.milestones.find((m) => m.id === msId)?.completed;
    const set = (value: boolean) => () => goalService.setMilestoneCompleted(goal.id, msId, value);
    updateDataOptimistically(set(completed), () => set(!completed)().optimistic);
    const updatedGoal = goal.milestones.map((m) => (m.id === msId ? { ...m, completed: !m.completed } : m));
    const done = updatedGoal.filter((m) => m.completed).length;
    const pct = Math.round((done / updatedGoal.length) * 100);
    if (detailGoalId === goal.id) setProgressDraft(String(pct));
    notify(`Milestone updated — progress logged (${pct}%).`, 'success');
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setCategoryFilter('All');
    setMonthFilter(0);
    setYearFilter(0);
  };

  const activeCount = data.goals.filter((g) => g.status === 'active').length;
  const historyCount = data.goals.filter((g) => g.status !== 'active' || isGoalOverdue(g, todayStr)).length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Goals"
        subtitle="Track measurable milestones, historical progress updates, and accomplishments."
        actions={
          <Button onClick={() => setGoalModal({ open: true, editing: null })}>
            <Plus className="w-4 h-4" /> Add Goal
          </Button>
        }
      />

      {/* Upcoming Deadlines & Recently Completed Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-muted flex items-center gap-1.5 mb-3">
            <Calendar className="w-3.5 h-3.5 text-primary" /> Upcoming Deadlines
          </h2>
          {upcomingDeadlines.length === 0 ? (
            <p className="text-xs text-ink-muted">No upcoming active goal deadlines.</p>
          ) : (
            <div className="divide-y divide-border">
              {upcomingDeadlines.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => openDetail(g)}
                  className="w-full py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-left hover:text-primary-ink"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-ink truncate">{g.title}</p>
                    <p className="text-[11px] text-ink-muted">{g.category} • {g.progress}%</p>
                  </div>
                  <span className="text-[11px] font-medium text-ink-secondary shrink-0">
                    {formatDisplayDate(g.targetDate, { month: 'short', day: 'numeric' })}
                  </span>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-muted flex items-center gap-1.5 mb-3">
            <CheckCircle2 className="w-3.5 h-3.5 text-success" /> Recently Completed
          </h2>
          {recentlyCompleted.length === 0 ? (
            <p className="text-xs text-ink-muted">Completed goals will appear here.</p>
          ) : (
            <div className="divide-y divide-border">
              {recentlyCompleted.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => openDetail(g)}
                  className="w-full py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-left hover:text-primary-ink"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-ink truncate">{g.title}</p>
                    <p className="text-[11px] text-ink-muted">{g.category}</p>
                  </div>
                  <span className="text-[11px] font-medium text-success-ink shrink-0">
                    {formatDisplayDate(g.completedAt || g.updatedAt, { month: 'short', day: 'numeric' })}
                  </span>
                </button>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Tabs
        active={tab}
        onChange={(next) => {
          setTab(next);
          setStatusFilter('All');
        }}
        tabs={[
          { id: 'active', label: 'Active Goals', badge: activeCount },
          { id: 'history', label: 'Goal History', badge: historyCount },
        ]}
      />

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search goals by title, description, or category..."
        onReset={resetFilters}
      >
        <select
          aria-label="Filter goals by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 px-2.5 rounded-control border border-border-strong bg-surface text-ink text-xs"
        >
          <option value="All">All Statuses</option>
          {tab === 'active' ? (
            <>
              <option value="Active">On Track</option>
              <option value="Overdue">Overdue</option>
            </>
          ) : (
            <>
              <option value="Completed">Completed</option>
              <option value="Overdue">Overdue</option>
              <option value="Archived">Archived</option>
            </>
          )}
        </select>

        <select
          aria-label="Filter goals by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-9 px-2.5 rounded-control border border-border-strong bg-surface text-ink text-xs"
        >
          <option value="All">All Categories</option>
          {GOAL_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter goals by month"
          value={monthFilter}
          onChange={(e) => setMonthFilter(Number(e.target.value))}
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
          aria-label="Filter goals by year"
          value={yearFilter}
          onChange={(e) => setYearFilter(Number(e.target.value))}
          className="h-9 px-2.5 rounded-control border border-border-strong bg-surface text-ink text-xs"
        >
          <option value={0}>All Years</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </FilterToolbar>

      {pagination.pagedItems.length === 0 ? (
        <EmptyState
          icon={tab === 'active' ? Target : History}
          title={tab === 'active' ? 'No active goals match' : 'No historical goals match'}
          description="Create a new goal or clear your filters."
          actionLabel={tab === 'active' ? 'Add Goal' : undefined}
          onAction={tab === 'active' ? () => setGoalModal({ open: true, editing: null }) : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {pagination.pagedItems.map((g) => {
            const overdue = isGoalOverdue(g, todayStr);
            const displayStatus = g.status === 'completed' ? 'completed' : g.status === 'archived' ? 'archived' : overdue ? 'overdue' : 'active';
            return (
              <Card key={g.id} className="p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <StatusChip status={displayStatus} size="xs" />
                      <span className="text-[11px] text-ink-muted">{g.category}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openDetail(g)}
                      className="text-base font-semibold text-ink hover:text-primary-ink text-left"
                    >
                      {g.title}
                    </button>
                    <p className="text-xs text-ink-muted mt-0.5">
                      Target: {formatDisplayDate(g.targetDate)}
                      {g.completedAt ? ` • Completed ${formatDisplayDate(g.completedAt)}` : ''}
                    </p>
                  </div>
                  <span className="text-lg font-bold text-primary-ink shrink-0">{g.progress}%</span>
                </div>

                {g.description && <p className="text-xs text-ink-secondary line-clamp-2">{g.description}</p>}

                <div className="h-2 rounded-full bg-surface-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${g.status === 'completed' ? 'bg-success' : overdue ? 'bg-danger' : 'bg-primary'
                      }`}
                    style={{ width: `${g.progress}%` }}
                  />
                </div>

                {g.milestones.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {g.milestones.slice(0, 3).map((ms) => (
                      <label key={ms.id} className="flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={ms.completed}
                          onChange={() => handleToggleMs(g, ms.id)}
                          className="w-3.5 h-3.5 rounded border-border-strong text-primary"
                        />
                        <span className={ms.completed ? 'line-through text-ink-muted' : 'text-ink-secondary'}>
                          {ms.title}
                        </span>
                      </label>
                    ))}
                    {g.milestones.length > 3 && (
                      <p className="text-[11px] text-ink-muted">
                        +{g.milestones.length - 3} more milestones
                      </p>
                    )}
                  </div>
                )}

                <div className="mt-auto pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2">
                  <Button variant="secondary" size="xs" onClick={() => openDetail(g)}>
                    <TrendingUp className="w-3.5 h-3.5" /> Milestones &amp; History
                  </Button>
                  <div className="flex items-center gap-1">
                    {g.status === 'completed' && (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => {
                          updateData((prev) => goalService.reopenGoal(prev, g.id));
                          notify('Goal reopened (previous completion kept in history).', 'info');
                        }}
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Reopen
                      </Button>
                    )}
                    {g.status === 'archived' ? (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => {
                          updateData((prev) => goalService.restoreGoal(prev, g.id));
                          notify('Goal restored from archive.', 'success');
                        }}
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Restore
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          updateData((prev) => goalService.archiveGoal(prev, g.id));
                          notify('Goal archived.', 'info');
                        }}
                        aria-label={`Archive ${g.title}`}
                      >
                        <Archive className="w-4 h-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setGoalModal({ open: true, editing: g })}
                      aria-label={`Edit ${g.title}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteGoal(g)}
                      aria-label={`Delete ${g.title}`}
                    >
                      <Trash2 className="w-4 h-4 text-danger" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <PaginationBar
        page={pagination.page}
        totalPages={pagination.totalPages}
        totalItems={pagination.totalItems}
        pageSize={pagination.pageSize}
        onPageChange={pagination.setPage}
        onPageSizeChange={pagination.setPageSize}
      />

      <GoalFormModal
        isOpen={goalModal.open}
        editing={goalModal.editing}
        onClose={() => setGoalModal({ open: false, editing: null })}
        onSave={handleSaveGoal}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteGoal)}
        onClose={() => setDeleteGoal(null)}
        onConfirm={() => {
          if (!deleteGoal) return;
          updateData((prev) => goalService.deleteGoal(prev, deleteGoal.id));
          if (detailGoalId === deleteGoal.id) setDetailGoalId(null);
          notify('Goal and its progress history deleted.', 'info');
        }}
        title="Delete Goal?"
        message={`Deleting "${deleteGoal?.title}" will permanently remove the goal and all recorded progress entries. Consider archiving instead to retain history.`}
        confirmLabel="Delete Goal"
      />

      {/* Goal Detail, Milestone CRUD & Progress History Modal */}
      <Modal
        isOpen={Boolean(detailGoal)}
        onClose={() => setDetailGoalId(null)}
        title={detailGoal?.title || 'Goal Details'}
        subtitle={detailGoal ? `${detailGoal.category} • Target ${formatDisplayDate(detailGoal.targetDate)}` : undefined}
        size="xl"
      >
        {detailGoal && (
          <div className="space-y-6">
            {/* Manual Progress Update */}
            <div className="p-4 rounded-card bg-surface-muted border border-border space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-ink">Log Progress Update</h3>
                <StatusChip
                  status={
                    detailGoal.status === 'completed'
                      ? 'completed'
                      : detailGoal.status === 'archived'
                        ? 'archived'
                        : isGoalOverdue(detailGoal, todayStr)
                          ? 'overdue'
                          : 'active'
                  }
                  size="xs"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-3 items-center">
                <Input
                  label="Progress (%)"
                  type="number"
                  min={0}
                  max={100}
                  value={progressDraft}
                  onChange={(e) => {
                    setProgressDraft(e.target.value);
                    setProgressError('');
                  }}
                  error={progressError}
                />
                <div className="pt-5">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Number(progressDraft) || 0}
                    onChange={(e) => setProgressDraft(e.target.value)}
                    aria-label="Progress slider"
                    className="w-full accent-primary"
                  />
                </div>
              </div>
              <Textarea
                label="Update note (optional)"
                value={progressNote}
                onChange={(e) => setProgressNote(e.target.value)}
                placeholder="What moved this goal forward?"
                rows={2}
              />
              <div className="flex justify-end">
                <Button size="sm" onClick={handleUpdateProgress}>
                  Save Progress Entry
                </Button>
              </div>
            </div>

            {/* Full Milestone CRUD */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-ink">
                Milestones ({detailGoal.milestones.filter((m) => m.completed).length} / {detailGoal.milestones.length})
              </h3>
              <div className="flex flex-col sm:flex-row gap-2 items-start">
                <div className="flex-1 w-full">
                  <Input
                    placeholder="Add a measurable milestone..."
                    value={newMilestoneTitle}
                    onChange={(e) => {
                      setNewMilestoneTitle(e.target.value);
                      setNewMilestoneError('');
                    }}
                    error={newMilestoneError}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddMilestone();
                      }
                    }}
                  />
                </div>
                <Button size="sm" className="h-10 shrink-0" onClick={handleAddMilestone}>
                  <Plus className="w-4 h-4" /> Add Milestone
                </Button>
              </div>

              {detailGoal.milestones.length === 0 ? (
                <p className="text-xs text-ink-muted">No milestones yet. Add one above to track progress step-by-step.</p>
              ) : (
                <div className="divide-y divide-border border border-border rounded-card">
                  {detailGoal.milestones.map((ms) => {
                    const isEditing = editingMs?.id === ms.id;
                    return (
                      <div key={ms.id} className="p-3 flex items-center justify-between gap-2">
                        {isEditing ? (
                          <div className="flex-1 flex items-center gap-2">
                            <input
                              type="text"
                              value={editingMs.title}
                              onChange={(e) => setEditingMs({ ...editingMs, title: e.target.value })}
                              className="flex-1 h-8 px-2.5 rounded-control border border-border-strong bg-surface text-ink text-xs"
                            />
                            <Button size="icon" variant="success" onClick={handleSaveMilestoneEdit} aria-label="Save milestone">
                              <Check className="w-3.5 h-3.5" />
                            </Button>
                            <Button size="icon" variant="secondary" onClick={() => setEditingMs(null)} aria-label="Cancel milestone edit">
                              <X className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        ) : (
                          <>
                            <label className="flex items-start gap-2.5 flex-1 min-w-0 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={ms.completed}
                                onChange={() => handleToggleMs(detailGoal, ms.id)}
                                className="mt-0.5 w-4 h-4 rounded border-border-strong text-primary"
                              />
                              <div className="min-w-0">
                                <p className={`text-xs font-medium ${ms.completed ? 'line-through text-ink-muted' : 'text-ink'}`}>
                                  {ms.title}
                                </p>
                                {ms.completedAt && (
                                  <p className="text-[11px] text-ink-muted">
                                    Completed {formatDisplayDateTime(ms.completedAt)}
                                  </p>
                                )}
                              </div>
                            </label>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setEditingMs({ id: ms.id, title: ms.title })}
                                aria-label="Edit milestone"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  updateData((prev) => goalService.deleteMilestone(prev, detailGoal.id, ms.id));
                                  notify('Milestone removed.', 'info');
                                }}
                                aria-label="Delete milestone"
                              >
                                <Trash2 className="w-3.5 h-3.5 text-danger" />
                              </Button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Progress Trend Chart */}
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-ink">Progress Trend</h3>
              {detailHistory.length < 2 ? (
                <p className="text-xs text-ink-muted">Log at least two progress entries to view a trend chart.</p>
              ) : (
                <div className="h-52 border border-border rounded-card p-3 bg-surface">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={detailHistory.map((h) => ({
                        date: formatDisplayDate(h.timestamp, { month: 'short', day: 'numeric' }),
                        Progress: h.newProgress,
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                      <XAxis dataKey="date" tick={{ fill: 'var(--chart-tick)', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fill: 'var(--chart-tick)', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--chart-tooltip-bg)',
                          border: '1px solid var(--chart-tooltip-border)',
                          borderRadius: '8px',
                          color: 'var(--chart-tooltip-ink)',
                          fontSize: '12px',
                        }}
                      />
                      <Line type="monotone" dataKey="Progress" stroke="#2563eb" strokeWidth={2} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Historical Timeline */}
            <div className="space-y-2 border-t border-border pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Progress History ({detailHistory.length})
              </h3>
              {detailHistory.length === 0 ? (
                <p className="text-xs text-ink-muted">No recorded history yet.</p>
              ) : (
                <ol className="space-y-2.5 border-l-2 border-border pl-4">
                  {[...detailHistory].reverse().map((entry) => (
                    <li key={entry.id} className="relative text-xs">
                      <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-primary border-2 border-surface" />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-ink">
                          {entry.previousProgress}% → {entry.newProgress}%{' '}
                          <span className="font-normal text-ink-muted capitalize">({entry.eventType})</span>
                        </span>
                        <span className="text-ink-muted">{formatDisplayDateTime(entry.timestamp)}</span>
                      </div>
                      <p className="text-ink-secondary mt-0.5">{entry.note}</p>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
