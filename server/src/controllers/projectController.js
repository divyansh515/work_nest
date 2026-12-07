import asyncHandler from '../utils/asyncHandler.js';
import {
  createProject,
  deleteProject,
  getProjectById,
  listProjects,
  updateProject,
} from '../services/projectService.js';

export const getProjects = asyncHandler(async (req, res) => {
  const projects = await listProjects(req.params.workspaceId, req.query);
  res.status(200).json({
    success: true,
    data: { projects },
  });
});

export const createNewProject = asyncHandler(async (req, res) => {
  const project = await createProject(req.params.workspaceId, req.user, req.body);
  res.status(201).json({
    success: true,
    message: 'Project created successfully.',
    data: { project },
  });
});

export const getSingleProject = asyncHandler(async (req, res) => {
  const project = await getProjectById(req.params.workspaceId, req.params.projectId);
  res.status(200).json({
    success: true,
    data: { project },
  });
});

export const editProject = asyncHandler(async (req, res) => {
  const project = await updateProject(
    req.params.workspaceId,
    req.params.projectId,
    req.user,
    req.body
  );
  res.status(200).json({
    success: true,
    message: 'Project updated successfully.',
    data: { project },
  });
});

export const removeProject = asyncHandler(async (req, res) => {
  const result = await deleteProject(req.params.workspaceId, req.params.projectId);
  res.status(200).json({
    success: true,
    message: result.message,
  });
});
