import Workspace from '../models/Workspace.js';
import WorkspaceMembership, { WORKSPACE_ROLES } from '../models/WorkspaceMembership.js';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import ApiError from '../utils/ApiError.js';
import { assertEnumValue, assertRequiredFields, assertValidObjectId, slugify } from '../utils/validators.js';
import { logActivity, ACTIVITY_ACTIONS } from './activityService.js';
import { createNotification, NOTIFICATION_TYPES } from './notificationService.js';

const generateUniqueSlug = async (baseName) => {
  const base = slugify(baseName) || 'workspace';
  let candidate = base;
  let counter = 1;
  while (await Workspace.exists({ slug: candidate })) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
};

export const createWorkspace = async (userId, { name, description }) => {
  assertRequiredFields({ name }, ['name']);

  const slug = await generateUniqueSlug(name);
  const workspace = await Workspace.create({
    name: name.trim(),
    slug,
    description: description?.trim() || '',
    owner: userId,
  });

  await WorkspaceMembership.create({
    workspace: workspace._id,
    user: userId,
    role: WORKSPACE_ROLES.OWNER,
  });

  return getWorkspaceDetails(workspace._id, userId);
};

export const getUserWorkspaces = async (userId) => {
  const memberships = await WorkspaceMembership.find({ user: userId })
    .populate({
      path: 'workspace',
      populate: { path: 'owner', select: 'name email jobTitle avatarColor' },
    })
    .sort({ createdAt: 1 });

  const workspaces = await Promise.all(
    memberships
      .filter((m) => m.workspace)
      .map(async (membership) => {
        const workspaceId = membership.workspace._id;
        const [memberCount, projectCount, taskCount] = await Promise.all([
          WorkspaceMembership.countDocuments({ workspace: workspaceId }),
          Project.countDocuments({ workspace: workspaceId }),
          Task.countDocuments({ workspace: workspaceId }),
        ]);

        return {
          ...membership.workspace.toJSON(),
          role: membership.role,
          memberCount,
          projectCount,
          taskCount,
        };
      })
  );

  return workspaces;
};

export const getWorkspaceDetails = async (workspaceId, currentUserId) => {
  assertValidObjectId(workspaceId, 'workspace ID');

  const workspace = await Workspace.findById(workspaceId).populate(
    'owner',
    'name email jobTitle avatarColor'
  );
  if (!workspace) {
    throw new ApiError(404, 'Workspace not found.');
  }

  const memberships = await WorkspaceMembership.find({ workspace: workspaceId })
    .populate('user', 'name email jobTitle avatarColor')
    .sort({ role: -1, joinedAt: 1 });

  const currentMembership = memberships.find(
    (m) => m.user && m.user._id.toString() === currentUserId.toString()
  );

  if (!currentMembership) {
    throw new ApiError(403, 'You do not have access to this workspace.');
  }

  const members = memberships
    .filter((m) => m.user)
    .map((m) => ({
      membershipId: m._id,
      role: m.role,
      joinedAt: m.joinedAt,
      user: m.user,
    }));

  return {
    ...workspace.toJSON(),
    currentUserRole: currentMembership.role,
    members,
  };
};

export const updateWorkspace = async (workspaceId, { name, description }) => {
  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) {
    throw new ApiError(404, 'Workspace not found.');
  }

  if (name !== undefined) {
    if (!name.trim() || name.trim().length < 2) {
      throw new ApiError(400, 'Workspace name must be at least 2 characters.');
    }
    workspace.name = name.trim();
  }

  if (description !== undefined) {
    workspace.description = description.trim();
  }

  await workspace.save();
  return workspace.populate('owner', 'name email jobTitle avatarColor');
};

export const addWorkspaceMember = async (workspace, actorUser, { email, role = WORKSPACE_ROLES.MEMBER }) => {
  assertRequiredFields({ email }, ['email']);
  assertEnumValue(role, Object.values(WORKSPACE_ROLES), 'workspace role');

  const userToAdd = await User.findOne({ email: email.trim().toLowerCase() });
  if (!userToAdd) {
    throw new ApiError(404, 'No registered user found with that email address.');
  }

  const existing = await WorkspaceMembership.findOne({
    workspace: workspace._id,
    user: userToAdd._id,
  });

  if (existing) {
    throw new ApiError(409, 'User is already a member of this workspace.');
  }

  const membership = await WorkspaceMembership.create({
    workspace: workspace._id,
    user: userToAdd._id,
    role,
  });

  await Promise.all([
    logActivity({
      workspaceId: workspace._id,
      actorId: actorUser._id,
      action: ACTIVITY_ACTIONS.MEMBER_ADDED,
      entityType: 'member',
      entityId: userToAdd._id,
      summary: `${actorUser.name} added ${userToAdd.name} to workspace "${workspace.name}"`,
      metadata: { role },
    }),
    createNotification({
      workspaceId: workspace._id,
      recipientId: userToAdd._id,
      type: NOTIFICATION_TYPES.WORKSPACE_INVITE,
      title: 'Added to Workspace',
      message: `${actorUser.name} added you to "${workspace.name}" as ${role}.`,
    }),
  ]);

  return {
    membershipId: membership._id,
    role: membership.role,
    joinedAt: membership.joinedAt,
    user: userToAdd,
  };
};

export const updateWorkspaceMemberRole = async (workspaceId, memberUserId, { role }) => {
  assertValidObjectId(memberUserId, 'user ID');
  assertEnumValue(role, Object.values(WORKSPACE_ROLES), 'workspace role');
  assertRequiredFields({ role }, ['role']);

  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) {
    throw new ApiError(404, 'Workspace not found.');
  }

  if (workspace.owner.toString() === memberUserId.toString() && role !== WORKSPACE_ROLES.OWNER) {
    throw new ApiError(400, 'Primary workspace owner role cannot be downgraded.');
  }

  const membership = await WorkspaceMembership.findOneAndUpdate(
    { workspace: workspaceId, user: memberUserId },
    { role },
    { new: true }
  ).populate('user', 'name email jobTitle avatarColor');

  if (!membership) {
    throw new ApiError(404, 'Workspace member not found.');
  }

  return {
    membershipId: membership._id,
    role: membership.role,
    joinedAt: membership.joinedAt,
    user: membership.user,
  };
};

export const removeWorkspaceMember = async (workspaceId, memberUserId) => {
  assertValidObjectId(memberUserId, 'user ID');

  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) {
    throw new ApiError(404, 'Workspace not found.');
  }

  if (workspace.owner.toString() === memberUserId.toString()) {
    throw new ApiError(400, 'Workspace owner cannot be removed from the workspace.');
  }

  const deleted = await WorkspaceMembership.findOneAndDelete({
    workspace: workspaceId,
    user: memberUserId,
  });

  if (!deleted) {
    throw new ApiError(404, 'Workspace member not found.');
  }

  return { message: 'Member removed from workspace.' };
};
