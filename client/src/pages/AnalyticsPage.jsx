import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, FolderKanban, TrendingUp } from 'lucide-react';
import { useWorkspace } from '../hooks/useWorkspace';
import { fetchAnalytics } from '../services/analyticsService';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import Badge, { statusMeta } from '../components/Badge';

const STATUS_COLORS = ['#94A3B8', '#2563EB', '#10B981'];
const PRIORITY_COLORS = ['#64748B', '#F59E0B', '#EF4444'];

const AnalyticsPage = () => {
  const { activeWorkspace } = useWorkspace();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    if (!activeWorkspace?._id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await fetchAnalytics(activeWorkspace._id);
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace?._id]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (loading) {
    return <LoadingSpinner size="lg" label="Generating workspace analytics..." />;
  }

  if (error) {
    return (
      <div className="card border-red-200 bg-red-50 p-6 text-sm text-red-700">
        Failed to load analytics: {error}
      </div>
    );
  }

  const summary = data?.summary || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Workspace Analytics</h1>
        <p className="mt-1 text-sm text-slate-500">
          Live productivity metrics and project health computed from MongoDB records.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Completion Rate"
          value={`${summary.completionPercentage ?? 0}%`}
          subtitle={`${summary.completedTasks ?? 0} of ${summary.totalTasks ?? 0} tasks done`}
          icon={TrendingUp}
          tone="blue"
        />
        <StatCard
          title="Active Projects"
          value={summary.activeProjects ?? 0}
          subtitle={`${summary.completedProjects ?? 0} completed projects`}
          icon={FolderKanban}
          tone="indigo"
        />
        <StatCard
          title="Pending Tasks"
          value={summary.pendingTasks ?? 0}
          subtitle="Tasks remaining in pipeline"
          icon={CheckCircle2}
          tone="amber"
        />
        <StatCard
          title="Overdue Tasks"
          value={summary.overdueTasks ?? 0}
          subtitle="Require immediate attention"
          icon={AlertTriangle}
          tone="red"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <h2 className="text-base font-semibold text-slate-900">Task Status Breakdown</h2>
          <p className="mb-4 text-xs text-slate-500">To Do vs. In Progress vs. Done</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.tasksByStatus || []}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={96}
                  label
                >
                  {(data?.tasksByStatus || []).map((entry, idx) => (
                    <Cell key={entry.key} fill={STATUS_COLORS[idx % STATUS_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-base font-semibold text-slate-900">Task Priority Distribution</h2>
          <p className="mb-4 text-xs text-slate-500">Low, Medium, and High priority counts</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.tasksByPriority || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" name="Tasks" radius={[8, 8, 0, 0]}>
                  {(data?.tasksByPriority || []).map((entry, idx) => (
                    <Cell key={entry.key} fill={PRIORITY_COLORS[idx % PRIORITY_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="text-base font-semibold text-slate-900">Project Completion Breakdown</h2>
        <p className="mb-4 text-xs text-slate-500">
          Completion percentage across all projects in {activeWorkspace?.name}
        </p>

        {(data?.projectProgress || []).length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No projects to chart yet.</p>
        ) : (
          <div className="space-y-4">
            {data.projectProgress.map((proj) => (
              <div key={proj._id} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-800">{proj.name}</span>
                    <Badge variant={statusMeta[proj.status]?.variant || 'blue'}>
                      {statusMeta[proj.status]?.label || proj.status}
                    </Badge>
                  </div>
                  <span className="text-xs font-semibold text-slate-600">
                    {proj.completedTasks}/{proj.totalTasks} tasks ({proj.progress}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{ width: `${proj.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AnalyticsPage;
