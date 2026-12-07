import { useCallback, useEffect, useState } from 'react';
import { Calendar, Plus } from 'lucide-react';
import { useWorkspace } from '../hooks/useWorkspace';
import { useToast } from '../hooks/useToast';
import { fetchProjects } from '../services/projectService';
import { createTask, fetchTasks, updateTask, updateTaskStatus } from '../services/taskService';
import LoadingSpinner from '../components/LoadingSpinner';
import Badge, { priorityMeta } from '../components/Badge';
import Avatar from '../components/Avatar';
import TaskFormModal from '../components/TaskFormModal';

const COLUMNS = [
  { key: 'todo', title: 'To Do', accent: 'border-t-slate-400', pill: 'bg-slate-100 text-slate-700' },
  {
    key: 'in_progress',
    title: 'In Progress',
    accent: 'border-t-blue-600',
    pill: 'bg-blue-50 text-blue-700',
  },
  {
    key: 'done',
    title: 'Done',
    accent: 'border-t-emerald-500',
    pill: 'bg-emerald-50 text-emerald-700',
  },
];

const KanbanPage = () => {
  const { activeWorkspace } = useWorkspace();
  const { showToast } = useToast();

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [projectFilter, setProjectFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [draggedTaskId, setDraggedTaskId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [defaultStatus, setDefaultStatus] = useState('todo');
  const [submitting, setSubmitting] = useState(false);

  const loadBoard = useCallback(async () => {
    if (!activeWorkspace?._id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [taskList, projectList] = await Promise.all([
        fetchTasks(activeWorkspace._id, { projectId: projectFilter }),
        fetchProjects(activeWorkspace._id),
      ]);
      setTasks(taskList);
      setProjects(projectList);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace?._id, projectFilter, showToast]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  const moveTask = async (taskId, targetStatus) => {
    const existing = tasks.find((t) => t._id === taskId);
    if (!existing || existing.status === targetStatus) return;

    setTasks((prev) =>
      prev.map((item) => (item._id === taskId ? { ...item, status: targetStatus } : item))
    );

    try {
      await updateTaskStatus(activeWorkspace._id, taskId, targetStatus);
      showToast('Task moved.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
      await loadBoard();
    }
  };

  const handleDrop = async (e, columnKey) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain') || draggedTaskId;
    setDraggedTaskId(null);
    if (taskId) {
      await moveTask(taskId, columnKey);
    }
  };

  const handleSaveTask = async (payload) => {
    setSubmitting(true);
    try {
      if (editingTask) {
        await updateTask(activeWorkspace._id, editingTask._id, payload);
        showToast('Task updated.', 'success');
      } else {
        await createTask(activeWorkspace._id, payload);
        showToast('Task added to board.', 'success');
      }
      setModalOpen(false);
      setEditingTask(null);
      await loadBoard();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner size="lg" label="Loading Kanban board..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Kanban Board</h1>
          <p className="mt-1 text-sm text-slate-500">
            Drag and drop cards or use the stage selector to update task workflow status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            className="input-field w-48"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
          >
            <option value="all">All Projects</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={projects.length === 0}
            onClick={() => {
              setEditingTask(null);
              setDefaultStatus('todo');
              setModalOpen(true);
            }}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" />
            Add Task
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const columnTasks = tasks.filter((t) => t.status === col.key);
          return (
            <div
              key={col.key}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handleDrop(e, col.key)}
              className={`flex min-h-[480px] flex-col rounded-xl border border-slate-200 border-t-4 bg-slate-100/70 p-4 ${col.accent}`}
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-800">{col.title}</h2>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${col.pill}`}>
                    {columnTasks.length}
                  </span>
                </div>
                {projects.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTask(null);
                      setDefaultStatus(col.key);
                      setModalOpen(true);
                    }}
                    className="rounded-md p-1 text-slate-500 hover:bg-white hover:text-slate-800"
                    title={`Add task to ${col.title}`}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex-1 space-y-3">
                {columnTasks.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-300 bg-white/50 p-6 text-center text-xs text-slate-400">
                    Drop tasks here
                  </div>
                ) : (
                  columnTasks.map((task) => {
                    const isOverdue =
                      task.status !== 'done' && new Date(task.deadline) < new Date();
                    return (
                      <div
                        key={task._id}
                        draggable
                        onDragStart={(e) => {
                          setDraggedTaskId(task._id);
                          e.dataTransfer.setData('text/plain', task._id);
                        }}
                        className="card cursor-grab p-4 transition hover:border-blue-300 hover:shadow-md active:cursor-grabbing"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[11px] font-medium text-blue-600">
                            {task.project?.name || 'Project'}
                          </span>
                          <Badge variant={priorityMeta[task.priority]?.variant || 'slate'}>
                            {priorityMeta[task.priority]?.label || task.priority}
                          </Badge>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingTask(task);
                            setModalOpen(true);
                          }}
                          className="mt-2 block text-left text-sm font-semibold text-slate-900 hover:text-blue-600"
                        >
                          {task.title}
                        </button>

                        {task.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                            {task.description}
                          </p>
                        )}

                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                          <div className="flex items-center gap-2">
                            {task.assignee ? (
                              <Avatar
                                name={task.assignee.name}
                                color={task.assignee.avatarColor}
                                size="xs"
                              />
                            ) : (
                              <span className="text-[11px] text-slate-400">Unassigned</span>
                            )}
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] ${
                                isOverdue ? 'font-semibold text-red-600' : 'text-slate-500'
                              }`}
                            >
                              <Calendar className="h-3 w-3" />
                              {new Date(task.deadline).toLocaleDateString()}
                            </span>
                          </div>

                          <select
                            aria-label={`Move ${task.title}`}
                            value={task.status}
                            onChange={(e) => moveTask(task._id, e.target.value)}
                            className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-700"
                          >
                            <option value="todo">To Do</option>
                            <option value="in_progress">In Progress</option>
                            <option value="done">Done</option>
                          </select>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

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
        defaultProjectId={projectFilter !== 'all' ? projectFilter : undefined}
        defaultStatus={defaultStatus}
        submitting={submitting}
      />
    </div>
  );
};

export default KanbanPage;
