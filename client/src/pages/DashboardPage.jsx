import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  FolderKanban,
  ListTodo,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWorkspace } from '../hooks/useWorkspace';
import { fetchAnalytics, fetchNotifications } from '../services/analyticsService';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import Badge, { priorityMeta, statusMeta } from '../components/Badge';
import Avatar from '../components/Avatar';
import EmptyState from '../components/EmptyState';

const STATUS_COLORS = ['#94A3B8', '#2563EB', '#10B981'];
const PRIORITY_COLORS = ['#64748B', '#F59E0B', '#EF4444'];

const DashboardPage = () => {
  const { activeWorkspace } = useWorkspace();
  const [analytics, setAnalytics] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    if (!activeWorkspace?._id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [analyticsData, notifData] = await Promise.all([
        fetchAnalytics(activeWorkspace._id),
        fetchNotifications(activeWorkspace._id),
      ]);
      setAnalytics(analyticsData);
      setNotifications(notifData.notifications || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace?._id]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (!activeWorkspace) {
    return (
      <EmptyState
        icon={FolderKanban}
        title="No workspace selected"
        description="Create or join a workspace to start tracking projects and tasks."
        action={
          <Link to="/workspaces" className="btn-primary">
            Manage Workspaces
          </Link>
        }
      />
    );
  }

  if (loading) {
    return <LoadingSpinner size="lg" label="Loading workspace dashboard..." />;
  }

  if (error) {
    return (
      <div className="card border-red-200 bg-red-50 p-6 text-sm text-red-700">
        Failed to load dashboard: {error}
      </div>
    );
  }

  const summary = analytics?.summary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {activeWorkspace.name} Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time project health, task distribution, and team activity.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/projects" className="btn-secondary">
            View Projects
          </Link>
          <Link to="/kanban" className="btn-primary">
            Open Kanban Board
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Total Projects"
          value={summary.totalProjects ?? 0}
          subtitle={`${summary.activeProjects ?? 0} active, ${summary.completedProjects ?? 0} completed`}
          icon={FolderKanban}
          tone="blue"
        />
        <StatCard
          title="Total Tasks"
          value={summary.totalTasks ?? 0}
          subtitle={`${summary.completionPercentage ?? 0}% completion rate`}
          icon={ListTodo}
          tone="indigo"
        />
        <StatCard
          title="Completed Tasks"
          value={summary.completedTasks ?? 0}
          subtitle="Marked as Done"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Pending Tasks"
          value={summary.pendingTasks ?? 0}
          subtitle="To Do & In Progress"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="Overdue Tasks"
          value={summary.overdueTasks ?? 0}
          subtitle="Past deadline"
          icon={AlertTriangle}
          tone="red"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Tasks by Status</h2>
              <p className="text-xs text-slate-500">Distribution across workflow stages</p>
            </div>
            <Badge variant="blue">{summary.completionPercentage ?? 0}% Done</Badge>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics?.tasksByStatus || []}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={88}
                  paddingAngle={4}
                >
                  {(analytics?.tasksByStatus || []).map((entry, idx) => (
                    <Cell key={entry.key} fill={STATUS_COLORS[idx % STATUS_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex justify-center gap-6 text-xs text-slate-600">
            {(analytics?.tasksByStatus || []).map((item, idx) => (
              <div key={item.key} className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: STATUS_COLORS[idx % STATUS_COLORS.length] }}
                />
                <span>
                  {item.name}: <strong>{item.count}</strong>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Tasks by Priority</h2>
            <p className="text-xs text-slate-500">Workload breakdown across priority tiers</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.tasksByPriority || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {(analytics?.tasksByPriority || []).map((entry, idx) => (
                    <Cell key={entry.key} fill={PRIORITY_COLORS[idx % PRIORITY_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Project Progress</h2>
            <Link to="/projects" className="text-xs font-semibold text-blue-600 hover:text-blue-700">
              All Projects
            </Link>
          </div>
          {(analytics?.projectProgress || []).length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No projects created yet in this workspace.
            </p>
          ) : (
            <div className="space-y-4">
              {analytics.projectProgress.map((project) => (
                <Link
                  key={project._id}
                  to={`/projects/${project._id}`}
                  className="block rounded-xl border border-slate-100 p-3.5 transition hover:border-blue-200 hover:bg-blue-50/20"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{project.name}</span>
                      <Badge variant={statusMeta[project.status]?.variant || 'blue'}>
                        {statusMeta[project.status]?.label || project.status}
                      </Badge>
                    </div>
                    <span className="text-xs font-semibold text-slate-700">
                      {project.completedTasks}/{project.totalTasks} tasks ({project.progress}%)
                    </span>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Bell className="h-4 w-4 text-blue-600" />
              Notifications
            </h2>
            <span className="text-xs text-slate-500">
              {notifications.filter((n) => !n.isRead).length} unread
            </span>
          </div>
          {notifications.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No deadline or assignment alerts right now.
            </p>
          ) : (
            <div className="space-y-3">
              {notifications.slice(0, 5).map((item) => (
                <div
                  key={item._id}
                  className={`rounded-lg border p-3 text-xs ${
                    item.isRead
                      ? 'border-slate-100 bg-slate-50/50 text-slate-600'
                      : 'border-blue-100 bg-blue-50/50 text-slate-800'
                  }`}
                >
                  <p className="font-semibold text-slate-900">{item.title}</p>
                  <p className="mt-0.5 text-slate-600">{item.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Upcoming & Overdue Deadlines</h2>
            <Link to="/tasks" className="text-xs font-semibold text-blue-600 hover:text-blue-700">
              View All Tasks
            </Link>
          </div>
          {(analytics?.upcomingDeadlines || []).length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No pending tasks with deadlines.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {analytics.upcomingDeadlines.map((task) => {
                const isOverdue = new Date(task.deadline) < new Date();
                return (
                  <div key={task._id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{task.title}</p>
                      <p className="text-xs text-slate-500">
                        {task.project?.name || 'Project'} • Due{' '}
                        <span className={isOverdue ? 'font-semibold text-red-600' : ''}>
                          {new Date(task.deadline).toLocaleDateString()}
                        </span>
                      </p>
                    </div>
                    <Badge variant={priorityMeta[task.priority]?.variant || 'slate'}>
                      {priorityMeta[task.priority]?.label || task.priority}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-blue-600" />
            <h2 className="text-base font-semibold text-slate-900">Recent Activity</h2>
          </div>
          {(analytics?.recentActivities || []).length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No activity recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {analytics.recentActivities.slice(0, 6).map((act) => (
                <div key={act._id} className="flex items-start gap-3">
                  <Avatar
                    name={act.actor?.name || 'User'}
                    color={act.actor?.avatarColor}
                    size="xs"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-700">{act.summary}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {new Date(act.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
