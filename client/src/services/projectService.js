import api from './api';

export const fetchProjects = async (workspaceId, params = {}) => {
  const { data } = await api.get(`/workspaces/${workspaceId}/projects`, { params });
  return data.data.projects;
};

export const fetchProjectById = async (workspaceId, projectId) => {
  const { data } = await api.get(`/workspaces/${workspaceId}/projects/${projectId}`);
  return data.data.project;
};

export const createProject = async (workspaceId, payload) => {
  const { data } = await api.post(`/workspaces/${workspaceId}/projects`, payload);
  return data.data.project;
};

export const updateProject = async (workspaceId, projectId, payload) => {
  const { data } = await api.put(`/workspaces/${workspaceId}/projects/${projectId}`, payload);
  return data.data.project;
};

export const deleteProject = async (workspaceId, projectId) => {
  const { data } = await api.delete(`/workspaces/${workspaceId}/projects/${projectId}`);
  return data;
};
