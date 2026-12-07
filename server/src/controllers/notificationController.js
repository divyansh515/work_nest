import asyncHandler from '../utils/asyncHandler.js';
import {
  getUserWorkspaceNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/notificationService.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const result = await getUserWorkspaceNotifications(req.params.workspaceId, req.user._id);
  res.status(200).json({
    success: true,
    data: result,
  });
});

export const readNotification = asyncHandler(async (req, res) => {
  const notification = await markNotificationAsRead(
    req.params.workspaceId,
    req.user._id,
    req.params.notificationId
  );
  res.status(200).json({
    success: true,
    message: 'Notification marked as read.',
    data: { notification },
  });
});

export const readAllNotifications = asyncHandler(async (req, res) => {
  const result = await markAllNotificationsAsRead(req.params.workspaceId, req.user._id);
  res.status(200).json({
    success: true,
    message: result.message,
  });
});
