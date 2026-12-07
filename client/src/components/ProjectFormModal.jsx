import { useEffect, useState } from 'react';
import Modal from './Modal';
import Avatar from './Avatar';

const toDateInput = (value) => {
  if (!value) {
    const nextWeek = new Date(Date.now() + 7 * 86400000);
    return nextWeek.toISOString().split('T')[0];
  }
  return new Date(value).toISOString().split('T')[0];
};

const ProjectFormModal = ({
  isOpen,
  onClose,
  onSubmit,
  initialProject = null,
  members = [],
  submitting = false,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState(toDateInput());
  const [status, setStatus] = useState('active');
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialProject) {
      setName(initialProject.name || '');
      setDescription(initialProject.description || '');
      setDeadline(toDateInput(initialProject.deadline));
      setStatus(initialProject.status || 'active');
      setSelectedMembers((initialProject.members || []).map((m) => m._id || m));
    } else {
      setName('');
      setDescription('');
      setDeadline(toDateInput());
      setStatus('active');
      setSelectedMembers(members.map((m) => m.user?._id).filter(Boolean));
    }
  }, [isOpen, initialProject, members]);

  const toggleMember = (userId) => {
    setSelectedMembers((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || name.trim().length < 2) {
      setError('Project name must be at least 2 characters.');
      return;
    }
    if (!deadline) {
      setError('Project deadline is required.');
      return;
    }
    setError('');
    await onSubmit({
      name: name.trim(),
      description: description.trim(),
      deadline,
      status,
      members: selectedMembers,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialProject ? 'Edit Project' : 'Create New Project'}
      subtitle="Organize deliverables, assign team members, and set a target deadline."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Project Name *</label>
          <input
            type="text"
            className="input-field"
            placeholder="e.g., Customer Portal Redesign"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Description</label>
          <textarea
            rows={3}
            className="input-field"
            placeholder="Outline the scope, key milestones, and goals..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Status</label>
            <select
              className="input-field"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="active">Active</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>

        {members.length > 0 && (
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Assign Team Members
            </label>
            <div className="max-h-40 space-y-2 overflow-y-auto rounded-lg border border-slate-200 p-2.5">
              {members.map(({ user }) => {
                if (!user) return null;
                const checked = selectedMembers.includes(user._id);
                return (
                  <label
                    key={user._id}
                    className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-2.5">
                      <Avatar name={user.name} color={user.avatarColor} size="xs" />
                      <div>
                        <p className="text-sm font-medium text-slate-800">{user.name}</p>
                        <p className="text-xs text-slate-500">{user.jobTitle || user.email}</p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMember(user._id)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Saving...' : initialProject ? 'Save Changes' : 'Create Project'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default ProjectFormModal;
