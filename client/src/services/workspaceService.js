import api from './api';

export const fetchWorkspaces = async () => {
  const { data } = await api.get('/workspaces');
  return data.data.workspaces;
};

export const createWorkspace = async (payload) => {
  const { data } = await api.post('/workspaces', payload);
  return data.data.workspace;
};

export const fetchWorkspaceById = async (workspaceId) => {
  const { data } = await api.get(`/workspaces/${workspaceId}`);
  return data.data.workspace;
};

export const updateWorkspace = async (workspaceId, payload) => {
  const { data } = await api.put(`/workspaces/${workspaceId}`, payload);
  return data.data.workspace;
};

export const addWorkspaceMember = async (workspaceId, payload) => {
  const { data } = await api.post(`/workspaces/${workspaceId}/members`, payload);
  return data.data.member;
};

export const updateMemberRole = async (workspaceId, userId, role) => {
  const { data } = await api.patch(`/workspaces/${workspaceId}/members/${userId}`, { role });
  return data.data.member;
};

export const removeWorkspaceMember = async (workspaceId, userId) => {
  const { data } = await api.delete(`/workspaces/${workspaceId}/members/${userId}`);
  return data;
};
