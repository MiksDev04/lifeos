import { useMemo, useState } from 'react';
import {
  Plus,
  Pin,
  Pencil,
  Trash2,
  Archive,
  RotateCcw,
  History,
  CheckCircle2,
  Clock,
  CheckSquare,
} from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { useToast } from '../../hooks/useToast';
import { usePagination } from '../../hooks/usePagination';
import { MONTHS, TASK_CATEGORIES } from '../../lib/constants';
import { taskService, type TaskFields } from '../../services/taskService';
import { getAvailableYears } from '../../services/historyService';
import { TaskItem, TaskPriority, TaskStatus } from '../../types';
import { formatDisplayDate, formatDisplayDateTime, matchesYearMonth, toDateStr } from '../../utils/dateUtils';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StatusChip } from '../../components/ui/StatusChip';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { Tabs } from '../../components/common/Tabs';
import { FilterToolbar } from '../../components/common/FilterToolbar';
import { PaginationBar } from '../../components/common/PaginationBar';
import { EmptyState } from '../../components/common/EmptyState';
import { TaskFormModal } from './TaskFormModal';

type TaskTab = 'active' | 'history';
type SortOption = 'dueDate' | 'priority' | 'updated' | 'title';

const PRIORITY_RANK: Record<TaskPriority, number> = { High: 0, Medium: 1, Low: 2 };

export function TasksPage() {
  const { data, updateData } = useApp();
  const { notify } = useToast();
  const todayStr = toDateStr();

  const [tab, setTab] = useState<TaskTab>('active');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState<SortOption>('dueDate');
  const [monthFilter, setMonthFilter] = useState<number>(0);
  const [yearFilter, setYearFilter] = useState<number>(0);

  const [taskModal, setTaskModal] = useState<{ open: boolean; editing: TaskItem | null }>({
    open: false,
    editing: null,
  });
  const [detailTask, setDetailTask] = useState<TaskItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TaskItem | null>(null);

  const years = useMemo(() => getAvailableYears(data), [data]);

  const activeFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = data.tasks.filter((t) => {
      if (t.archived || t.status === 'Completed') return false;
      if (q && !`${t.title} ${t.description} ${t.category}`.toLowerCase().includes(q)) return false;
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
      return true;
    });
    return list.sort((a, b) => {
      if (sortBy === 'priority') return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      if (sortBy === 'updated') return b.updatedAt.localeCompare(a.updatedAt);
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      return a.dueDate.localeCompare(b.dueDate);
    });
  }, [data.tasks, search, statusFilter, priorityFilter, categoryFilter, sortBy]);

  const pinnedTasks = useMemo(() => activeFiltered.filter((t) => t.pinned), [activeFiltered]);
  const unpinnedTasks = useMemo(() => activeFiltered.filter((t) => !t.pinned), [activeFiltered]);

  const historyFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.tasks
      .filter((t) => {
        if (t.status !== 'Completed' && !t.archived) return false;
        if (q && !`${t.title} ${t.description} ${t.category}`.toLowerCase().includes(q)) return false;
        if (statusFilter === 'Completed' && (t.status !== 'Completed' || t.archived)) return false;
        if (statusFilter === 'Archived' && !t.archived) return false;
        if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
        const refDate = t.completedAt || t.updatedAt;
        if ((monthFilter !== 0 || yearFilter !== 0) && !matchesYearMonth(refDate, yearFilter, monthFilter)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (b.completedAt || b.updatedAt).localeCompare(a.completedAt || a.updatedAt));
  }, [data.tasks, search, statusFilter, categoryFilter, monthFilter, yearFilter]);

  const activePagination = usePagination(
    unpinnedTasks,
    data.settings.defaultPageSize,
    [search, statusFilter, priorityFilter, categoryFilter, sortBy, tab]
  );

  const historyPagination = usePagination(
    historyFiltered,
    data.settings.defaultPageSize,
    [search, statusFilter, categoryFilter, monthFilter, yearFilter, tab]
  );

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setPriorityFilter('All');
    setCategoryFilter('All');
    setSortBy('dueDate');
    setMonthFilter(0);
    setYearFilter(0);
  };

  const handleSaveTask = (fields: TaskFields) => {
    updateData((prev) => taskService.saveTask(prev, taskModal.editing, fields));
    notify(taskModal.editing ? 'Task updated.' : 'Task created.', 'success');
  };

  const handleStatusChange = (task: TaskItem, nextStatus: TaskStatus) => {
    updateData((prev) => taskService.transitionStatus(prev, task.id, nextStatus));
    notify(`Task moved to ${nextStatus}.`, nextStatus === 'Completed' ? 'success' : 'info');
  };

  const renderTaskRow = (t: TaskItem) => {
    const isOverdue = !t.archived && t.status !== 'Completed' && t.dueDate < todayStr;
    return (
      <div
        key={t.id}
        className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-surface-hover transition-colors"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            {t.pinned && !t.archived && t.status !== 'Completed' && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-primary-soft text-primary-ink border border-info-border">
                <Pin className="w-3 h-3" /> Pinned
              </span>
            )}
            <button
              type="button"
              onClick={() => setDetailTask(t)}
              className="text-sm font-semibold text-ink hover:text-primary-ink text-left"
            >
              {t.title}
            </button>
            <StatusChip status={t.archived ? 'archived' : t.status} size="xs" />
            <StatusChip status={t.priority} size="xs" />
            {isOverdue && <StatusChip status="overdue" size="xs" />}
          </div>
          {t.description && (
            <p className="text-xs text-ink-secondary line-clamp-1">{t.description}</p>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-muted">
            <span>{t.category}</span>
            <span>Due: {formatDisplayDate(t.dueDate)}</span>
            {t.completedAt && <span>Last completed: {formatDisplayDate(t.completedAt)}</span>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 shrink-0">
          {!t.archived && t.status !== 'Completed' && (
            <>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  updateData((prev) => taskService.togglePin(prev, t.id));
                  notify(t.pinned ? 'Task unpinned.' : 'Task pinned.', 'info');
                }}
                aria-label={t.pinned ? 'Unpin task' : 'Pin task'}
              >
                <Pin className={`w-4 h-4 ${t.pinned ? 'text-primary fill-current' : ''}`} />
              </Button>
              {t.status === 'Pending' ? (
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() => handleStatusChange(t, 'In Progress')}
                >
                  <Clock className="w-3 h-3" /> Start
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() => handleStatusChange(t, 'Pending')}
                >
                  Pause
                </Button>
              )}
              <Button
                variant="success"
                size="xs"
                onClick={() => handleStatusChange(t, 'Completed')}
              >
                <CheckCircle2 className="w-3 h-3" /> Done
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setTaskModal({ open: true, editing: t })}
                aria-label={`Edit ${t.title}`}
              >
                <Pencil className="w-4 h-4" />
              </Button>
            </>
          )}

          {(t.status === 'Completed' || t.archived) && (
            <Button
              variant="secondary"
              size="xs"
              onClick={() => {
                updateData((prev) => taskService.restoreTask(prev, t.id));
                notify('Task restored to active list.', 'success');
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" /> Restore
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDetailTask(t)}
            aria-label="View task history"
          >
            <History className="w-4 h-4" />
          </Button>

          {!t.archived && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                updateData((prev) => taskService.archiveTask(prev, t.id));
                notify('Task archived.', 'info');
              }}
              aria-label={`Archive ${t.title}`}
            >
              <Archive className="w-4 h-4" />
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDeleteTarget(t)}
            aria-label={`Delete ${t.title}`}
          >
            <Trash2 className="w-4 h-4 text-danger" />
          </Button>
        </div>
      </div>
    );
  };

  const activeCount = data.tasks.filter((t) => !t.archived && t.status !== 'Completed').length;
  const historyCount = data.tasks.filter((t) => t.status === 'Completed' || t.archived).length;
  const detailEvents = detailTask
    ? data.taskEvents
        .filter((ev) => ev.taskId === detailTask.id)
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    : [];

  return (
    <div>
      <PageHeader
        title="Tasks"
        subtitle="Prioritize pinned responsibilities, manage workflows, and review complete task history."
        actions={
          <Button onClick={() => setTaskModal({ open: true, editing: null })}>
            <Plus className="w-4 h-4" /> Create Task
          </Button>
        }
      />

      <Tabs
        active={tab}
        onChange={(next) => {
          setTab(next);
          setStatusFilter('All');
        }}
        tabs={[
          { id: 'active', label: 'Active Tasks', badge: activeCount },
          { id: 'history', label: 'Task History', badge: historyCount },
        ]}
      />

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search tasks by title, description, or category..."
        onReset={resetFilters}
      >
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 px-2.5 rounded-control border border-border-strong bg-surface text-ink text-xs"
        >
          <option value="All">All Statuses</option>
          {tab === 'active' ? (
            <>
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
            </>
          ) : (
            <>
              <option value="Completed">Completed</option>
              <option value="Archived">Archived</option>
            </>
          )}
        </select>

        {tab === 'active' && (
          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-9 px-2.5 rounded-control border border-border-strong bg-surface text-ink text-xs"
          >
            <option value="All">All Priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        )}

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-9 px-2.5 rounded-control border border-border-strong bg-surface text-ink text-xs"
        >
          <option value="All">All Categories</option>
          {TASK_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {tab === 'active' ? (
          <select
            aria-label="Sort tasks"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="h-9 px-2.5 rounded-control border border-border-strong bg-surface text-ink text-xs font-medium"
          >
            <option value="dueDate">Sort: Due Date</option>
            <option value="priority">Sort: Priority</option>
            <option value="updated">Sort: Recently Updated</option>
            <option value="title">Sort: Title (A–Z)</option>
          </select>
        ) : (
          <>
            <select
              aria-label="Filter history by month"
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
              aria-label="Filter history by year"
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
          </>
        )}
      </FilterToolbar>

      {tab === 'active' ? (
        <div className="space-y-5">
          {pinnedTasks.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-muted mb-2">
                Pinned Tasks ({pinnedTasks.length})
              </h2>
              <Card className="divide-y divide-border border-info-border">
                {pinnedTasks.map(renderTaskRow)}
              </Card>
            </div>
          )}

          <div>
            {pinnedTasks.length > 0 && (
              <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-muted mb-2">
                Other Active Tasks ({unpinnedTasks.length})
              </h2>
            )}
            {pinnedTasks.length === 0 && unpinnedTasks.length === 0 ? (
              <EmptyState
                icon={CheckSquare}
                title="No active tasks found"
                description="Create a new task or adjust your active filters."
                actionLabel="Create Task"
                onAction={() => setTaskModal({ open: true, editing: null })}
              />
            ) : (
              unpinnedTasks.length > 0 && (
                <Card className="divide-y divide-border">
                  {activePagination.pagedItems.map(renderTaskRow)}
                </Card>
              )
            )}
            <PaginationBar
              page={activePagination.page}
              totalPages={activePagination.totalPages}
              totalItems={activePagination.totalItems}
              pageSize={activePagination.pageSize}
              onPageChange={activePagination.setPage}
              onPageSizeChange={activePagination.setPageSize}
            />
          </div>
        </div>
      ) : (
        <div>
          {historyPagination.pagedItems.length === 0 ? (
            <EmptyState
              icon={History}
              title="No task history matches"
              description="Completed and archived tasks will appear here chronologically."
            />
          ) : (
            <Card className="divide-y divide-border">
              {historyPagination.pagedItems.map(renderTaskRow)}
            </Card>
          )}
          <PaginationBar
            page={historyPagination.page}
            totalPages={historyPagination.totalPages}
            totalItems={historyPagination.totalItems}
            pageSize={historyPagination.pageSize}
            onPageChange={historyPagination.setPage}
            onPageSizeChange={historyPagination.setPageSize}
          />
        </div>
      )}

      <TaskFormModal
        isOpen={taskModal.open}
        editing={taskModal.editing}
        onClose={() => setTaskModal({ open: false, editing: null })}
        onSave={handleSaveTask}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          updateData((prev) => taskService.permanentlyDelete(prev, deleteTarget.id));
          notify('Task and its history permanently deleted.', 'info');
        }}
        title="Permanently Delete Task?"
        message={`Deleting "${deleteTarget?.title}" will permanently remove this task and ALL of its historical activity events. Consider archiving instead to preserve history.`}
        confirmLabel="Permanently Delete"
      />

      {/* Activity Timeline Modal */}
      <Modal
        isOpen={Boolean(detailTask)}
        onClose={() => setDetailTask(null)}
        title={detailTask?.title || 'Task Timeline'}
        subtitle={detailTask ? `${detailTask.category} • Due ${formatDisplayDate(detailTask.dueDate)}` : undefined}
        size="md"
      >
        {detailTask && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <StatusChip status={detailTask.archived ? 'archived' : detailTask.status} />
              <StatusChip status={detailTask.priority} />
            </div>
            {detailTask.description && (
              <p className="text-sm text-ink-secondary">{detailTask.description}</p>
            )}
            <div className="border-t border-border pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted mb-3">
                Activity History ({detailEvents.length})
              </h3>
              {detailEvents.length === 0 ? (
                <p className="text-xs text-ink-muted">No activity events recorded yet.</p>
              ) : (
                <ol className="space-y-2.5 border-l-2 border-border pl-4">
                  {detailEvents.map((ev) => (
                    <li key={ev.id} className="relative text-xs">
                      <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-primary border-2 border-surface" />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-ink capitalize">
                          {ev.type.replace('_', ' ')}
                        </span>
                        <span className="text-ink-muted">{formatDisplayDateTime(ev.timestamp)}</span>
                      </div>
                      <p className="text-ink-secondary mt-0.5">{ev.note}</p>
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
