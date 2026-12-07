import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckSquare, Pencil, Plus, Trash2 } from 'lucide-react';
import { useWorkspace } from '../hooks/useWorkspace';
import { useToast } from '../hooks/useToast';
import {
  deleteProject,
  fetchProjectById,
  updateProject,
} from '../services/projectService';
import {
  createTask,
  deleteTask,
  fetchTasks,
  updateTask,
  updateTaskStatus,
} from '../services/taskService';
import LoadingSpinner from '../components/LoadingSpinner';
import Badge, { priorityMeta, statusMeta } from '../components/Badge';
import Avatar from '../components/Avatar';
import ProjectFormModal from '../components/ProjectFormModal';
import TaskFormModal from '../components/TaskFormModal';

const ProjectDetailsPage = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { activeWorkspace } = useWorkspace();
  const { showToast } = useToast();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isOwner = activeWorkspace?.currentUserRole === 'owner';

  const loadData = useCallback(async () => {
    if (!activeWorkspace?._id || !projectId) return;
    setLoading(true);
    try {
      const [projData, taskData] = await Promise.all([
        fetchProjectById(activeWorkspace._id, projectId),
        fetchTasks(activeWorkspace._id, { projectId }),
      ]);
      setProject(projData);
      setTasks(taskData);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace?._id, projectId, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleUpdateProject = async (payload) => {
    setSubmitting(true);
    try {
      await updateProject(activeWorkspace._id, projectId, payload);
      showToast('Project updated.', 'success');
      setEditProjectOpen(false);
      await loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!window.confirm(`Delete project "${project?.name}" and all its tasks?`)) return;
    try {
      await deleteProject(activeWorkspace._id, projectId);
      showToast('Project deleted.', 'info');
      navigate('/projects');
    } catch (err) {
      showToast(err.message, 'error');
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
        showToast('Task created.', 'success');
      }
      setTaskModalOpen(false);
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

  if (loading) {
    return <LoadingSpinner size="lg" label="Loading project details..." />;
  }

  if (!project) {
    return (
      <div className="card p-6 text-center">
        <p className="text-sm text-slate-600">Project not found in this workspace.</p>
        <Link to="/projects" className="btn-primary mt-4">
          Back to Projects
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Projects
        </Link>
        <div className="flex gap-2">
          <button type="button" onClick={() => setEditProjectOpen(true)} className="btn-secondary">
            <Pencil className="h-4 w-4" />
            Edit Project
          </button>
          {isOwner && (
            <button type="button" onClick={handleDeleteProject} className="btn-danger">
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          )}
        </div>
      </div>

      <div className="card p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900">{project.name}</h1>
              <Badge variant={statusMeta[project.status]?.variant || 'blue'}>
                {statusMeta[project.status]?.label || project.status}
              </Badge>
            </div>
            <p className="max-w-3xl text-sm text-slate-600">
              {project.description || 'No description provided for this project.'}
            </p>
            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-slate-400" />
                Deadline: {new Date(project.deadline).toLocaleDateString()}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckSquare className="h-4 w-4 text-slate-400" />
                {project.completedTasks} / {project.totalTasks} tasks completed
              </span>
            </div>
          </div>

          <div className="w-full lg:w-64">
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <span>Overall Progress</span>
              <span>{project.progress}%</span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-600"
                style={{ width: `${project.progress}%` }}
              />
            </div>

            <div className="mt-4">
              <p className="mb-2 text-xs font-medium text-slate-500">Project Team</p>
              <div className="flex flex-wrap gap-2">
                {(project.members || []).map((member) => (
                  <div
                    key={member._id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                  >
                    <Avatar name={member.name} color={member.avatarColor} size="xs" />
                    <span>{member.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Project Tasks ({tasks.length})</h2>
            <p className="text-xs text-slate-500">Manage deliverables specific to this project</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingTask(null);
              setTaskModalOpen(true);
            }}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" />
            Add Task
          </button>
        </div>

        {tasks.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No tasks added to this project yet. Click &quot;Add Task&quot; to create one.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Task</th>
                  <th className="px-6 py-3">Assignee</th>
                  <th className="px-6 py-3">Priority</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Deadline</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((task) => {
                  const isOverdue =
                    task.status !== 'done' && new Date(task.deadline) < new Date();
                  return (
                    <tr key={task._id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5">
                        <p className="font-medium text-slate-900">{task.title}</p>
                        {task.description && (
                          <p className="line-clamp-1 text-xs text-slate-500">{task.description}</p>
                        )}
                      </td>
                      <td className="px-6 py-3.5">
                        {task.assignee ? (
                          <div className="flex items-center gap-2">
                            <Avatar
                              name={task.assignee.name}
                              color={task.assignee.avatarColor}
                              size="xs"
                            />
                            <span className="text-xs font-medium text-slate-700">
                              {task.assignee.name}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-6 py-3.5">
                        <Badge variant={priorityMeta[task.priority]?.variant || 'slate'}>
                          {priorityMeta[task.priority]?.label || task.priority}
                        </Badge>
                      </td>
                      <td className="px-6 py-3.5">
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
                      <td className="px-6 py-3.5 text-xs">
                        <span className={isOverdue ? 'font-semibold text-red-600' : 'text-slate-600'}>
                          {new Date(task.deadline).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTask(task);
                              setTaskModalOpen(true);
                            }}
                            className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTask(task)}
                            className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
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
        )}
      </div>

      <ProjectFormModal
        isOpen={editProjectOpen}
        onClose={() => setEditProjectOpen(false)}
        onSubmit={handleUpdateProject}
        initialProject={project}
        members={activeWorkspace?.members || []}
        submitting={submitting}
      />

      <TaskFormModal
        isOpen={taskModalOpen}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSubmit={handleSaveTask}
        initialTask={editingTask}
        projects={[project]}
        members={activeWorkspace?.members || []}
        defaultProjectId={project._id}
        submitting={submitting}
      />
    </div>
  );
};

export default ProjectDetailsPage;
