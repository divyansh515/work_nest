import Task, { TASK_PRIORITIES, TASK_STATUSES } from '../models/Task.js';
import Project from '../models/Project.js';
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
import { createNotification, NOTIFICATION_TYPES } from './notificationService.js';

const validateAssigneeInWorkspace = async (workspaceId, assigneeId) => {
  if (!assigneeId) return null;
  assertValidObjectId(assigneeId, 'assignee ID');

  const membership = await WorkspaceMembership.findOne({
    workspace: workspaceId,
    user: assigneeId,
  }).populate('user', 'name email');

  if (!membership) {
    throw new ApiError(400, 'Assignee must be a member of the workspace.');
  }

  return membership.user;
};

const populateTask = (query) =>
  query
    .populate('project', 'name status deadline')
    .populate('assignee', 'name email jobTitle avatarColor')
    .populate('createdBy', 'name email jobTitle avatarColor');

export const createTask = async (workspaceId, actorUser, payload) => {
  assertRequiredFields(payload, ['title', 'projectId', 'deadline']);
  assertValidObjectId(payload.projectId, 'project ID');
  assertEnumValue(payload.status, Object.values(TASK_STATUSES), 'task status');
  assertEnumValue(payload.priority, Object.values(TASK_PRIORITIES), 'task priority');

  const project = await Project.findOne({ _id: payload.projectId, workspace: workspaceId });
  if (!project) {
    throw new ApiError(404, 'Project not found in this workspace.');
  }

  const deadline = parseValidDate(payload.deadline, 'task deadline');
  const assigneeUser = await validateAssigneeInWorkspace(workspaceId, payload.assigneeId);

  const status = payload.status || TASK_STATUSES.TODO;
  const task = await Task.create({
    workspace: workspaceId,
    project: project._id,
    title: payload.title.trim(),
    description: payload.description?.trim() || '',
    status,
    priority: payload.priority || TASK_PRIORITIES.MEDIUM,
    deadline,
    assignee: assigneeUser ? assigneeUser._id : null,
    createdBy: actorUser._id,
    completedAt: status === TASK_STATUSES.DONE ? new Date() : null,
  });

  await logActivity({
    workspaceId,
    actorId: actorUser._id,
    action: ACTIVITY_ACTIONS.TASK_CREATED,
    entityType: 'task',
    entityId: task._id,
    summary: `${actorUser.name} created task "${task.title}" in "${project.name}"`,
    metadata: { projectId: project._id, priority: task.priority },
  });

  if (assigneeUser) {
    await Promise.all([
      logActivity({
        workspaceId,
        actorId: actorUser._id,
        action: ACTIVITY_ACTIONS.TASK_ASSIGNED,
        entityType: 'task',
        entityId: task._id,
        summary: `${actorUser.name} assigned "${task.title}" to ${assigneeUser.name}`,
      }),
      createNotification({
        workspaceId,
        recipientId: assigneeUser._id,
        type: NOTIFICATION_TYPES.TASK_ASSIGNED,
        title: 'New Task Assigned',
        message: `${actorUser.name} assigned you "${task.title}" in ${project.name}.`,
        relatedTask: task._id,
        relatedProject: project._id,
      }),
    ]);
  }

  return populateTask(Task.findById(task._id));
};

export const listTasks = async (workspaceId, filters = {}) => {
  const query = { workspace: workspaceId };

  if (filters.projectId && filters.projectId !== 'all') {
    assertValidObjectId(filters.projectId, 'project ID');
    query.project = filters.projectId;
  }

  if (filters.status && filters.status !== 'all') {
    assertEnumValue(filters.status, Object.values(TASK_STATUSES), 'task status');
    query.status = filters.status;
  }

  if (filters.priority && filters.priority !== 'all') {
    assertEnumValue(filters.priority, Object.values(TASK_PRIORITIES), 'task priority');
    query.priority = filters.priority;
  }

  if (filters.assigneeId && filters.assigneeId !== 'all') {
    if (filters.assigneeId === 'unassigned') {
      query.assignee = null;
    } else {
      assertValidObjectId(filters.assigneeId, 'assignee ID');
      query.assignee = filters.assigneeId;
    }
  }

  if (filters.overdue === 'true') {
    query.status = { $ne: TASK_STATUSES.DONE };
    query.deadline = { $lt: new Date() };
  }

  if (filters.search) {
    query.$or = [
      { title: { $regex: filters.search.trim(), $options: 'i' } },
      { description: { $regex: filters.search.trim(), $options: 'i' } },
    ];
  }

  return populateTask(Task.find(query).sort({ deadline: 1, createdAt: -1 }));
};

export const getTaskById = async (workspaceId, taskId) => {
  assertValidObjectId(taskId, 'task ID');

  const task = await populateTask(Task.findOne({ _id: taskId, workspace: workspaceId }));
  if (!task) {
    throw new ApiError(404, 'Task not found in this workspace.');
  }

  return task;
};

export const updateTask = async (workspaceId, taskId, actorUser, updates) => {
  assertValidObjectId(taskId, 'task ID');

  const task = await Task.findOne({ _id: taskId, workspace: workspaceId }).populate('project', 'name');
  if (!task) {
    throw new ApiError(404, 'Task not found in this workspace.');
  }

  const previousStatus = task.status;
  const previousAssigneeId = task.assignee ? task.assignee.toString() : null;

  if (updates.title !== undefined) {
    if (!updates.title.trim() || updates.title.trim().length < 2) {
      throw new ApiError(400, 'Task title must be at least 2 characters.');
    }
    task.title = updates.title.trim();
  }

  if (updates.description !== undefined) {
    task.description = updates.description.trim();
  }

  if (updates.priority !== undefined) {
    assertEnumValue(updates.priority, Object.values(TASK_PRIORITIES), 'task priority');
    task.priority = updates.priority;
  }

  if (updates.deadline !== undefined) {
    task.deadline = parseValidDate(updates.deadline, 'task deadline');
  }

  if (updates.projectId !== undefined) {
    assertValidObjectId(updates.projectId, 'project ID');
    const newProject = await Project.findOne({ _id: updates.projectId, workspace: workspaceId });
    if (!newProject) {
      throw new ApiError(404, 'Target project not found in this workspace.');
    }
    task.project = newProject._id;
  }

  let newAssigneeUser = null;
  if (updates.assigneeId !== undefined) {
    newAssigneeUser = await validateAssigneeInWorkspace(workspaceId, updates.assigneeId);
    task.assignee = newAssigneeUser ? newAssigneeUser._id : null;
  }

  if (updates.status !== undefined) {
    assertEnumValue(updates.status, Object.values(TASK_STATUSES), 'task status');
    task.status = updates.status;
    if (updates.status === TASK_STATUSES.DONE) {
      task.completedAt = task.completedAt || new Date();
    } else {
      task.completedAt = null;
    }
  }

  await task.save();

  const sideEffects = [];

  if (updates.status !== undefined && updates.status !== previousStatus) {
    const isCompleted = updates.status === TASK_STATUSES.DONE;
    sideEffects.push(
      logActivity({
        workspaceId,
        actorId: actorUser._id,
        action: isCompleted ? ACTIVITY_ACTIONS.TASK_COMPLETED : ACTIVITY_ACTIONS.TASK_STATUS_CHANGED,
        entityType: 'task',
        entityId: task._id,
        summary: isCompleted
          ? `${actorUser.name} completed task "${task.title}"`
          : `${actorUser.name} moved "${task.title}" from ${previousStatus} to ${updates.status}`,
        metadata: { from: previousStatus, to: updates.status },
      })
    );
  }

  const currentAssigneeId = task.assignee ? task.assignee.toString() : null;
  if (updates.assigneeId !== undefined && currentAssigneeId && currentAssigneeId !== previousAssigneeId) {
    sideEffects.push(
      logActivity({
        workspaceId,
        actorId: actorUser._id,
        action: ACTIVITY_ACTIONS.TASK_ASSIGNED,
        entityType: 'task',
        entityId: task._id,
        summary: `${actorUser.name} assigned "${task.title}" to ${newAssigneeUser.name}`,
      }),
      createNotification({
        workspaceId,
        recipientId: newAssigneeUser._id,
        type: NOTIFICATION_TYPES.TASK_ASSIGNED,
        title: 'Task Assigned to You',
        message: `${actorUser.name} assigned you "${task.title}" in ${task.project?.name || 'project'}.`,
        relatedTask: task._id,
        relatedProject: task.project?._id || task.project,
      })
    );
  }

  await Promise.all(sideEffects);
  return populateTask(Task.findById(task._id));
};

export const updateTaskStatus = async (workspaceId, taskId, actorUser, status) => {
  assertRequiredFields({ status }, ['status']);
  return updateTask(workspaceId, taskId, actorUser, { status });
};

export const deleteTask = async (workspaceId, taskId) => {
  assertValidObjectId(taskId, 'task ID');

  const task = await Task.findOneAndDelete({ _id: taskId, workspace: workspaceId });
  if (!task) {
    throw new ApiError(404, 'Task not found in this workspace.');
  }

  await Notification.deleteMany({ workspace: workspaceId, relatedTask: taskId });
  return { message: 'Task deleted successfully.' };
};
