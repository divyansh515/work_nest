import api from './api';

export const fetchTasks = async (workspaceId, params = {}) => {
  const { data } = await api.get(`/workspaces/${workspaceId}/tasks`, { params });
  return data.data.tasks;
};

export const createTask = async (workspaceId, payload) => {
  const { data } = await api.post(`/workspaces/${workspaceId}/tasks`, payload);
  return data.data.task;
};

export const updateTask = async (workspaceId, taskId, payload) => {
  const { data } = await api.put(`/workspaces/${workspaceId}/tasks/${taskId}`, payload);
  return data.data.task;
};

export const updateTaskStatus = async (workspaceId, taskId, status) => {
  const { data } = await api.patch(`/workspaces/${workspaceId}/tasks/${taskId}/status`, { status });
  return data.data.task;
};

export const deleteTask = async (workspaceId, taskId) => {
  const { data } = await api.delete(`/workspaces/${workspaceId}/tasks/${taskId}`);
  return data;
};
