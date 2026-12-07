import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, FolderKanban, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useWorkspace } from '../hooks/useWorkspace';
import { useToast } from '../hooks/useToast';
import {
  createProject,
  deleteProject,
  fetchProjects,
  updateProject,
} from '../services/projectService';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Badge, { statusMeta } from '../components/Badge';
import Avatar from '../components/Avatar';
import ProjectFormModal from '../components/ProjectFormModal';

const ProjectsPage = () => {
  const { activeWorkspace } = useWorkspace();
  const { showToast } = useToast();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isOwner = activeWorkspace?.currentUserRole === 'owner';

  const loadProjects = useCallback(async () => {
    if (!activeWorkspace?._id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await fetchProjects(activeWorkspace._id, {
        status: statusFilter,
        search: search || undefined,
      });
      setProjects(data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace?._id, statusFilter, search, showToast]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleSaveProject = async (payload) => {
    setSubmitting(true);
    try {
      if (editingProject) {
        await updateProject(activeWorkspace._id, editingProject._id, payload);
        showToast('Project updated successfully.', 'success');
      } else {
        await createProject(activeWorkspace._id, payload);
        showToast('Project created successfully.', 'success');
      }
      setModalOpen(false);
      setEditingProject(null);
      await loadProjects();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProject = async (project) => {
    if (!window.confirm(`Delete "${project.name}" and all its tasks?`)) return;
    try {
      await deleteProject(activeWorkspace._id, project._id);
      showToast('Project deleted.', 'info');
      await loadProjects();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Projects</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track milestones, deadlines, and team assignments in {activeWorkspace?.name}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingProject(null);
            setModalOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            className="input-field pl-9"
            placeholder="Search projects by name or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          {['all', 'active', 'completed'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold capitalize transition ${
                statusFilter === tab
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner size="lg" label="Loading projects..." />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects found"
          description="Create your first project to organize tasks, deadlines, and Kanban workflows."
          action={
            <button
              type="button"
              onClick={() => {
                setEditingProject(null);
                setModalOpen(true);
              }}
              className="btn-primary"
            >
              <Plus className="h-4 w-4" />
              Create Project
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <div key={project._id} className="card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <Link
                    to={`/projects/${project._id}`}
                    className="text-base font-semibold text-slate-900 hover:text-blue-600"
                  >
                    {project.name}
                  </Link>
                  <Badge variant={statusMeta[project.status]?.variant || 'blue'}>
                    {statusMeta[project.status]?.label || project.status}
                  </Badge>
                </div>

                <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                  {project.description || 'No project description provided.'}
                </p>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span>Progress</span>
                    <span className="font-semibold">
                      {project.completedTasks}/{project.totalTasks} tasks ({project.progress}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600"
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-2">
                    {(project.members || []).slice(0, 4).map((member) => (
                      <Avatar
                        key={member._id}
                        name={member.name}
                        color={member.avatarColor}
                        size="xs"
                      />
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Calendar className="h-3.5 w-3.5" />
                    {new Date(project.deadline).toLocaleDateString()}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProject(project);
                      setModalOpen(true);
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    title="Edit project"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => handleDeleteProject(project)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      title="Delete project"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ProjectFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingProject(null);
        }}
        onSubmit={handleSaveProject}
        initialProject={editingProject}
        members={activeWorkspace?.members || []}
        submitting={submitting}
      />
    </div>
  );
};

export default ProjectsPage;
