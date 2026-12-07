import { useEffect, useState } from 'react';
import Modal from './Modal';

const toDateInput = (value) => {
  if (!value) {
    const threeDays = new Date(Date.now() + 3 * 86400000);
    return threeDays.toISOString().split('T')[0];
  }
  return new Date(value).toISOString().split('T')[0];
};

const TaskFormModal = ({
  isOpen,
  onClose,
  onSubmit,
  initialTask = null,
  projects = [],
  members = [],
  defaultProjectId = '',
  defaultStatus = 'todo',
  submitting = false,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [priority, setPriority] = useState('medium');
  const [status, setStatus] = useState('todo');
  const [deadline, setDeadline] = useState(toDateInput());
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialTask) {
      setTitle(initialTask.title || '');
      setDescription(initialTask.description || '');
      setProjectId(initialTask.project?._id || initialTask.project || '');
      setAssigneeId(initialTask.assignee?._id || initialTask.assignee || '');
      setPriority(initialTask.priority || 'medium');
      setStatus(initialTask.status || 'todo');
      setDeadline(toDateInput(initialTask.deadline));
    } else {
      setTitle('');
      setDescription('');
      setProjectId(defaultProjectId || projects[0]?._id || '');
      setAssigneeId('');
      setPriority('medium');
      setStatus(defaultStatus || 'todo');
      setDeadline(toDateInput());
    }
  }, [isOpen, initialTask, projects, defaultProjectId, defaultStatus]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || title.trim().length < 2) {
      setError('Task title must be at least 2 characters.');
      return;
    }
    if (!projectId) {
      setError('Please select a project.');
      return;
    }
    if (!deadline) {
      setError('Please select a deadline.');
      return;
    }
    setError('');
    await onSubmit({
      title: title.trim(),
      description: description.trim(),
      projectId,
      assigneeId: assigneeId || null,
      priority,
      status,
      deadline,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialTask ? 'Edit Task' : 'Create New Task'}
      subtitle="Assign work, set priority, and track progress toward your deadline."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Task Title *</label>
          <input
            type="text"
            className="input-field"
            placeholder="e.g., Implement JWT refresh middleware"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Description</label>
          <textarea
            rows={3}
            className="input-field"
            placeholder="Add acceptance criteria or implementation notes..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Project *</label>
            <select
              className="input-field"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              required
            >
              <option value="" disabled>
                Select a project
              </option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Assignee</label>
            <select
              className="input-field"
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
            >
              <option value="">Unassigned</option>
              {members.map(({ user }) =>
                user ? (
                  <option key={user._id} value={user._id}>
                    {user.name}
                  </option>
                ) : null
              )}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Priority</label>
            <select
              className="input-field"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Status</label>
            <select
              className="input-field"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="done">Done</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Deadline *</label>
            <input
              type="date"
              className="input-field"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Saving...' : initialTask ? 'Save Changes' : 'Create Task'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default TaskFormModal;
