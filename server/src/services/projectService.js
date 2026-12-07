import Project, { PROJECT_STATUSES } from '../models/Project.js';
import Task, { TASK_STATUSES } from '../models/Task.js';
import WorkspaceMembership from '../models/WorkspaceMembership.js';
import Notification from '../models/Notification.js';
import ApiError from '../utils/ApiError.js';
import {
  assertEnumValue,
  assertRequiredFields,
  assertValidObjectId,
  parseValidDate,
} from '../utils/validators.js';
import { logActivity, ACTIVITY_ACTIONS } from './activityService.js';

const validateWorkspaceMembers = async (workspaceId, memberIds = []) => {
  if (!Array.isArray(memberIds) || memberIds.length === 0) {
    return [];
  }

  const uniqueIds = [...new Set(memberIds.map((id) => id.toString()))];
  uniqueIds.forEach((id) => assertValidObjectId(id, 'member ID'));

  const memberships = await WorkspaceMembership.find({
    workspace: workspaceId,
    user: { $in: uniqueIds },
  });

  if (memberships.length !== uniqueIds.length) {
    throw new ApiError(400, 'All assigned project members must belong to the workspace.');
  }

  return uniqueIds;
};

const attachProjectProgress = async (projects) => {
  const projectList = Array.isArray(projects) ? projects : [projects];
  if (projectList.length === 0) return [];

  const projectIds = projectList.map((p) => p._id);
  const taskStats = await Task.aggregate([
    { $match: { project: { $in: projectIds } } },
    {
      $group: {
        _id: '$project',
        totalTasks: { $sum: 1 },
        completedTasks: {
          $sum: { $cond: [{ $eq: ['$status', TASK_STATUSES.DONE] }, 1, 0] },
        },
        inProgressTasks: {
          $sum: { $cond: [{ $eq: ['$status', TASK_STATUSES.IN_PROGRESS] }, 1, 0] },
        },
        todoTasks: {
          $sum: { $cond: [{ $eq: ['$status', TASK_STATUSES.TODO] }, 1, 0] },
        },
      },
    },
  ]);

  const statsMap = new Map(taskStats.map((item) => [item._id.toString(), item]));

  return projectList.map((project) => {
    const stats = statsMap.get(project._id.toString()) || {
      totalTasks: 0,
      completedTasks: 0,
      inProgressTasks: 0,
      todoTasks: 0,
    };
    const progress =
      stats.totalTasks > 0 ? Math.round((stats.completedTasks / stats.totalTasks) * 100) : 0;

    return {
      ...project.toJSON(),
      totalTasks: stats.totalTasks,
      completedTasks: stats.completedTasks,
      inProgressTasks: stats.inProgressTasks,
      todoTasks: stats.todoTasks,
      progress,
    };
  });
};

export const createProject = async (workspaceId, actorUser, payload) => {
  assertRequiredFields(payload, ['name', 'deadline']);
  assertEnumValue(payload.status, Object.values(PROJECT_STATUSES), 'project status');

  const deadline = parseValidDate(payload.deadline, 'project deadline');
  const validatedMembers = await validateWorkspaceMembers(workspaceId, payload.members || []);

  if (!validatedMembers.includes(actorUser._id.toString())) {
    validatedMembers.push(actorUser._id.toString());
  }

  const project = await Project.create({
    workspace: workspaceId,
    name: payload.name.trim(),
    description: payload.description?.trim() || '',
    status: payload.status || PROJECT_STATUSES.ACTIVE,
    deadline,
    createdBy: actorUser._id,
    members: validatedMembers,
  });

  await logActivity({
    workspaceId,
    actorId: actorUser._id,
    action: ACTIVITY_ACTIONS.PROJECT_CREATED,
    entityType: 'project',
    entityId: project._id,
    summary: `${actorUser.name} created project "${project.name}"`,
  });

  const populated = await Project.findById(project._id)
    .populate('members', 'name email jobTitle avatarColor')
    .populate('createdBy', 'name email jobTitle avatarColor');

  const [enriched] = await attachProjectProgress([populated]);
  return enriched;
};

export const listProjects = async (workspaceId, filters = {}) => {
  const query = { workspace: workspaceId };

  if (filters.status && filters.status !== 'all') {
    assertEnumValue(filters.status, Object.values(PROJECT_STATUSES), 'project status');
    query.status = filters.status;
  }

  if (filters.search) {
    query.$or = [
      { name: { $regex: filters.search.trim(), $options: 'i' } },
      { description: { $regex: filters.search.trim(), $options: 'i' } },
    ];
  }

  const projects = await Project.find(query)
    .populate('members', 'name email jobTitle avatarColor')
    .populate('createdBy', 'name email jobTitle avatarColor')
    .sort({ createdAt: -1 });

  return attachProjectProgress(projects);
};

export const getProjectById = async (workspaceId, projectId) => {
  assertValidObjectId(projectId, 'project ID');

  const project = await Project.findOne({ _id: projectId, workspace: workspaceId })
    .populate('members', 'name email jobTitle avatarColor')
    .populate('createdBy', 'name email jobTitle avatarColor');

  if (!project) {
    throw new ApiError(404, 'Project not found in this workspace.');
  }

  const [enriched] = await attachProjectProgress([project]);
  return enriched;
};

export const updateProject = async (workspaceId, projectId, actorUser, updates) => {
  assertValidObjectId(projectId, 'project ID');

  const project = await Project.findOne({ _id: projectId, workspace: workspaceId });
  if (!project) {
    throw new ApiError(404, 'Project not found in this workspace.');
  }

  if (updates.name !== undefined) {
    if (!updates.name.trim() || updates.name.trim().length < 2) {
      throw new ApiError(400, 'Project name must be at least 2 characters.');
    }
    project.name = updates.name.trim();
  }

  if (updates.description !== undefined) {
    project.description = updates.description.trim();
  }

  if (updates.status !== undefined) {
    assertEnumValue(updates.status, Object.values(PROJECT_STATUSES), 'project status');
    project.status = updates.status;
  }

  if (updates.deadline !== undefined) {
    project.deadline = parseValidDate(updates.deadline, 'project deadline');
  }

  if (updates.members !== undefined) {
    project.members = await validateWorkspaceMembers(workspaceId, updates.members);
  }

  await project.save();

  await logActivity({
    workspaceId,
    actorId: actorUser._id,
    action: ACTIVITY_ACTIONS.PROJECT_UPDATED,
    entityType: 'project',
    entityId: project._id,
    summary: `${actorUser.name} updated project "${project.name}"`,
  });

  return getProjectById(workspaceId, project._id);
};

export const deleteProject = async (workspaceId, projectId) => {
  assertValidObjectId(projectId, 'project ID');

  const project = await Project.findOneAndDelete({ _id: projectId, workspace: workspaceId });
  if (!project) {
    throw new ApiError(404, 'Project not found in this workspace.');
  }

  await Promise.all([
    Task.deleteMany({ workspace: workspaceId, project: projectId }),
    Notification.deleteMany({ workspace: workspaceId, relatedProject: projectId }),
  ]);

  return { message: 'Project and its associated tasks were deleted successfully.' };
};
