import { useState } from 'react';
import { Briefcase, Plus, Shield, Trash2, UserPlus, Users } from 'lucide-react';
import { useWorkspace } from '../hooks/useWorkspace';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import {
  addWorkspaceMember,
  createWorkspace,
  removeWorkspaceMember,
  updateMemberRole,
  updateWorkspace,
} from '../services/workspaceService';
import Avatar from '../components/Avatar';
import Badge from '../components/Badge';
import Modal from '../components/Modal';

const WorkspacePage = () => {
  const { user } = useAuth();
  const {
    workspaces,
    activeWorkspace,
    selectWorkspace,
    loadWorkspaces,
    refreshActiveWorkspace,
  } = useWorkspace();
  const { showToast } = useToast();

  const [createOpen, setCreateOpen] = useState(false);
  const [newWs, setNewWs] = useState({ name: '', description: '' });
  const [editForm, setEditForm] = useState({
    name: activeWorkspace?.name || '',
    description: activeWorkspace?.description || '',
  });
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');
  const [submitting, setSubmitting] = useState(false);

  const isOwner = activeWorkspace?.currentUserRole === 'owner';

  const handleSelect = async (workspaceId) => {
    const ws = await selectWorkspace(workspaceId);
    setEditForm({ name: ws.name, description: ws.description || '' });
  };

  const handleCreateWorkspace = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await createWorkspace(newWs);
      await loadWorkspaces(created._id);
      setEditForm({ name: created.name, description: created.description || '' });
      setNewWs({ name: '', description: '' });
      setCreateOpen(false);
      showToast(`Workspace "${created.name}" created.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateWorkspace = async (e) => {
    e.preventDefault();
    if (!activeWorkspace?._id) return;
    setSubmitting(true);
    try {
      await updateWorkspace(activeWorkspace._id, editForm);
      await refreshActiveWorkspace();
      showToast('Workspace details updated.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleInviteMember = async (e) => {
    e.preventDefault();
    if (!activeWorkspace?._id) return;
    setSubmitting(true);
    try {
      await addWorkspaceMember(activeWorkspace._id, { email: inviteEmail, role: inviteRole });
      await refreshActiveWorkspace();
      setInviteEmail('');
      showToast('Team member added to workspace.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleChange = async (memberUserId, role) => {
    try {
      await updateMemberRole(activeWorkspace._id, memberUserId, role);
      await refreshActiveWorkspace();
      showToast('Member role updated.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleRemoveMember = async (memberUserId, memberName) => {
    try {
      await removeWorkspaceMember(activeWorkspace._id, memberUserId);
      await refreshActiveWorkspace();
      showToast(`${memberName} removed from workspace.`, 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Workspaces</h1>
          <p className="mt-1 text-sm text-slate-500">
            Switch workspaces, configure details, and manage team access roles.
          </p>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" />
          New Workspace
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {workspaces.map((ws) => {
          const isActive = ws._id === activeWorkspace?._id;
          return (
            <button
              key={ws._id}
              type="button"
              onClick={() => handleSelect(ws._id)}
              className={`card p-5 text-left transition ${
                isActive ? 'border-blue-500 ring-2 ring-blue-500/20' : 'hover:border-blue-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                    <Briefcase className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">{ws.name}</h3>
                    <p className="text-xs text-slate-500">{ws.memberCount} members</p>
                  </div>
                </div>
                <Badge variant={ws.role === 'owner' ? 'blue' : 'slate'}>{ws.role}</Badge>
              </div>
              <p className="mt-3 line-clamp-2 text-xs text-slate-600">
                {ws.description || 'No description added.'}
              </p>
              <div className="mt-4 flex gap-4 text-xs text-slate-500">
                <span>{ws.projectCount} projects</span>
                <span>{ws.taskCount} tasks</span>
              </div>
            </button>
          );
        })}
      </div>

      {activeWorkspace && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="card p-6">
            <h2 className="text-base font-semibold text-slate-900">Workspace Settings</h2>
            <p className="mt-1 text-xs text-slate-500">
              {isOwner
                ? 'Update your active workspace name and description.'
                : 'Only workspace owners can modify workspace settings.'}
            </p>

            <form
              key={activeWorkspace._id}
              onSubmit={handleUpdateWorkspace}
              className="mt-4 space-y-4"
            >
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Workspace Name
                </label>
                <input
                  type="text"
                  className="input-field"
                  defaultValue={activeWorkspace.name}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
                  disabled={!isOwner}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Description</label>
                <textarea
                  rows={3}
                  className="input-field"
                  defaultValue={activeWorkspace.description || ''}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  disabled={!isOwner}
                />
              </div>

              {isOwner && (
                <button type="submit" disabled={submitting} className="btn-primary">
                  {submitting ? 'Saving...' : 'Save Workspace Details'}
                </button>
              )}
            </form>
          </div>

          <div className="card p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                  <Users className="h-4 w-4 text-blue-600" />
                  Team Members ({activeWorkspace.members?.length || 0})
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Invite existing WorkNest users by their registered email address.
                </p>
              </div>
            </div>

            {isOwner && (
              <form onSubmit={handleInviteMember} className="mt-4 flex flex-col gap-2 sm:flex-row">
                <input
                  type="email"
                  className="input-field flex-1"
                  placeholder="teammate@worknest.dev"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  required
                />
                <select
                  className="input-field sm:w-32"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                >
                  <option value="member">Member</option>
                  <option value="owner">Owner</option>
                </select>
                <button type="submit" disabled={submitting} className="btn-primary shrink-0">
                  <UserPlus className="h-4 w-4" />
                  Add
                </button>
              </form>
            )}

            <div className="mt-5 divide-y divide-slate-100">
              {(activeWorkspace.members || []).map(({ user: member, role }) => {
                if (!member) return null;
                const isPrimaryOwner = activeWorkspace.owner?._id === member._id;
                const isSelf = user?._id === member._id;
                return (
                  <div
                    key={member._id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar name={member.name} color={member.avatarColor} size="sm" />
                      <div>
                        <p className="text-sm font-medium text-slate-900">
                          {member.name} {isSelf && <span className="text-xs text-slate-400">(You)</span>}
                        </p>
                        <p className="text-xs text-slate-500">{member.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {isOwner && !isPrimaryOwner ? (
                        <>
                          <select
                            value={role}
                            onChange={(e) => handleRoleChange(member._id, e.target.value)}
                            className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700"
                          >
                            <option value="member">Member</option>
                            <option value="owner">Owner</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(member._id, member.name)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            title="Remove member"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      ) : (
                        <Badge variant={role === 'owner' ? 'blue' : 'slate'}>
                          <Shield className="mr-1 h-3 w-3" />
                          {isPrimaryOwner ? 'Primary Owner' : role}
                        </Badge>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Workspace"
        subtitle="Create an isolated environment for a new team, client, or course project."
      >
        <form onSubmit={handleCreateWorkspace} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Workspace Name *</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g., Final Year Capstone Team"
              value={newWs.name}
              onChange={(e) => setNewWs({ ...newWs, name: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Description</label>
            <textarea
              rows={3}
              className="input-field"
              placeholder="What will your team collaborate on here?"
              value={newWs.description}
              onChange={(e) => setNewWs({ ...newWs, description: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Creating...' : 'Create Workspace'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default WorkspacePage;
