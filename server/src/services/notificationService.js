import Notification, { NOTIFICATION_TYPES } from '../models/Notification.js';
import Task, { TASK_STATUSES } from '../models/Task.js';
import { assertValidObjectId } from '../utils/validators.js';
import ApiError from '../utils/ApiError.js';

const APPROACHING_WINDOW_MS = 48 * 60 * 60 * 1000;

export const createNotification = async ({
  workspaceId,
  recipientId,
  type,
  title,
  message,
  relatedTask = null,
  relatedProject = null,
}) => {
  return Notification.create({
    workspace: workspaceId,
    recipient: recipientId,
    type,
    title,
    message,
    relatedTask,
    relatedProject,
  });
};

export const syncDeadlineNotifications = async (workspaceId, userId) => {
  const now = new Date();
  const approachingCutoff = new Date(now.getTime() + APPROACHING_WINDOW_MS);

  const assignedOpenTasks = await Task.find({
    workspace: workspaceId,
    assignee: userId,
    status: { $ne: TASK_STATUSES.DONE },
  }).populate('project', 'name');

  for (const task of assignedOpenTasks) {
    const deadline = new Date(task.deadline);
    const isOverdue = deadline < now;
    const isApproaching = !isOverdue && deadline <= approachingCutoff;

    if (!isOverdue && !isApproaching) {
      continue;
    }

    const type = isOverdue ? NOTIFICATION_TYPES.TASK_OVERDUE : NOTIFICATION_TYPES.DEADLINE_APPROACHING;
    const existing = await Notification.findOne({
      workspace: workspaceId,
      recipient: userId,
      relatedTask: task._id,
      type,
    });

    if (!existing) {
      const projectLabel = task.project?.name ? ` in ${task.project.name}` : '';
      await Notification.create({
        workspace: workspaceId,
        recipient: userId,
        type,
        title: isOverdue ? 'Task Overdue' : 'Deadline Approaching',
        message: isOverdue
          ? `"${task.title}"${projectLabel} is past its deadline.`
          : `"${task.title}"${projectLabel} is due within 48 hours.`,
        relatedTask: task._id,
        relatedProject: task.project?._id || null,
      });
    }
  }
};

export const getUserWorkspaceNotifications = async (workspaceId, userId) => {
  await syncDeadlineNotifications(workspaceId, userId);

  const notifications = await Notification.find({
    workspace: workspaceId,
    recipient: userId,
  })
    .populate('relatedTask', 'title status priority deadline')
    .populate('relatedProject', 'name')
    .sort({ createdAt: -1 })
    .limit(50);

  const unreadCount = notifications.filter((item) => !item.isRead).length;

  return {
    notifications,
    unreadCount,
  };
};

export const markNotificationAsRead = async (workspaceId, userId, notificationId) => {
  assertValidObjectId(notificationId, 'notification ID');

  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, workspace: workspaceId, recipient: userId },
    { isRead: true },
    { new: true }
  );

  if (!notification) {
    throw new ApiError(404, 'Notification not found.');
  }

  return notification;
};

export const markAllNotificationsAsRead = async (workspaceId, userId) => {
  await Notification.updateMany(
    { workspace: workspaceId, recipient: userId, isRead: false },
    { isRead: true }
  );
  return { message: 'All notifications marked as read.' };
};

export { NOTIFICATION_TYPES };
