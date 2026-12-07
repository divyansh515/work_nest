import asyncHandler from '../utils/asyncHandler.js';
import {
  addWorkspaceMember,
  createWorkspace,
  getUserWorkspaces,
  getWorkspaceDetails,
  removeWorkspaceMember,
  updateWorkspace,
  updateWorkspaceMemberRole,
} from '../services/workspaceService.js';

export const listWorkspaces = asyncHandler(async (req, res) => {
  const workspaces = await getUserWorkspaces(req.user._id);
  res.status(200).json({
    success: true,
    data: { workspaces },
  });
});

export const createNewWorkspace = asyncHandler(async (req, res) => {
  const workspace = await createWorkspace(req.user._id, req.body);
  res.status(201).json({
    success: true,
    message: 'Workspace created successfully.',
    data: { workspace },
  });
});

export const getWorkspace = asyncHandler(async (req, res) => {
  const workspace = await getWorkspaceDetails(req.params.workspaceId, req.user._id);
  res.status(200).json({
    success: true,
    data: { workspace },
  });
});

export const editWorkspace = asyncHandler(async (req, res) => {
  const workspace = await updateWorkspace(req.params.workspaceId, req.body);
  res.status(200).json({
    success: true,
    message: 'Workspace updated successfully.',
    data: { workspace },
  });
});

export const inviteMember = asyncHandler(async (req, res) => {
  const member = await addWorkspaceMember(req.workspace, req.user, req.body);
  res.status(201).json({
    success: true,
    message: 'Team member added successfully.',
    data: { member },
  });
});

export const changeMemberRole = asyncHandler(async (req, res) => {
  const member = await updateWorkspaceMemberRole(
    req.params.workspaceId,
    req.params.userId,
    req.body
  );
  res.status(200).json({
    success: true,
    message: 'Member role updated.',
    data: { member },
  });
});

export const kickMember = asyncHandler(async (req, res) => {
  const result = await removeWorkspaceMember(req.params.workspaceId, req.params.userId);
  res.status(200).json({
    success: true,
    message: result.message,
  });
});
