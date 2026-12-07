import api from './api';

export const fetchAnalytics = async (workspaceId) => {
  const { data } = await api.get(`/workspaces/${workspaceId}/analytics`);
  return data.data;
};

export const fetchNotifications = async (workspaceId) => {
  const { data } = await api.get(`/workspaces/${workspaceId}/notifications`);
  return data.data;
};

export const markNotificationRead = async (workspaceId, notificationId) => {
  const { data } = await api.patch(
    `/workspaces/${workspaceId}/notifications/${notificationId}/read`
  );
  return data.data.notification;
};

export const markAllNotificationsRead = async (workspaceId) => {
  const { data } = await api.patch(`/workspaces/${workspaceId}/notifications/read-all`);
  return data;
};

export const fetchActivities = async (workspaceId, limit = 20) => {
  const { data } = await api.get(`/workspaces/${workspaceId}/activities`, { params: { limit } });
  return data.data.activities;
};
