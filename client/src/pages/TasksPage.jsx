import { useCallback, useEffect, useState } from 'react';
import { CheckSquare, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useWorkspace } from '../hooks/useWorkspace';
import { useToast } from '../hooks/useToast';
import { fetchProjects } from '../services/projectService';
import {
  createTask,
  deleteTask,
  fetchTasks,
  updateTask,
  updateTaskStatus,
} from '../services/taskService';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Badge, { priorityMeta } from '../components/Badge';
import Avatar from '../components/Avatar';
import TaskFormModal from '../components/TaskFormModal';

const TasksPage = () => {
  const { activeWorkspace } = useWorkspace();
  const { showToast } = useToast();

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    projectId: 'all',
    status: 'all',
    priority: 'all',
    assigneeId: 'all',
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (!activeWorkspace?._id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [taskData, projectData] = await Promise.all([
        fetchTasks(activeWorkspace._id, {
          search: filters.search || undefined,
          projectId: filters.projectId,
          status: filters.status,
          priority: filters.priority,
          assigneeId: filters.assigneeId,
        }),
        fetchProjects(activeWorkspace._id),
      ]);
      setTasks(taskData);
      setProjects(projectData);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace?._id, filters, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveTask = async (payload) => {
    setSubmitting(true);
    try {
      if (editingTask) {
        await updateTask(activeWorkspace._id, editingTask._id, payload);
        showToast('Task updated successfully.', 'success');
      } else {
        await createTask(activeWorkspace._id, payload);
        showToast('Task created successfully.', 'success');
      }
      setModalOpen(false);
      setEditingTask(null);
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (taskId, status) => {
    try {
      await updateTaskStatus(activeWorkspace._id, taskId, status);
      await loadData();
      showToast('Task status updated.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteTask = async (task) => {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    try {
      await deleteTask(activeWorkspace._id, task._id);
      showToast('Task deleted.', 'info');
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Task Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, assign, filter, and monitor every task across your workspace.
          </p>
        </div>
        <button
          type="button"
          disabled={projects.length === 0}
          onClick={() => {
            setEditingTask(null);
            setModalOpen(true);
          }}
          className="btn-primary"
          title={projects.length === 0 ? 'Create a project first' : 'New Task'}
        >
          <Plus className="h-4 w-4" />
          New Task
        </button>
      </div>

      <div className="card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            className="input-field pl-9"
            placeholder="Search tasks by title or description..."
            value={filters.search}
            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
          />
        </div>

        <select
          className="input-field"
          value={filters.projectId}
          onChange={(e) => setFilters((prev) => ({ ...prev, projectId: e.target.value }))}
        >
          <option value="all">All Projects</option>
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          className="input-field"
          value={filters.status}
          onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
        >
          <option value="all">All Statuses</option>
          <option value="todo">To Do</option>
          <option value="in_progress">In Progress</option>
          <option value="done">Done</option>
        </select>

        <select
          className="input-field"
          value={filters.priority}
          onChange={(e) => setFilters((prev) => ({ ...prev, priority: e.target.value }))}
        >
          <option value="all">All Priorities</option>
          <option value="high">High Priority</option>
          <option value="medium">Medium Priority</option>
          <option value="low">Low Priority</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner size="lg" label="Loading tasks..." />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No matching tasks"
          description={
            projects.length === 0
              ? 'Create a project first before adding tasks.'
              : 'Try adjusting your filters or create a new task.'
          }
          action={
            projects.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setEditingTask(null);
                  setModalOpen(true);
                }}
                className="btn-primary"
              >
                <Plus className="h-4 w-4" />
                Create Task
              </button>
            )
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Task</th>
                  <th className="px-5 py-3">Project</th>
                  <th className="px-5 py-3">Assignee</th>
                  <th className="px-5 py-3">Priority</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Deadline</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((task) => {
                  const isOverdue =
                    task.status !== 'done' && new Date(task.deadline) < new Date();
                  return (
                    <tr key={task._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">{task.title}</p>
                        {task.description && (
                          <p className="line-clamp-1 max-w-xs text-xs text-slate-500">
                            {task.description}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-medium text-slate-700">
                        {task.project?.name || '—'}
                      </td>
                      <td className="px-5 py-3.5">
                        {task.assignee ? (
                          <div className="flex items-center gap-2">
                            <Avatar
                              name={task.assignee.name}
                              color={task.assignee.avatarColor}
                              size="xs"
                            />
                            <span className="text-xs text-slate-700">{task.assignee.name}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge variant={priorityMeta[task.priority]?.variant || 'slate'}>
                          {priorityMeta[task.priority]?.label || task.priority}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          value={task.status}
                          onChange={(e) => handleStatusChange(task._id, e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                        >
                          <option value="todo">To Do</option>
                          <option value="in_progress">In Progress</option>
                          <option value="done">Done</option>
                        </select>
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        <span className={isOverdue ? 'font-semibold text-red-600' : 'text-slate-600'}>
                          {new Date(task.deadline).toLocaleDateString()}
                          {isOverdue && ' (Overdue)'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTask(task);
                              setModalOpen(true);
                            }}
                            className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            title="Edit task"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTask(task)}
                            className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            title="Delete task"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <TaskFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        onSubmit={handleSaveTask}
        initialTask={editingTask}
        projects={projects}
        members={activeWorkspace?.members || []}
        submitting={submitting}
      />
    </div>
  );
};

export default TasksPage;
