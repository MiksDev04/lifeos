import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dumbbell,
  Clock,
  CheckCircle2,
  Target,
  Library,
  Calendar,
  History,
  ArrowRight,
  BarChart3,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useApp } from '../../app/AppContext';
import { MONTHS } from '../../lib/constants';
import {
  getAvailableYears,
  getDashboardMetrics,
  type DashboardActivityItem,
} from '../../services/historyService';
import { formatDisplayDate, formatDisplayDateTime } from '../../utils/dateUtils';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { StatusChip } from '../../components/ui/StatusChip';
import { PageHeader } from '../../components/common/PageHeader';
import { EmptyState } from '../../components/common/EmptyState';

const RECENT_ACTIVITY_LIMIT = 7;

function ActivityList({ items }: { items: DashboardActivityItem[] }) {
  return (
    <div className="divide-y divide-border">
      {items.map((act) => (
        <div key={act.id} className="py-2.5 first:pt-0 last:pb-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-ink truncate">{act.title}</p>
            <span className="text-[10px] uppercase tracking-wide text-ink-muted shrink-0">
              {act.kind}
            </span>
          </div>
          <p className="text-[11px] text-ink-secondary mt-0.5 line-clamp-1">{act.subtitle}</p>
          <p className="text-[10px] text-ink-muted mt-0.5">{formatDisplayDateTime(act.timestamp)}</p>
        </div>
      ))}
    </div>
  );
}

export function DashboardPage() {
  const { data } = useApp();
  const navigate = useNavigate();
  const now = new Date();

  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1); // 0 = All Months
  const [isActivityOpen, setActivityOpen] = useState(false);

  const years = useMemo(() => getAvailableYears(data), [data]);
  const metrics = useMemo(
    () => getDashboardMetrics(data, selectedYear, selectedMonth),
    [data, selectedYear, selectedMonth]
  );

  const periodLabel =
    selectedMonth === 0 ? String(selectedYear) : `${MONTHS[selectedMonth - 1]} ${selectedYear}`;

  const tooltipStyle = {
    backgroundColor: 'var(--chart-tooltip-bg)',
    border: '1px solid var(--chart-tooltip-border)',
    borderRadius: '8px',
    color: 'var(--chart-tooltip-ink)',
    fontSize: '12px',
  };

  return (
    <>
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        subtitle={`Real-time productivity summary for ${periodLabel}.`}
        actions={
          <div className="flex items-center gap-2">
            <select
              aria-label="Filter dashboard by month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="h-9 px-3 rounded-control border border-border-strong bg-surface text-ink text-xs font-medium"
            >
              <option value={0}>All Months</option>
              {MONTHS.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter dashboard by year"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="h-9 px-3 rounded-control border border-border-strong bg-surface text-ink text-xs font-medium"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        }
      />

      {/* 5 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between text-ink-muted mb-2">
            <span className="text-xs font-medium">Completed Workouts</span>
            <Dumbbell className="w-4 h-4 text-primary" />
          </div>
          <p className="text-2xl font-bold text-ink">{metrics.completedWorkouts}</p>
          <p className="text-xs text-ink-muted mt-1">{periodLabel}</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-ink-muted mb-2">
            <span className="text-xs font-medium">Pending Tasks</span>
            <Clock className="w-4 h-4 text-warning" />
          </div>
          <p className="text-2xl font-bold text-ink">{metrics.pendingTasks}</p>
          <p className="text-xs text-ink-muted mt-1">Active across all dates</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-ink-muted mb-2">
            <span className="text-xs font-medium">Completed Tasks</span>
            <CheckCircle2 className="w-4 h-4 text-success" />
          </div>
          <p className="text-2xl font-bold text-ink">{metrics.completedTasksInPeriod}</p>
          <p className="text-xs text-ink-muted mt-1">{periodLabel}</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-ink-muted mb-2">
            <span className="text-xs font-medium">Active Goals</span>
            <Target className="w-4 h-4 text-primary" />
          </div>
          <p className="text-2xl font-bold text-ink">{metrics.activeGoals.length}</p>
          <p
            className={`text-xs mt-1 ${
              metrics.overdueGoalsCount > 0 ? 'text-danger-ink font-medium' : 'text-ink-muted'
            }`}
          >
            {metrics.overdueGoalsCount > 0 ? `${metrics.overdueGoalsCount} overdue` : 'All on track'}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-ink-muted mb-2">
            <span className="text-xs font-medium">Otaku Collection</span>
            <Library className="w-4 h-4 text-primary" />
          </div>
          <p className="text-2xl font-bold text-ink">{metrics.otakuTotal}</p>
          <p className="text-xs text-ink-muted mt-1">{metrics.otakuCompleted} completed</p>
        </Card>
      </div>

      {/* Charts with independent empty states */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-ink">Workout Completion</h2>
              <p className="text-xs text-ink-muted">Completed, rest, and skipped days in {periodLabel}</p>
            </div>
            <Button variant="ghost" size="xs" onClick={() => navigate('/workouts')}>
              View <ArrowRight className="w-3 h-3" />
            </Button>
          </div>
          {metrics.hasWorkoutChartData ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: 'var(--chart-tick)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: 'var(--chart-tick)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Completed" fill="#2563eb" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Rest" fill="#d97706" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Skipped" fill="#e11d48" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={BarChart3}
              title="No workout records"
              description={`Log workouts in ${periodLabel} to populate this chart.`}
            />
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-ink">Task Completion</h2>
              <p className="text-xs text-ink-muted">Tasks completed during {periodLabel}</p>
            </div>
            <Button variant="ghost" size="xs" onClick={() => navigate('/tasks')}>
              View <ArrowRight className="w-3 h-3" />
            </Button>
          </div>
          {metrics.hasTaskChartData ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: 'var(--chart-tick)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: 'var(--chart-tick)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Tasks" name="Completed Tasks" fill="#059669" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={CheckCircle2}
              title="No completed tasks"
              description={`Complete tasks in ${periodLabel} to visualize task trends.`}
            />
          )}
        </Card>
      </div>

      {/* Bottom 3 Panels: Goals Progress, Upcoming Deadlines, Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-ink">Active Goal Progress</h2>
            <Button variant="ghost" size="xs" onClick={() => navigate('/goals')}>
              Open Goals
            </Button>
          </div>
          {metrics.activeGoals.length === 0 ? (
            <EmptyState
              icon={Target}
              title="No active goals"
              description="Add a goal to start tracking milestones."
            />
          ) : (
            <div className="space-y-4">
              {metrics.activeGoals.slice(0, 4).map((goal) => (
                <div key={goal.id}>
                  <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                    <span className="font-medium text-ink truncate">{goal.title}</span>
                    <span className="font-semibold text-primary-ink shrink-0">{goal.progress}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-muted overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all"
                      style={{ width: `${goal.progress}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-ink-muted mt-1">
                    {goal.category} • Due {formatDisplayDate(goal.targetDate)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-ink">Upcoming Deadlines</h2>
            <Calendar className="w-4 h-4 text-ink-muted" />
          </div>
          {metrics.upcomingItems.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="All caught up"
              description="No upcoming tasks or goal deadlines."
            />
          ) : (
            <div className="divide-y divide-border">
              {metrics.upcomingItems.map((item) => (
                <div key={item.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-ink truncate">{item.title}</p>
                    <p className="text-[11px] text-ink-muted mt-0.5">{item.kind} • {item.meta}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`text-[11px] font-medium ${item.overdue ? 'text-danger-ink' : 'text-ink-secondary'}`}>
                      {formatDisplayDate(item.date, { month: 'short', day: 'numeric' })}
                    </p>
                    {item.overdue && <StatusChip status="overdue" size="xs" />}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-ink">Recent Activity</h2>
            {metrics.recentActivities.length > 0 && (
              <Button variant="ghost" size="xs" onClick={() => setActivityOpen(true)}>
                View all
              </Button>
            )}
          </div>
          {metrics.recentActivities.length === 0 ? (
            <EmptyState
              icon={History}
              title="No recent activity"
              description={`No events logged in ${periodLabel}.`}
            />
          ) : (
            <ActivityList items={metrics.recentActivities.slice(0, RECENT_ACTIVITY_LIMIT)} />
          )}
        </Card>
      </div>
    </div>

      <Modal
        isOpen={isActivityOpen}
        onClose={() => setActivityOpen(false)}
        title="All activity"
        subtitle={`${metrics.recentActivities.length} events in ${periodLabel}`}
      >
        <ActivityList items={metrics.recentActivities} />
      </Modal>
    </>
  );
}