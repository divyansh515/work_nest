import WorkspaceMembership, { WORKSPACE_ROLES } from '../models/WorkspaceMembership.js';
import Workspace from '../models/Workspace.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { assertValidObjectId } from '../utils/validators.js';

export const requireWorkspaceMember = asyncHandler(async (req, _res, next) => {
  const workspaceId = req.params.workspaceId || req.body.workspaceId || req.query.workspaceId;

  if (!workspaceId) {
    throw new ApiError(400, 'Workspace ID is required.');
  }

  assertValidObjectId(workspaceId, 'workspace ID');

  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) {
    throw new ApiError(404, 'Workspace not found.');
  }

  const membership = await WorkspaceMembership.findOne({
    workspace: workspaceId,
    user: req.user._id,
  });

  if (!membership) {
    throw new ApiError(403, 'You do not have access to this workspace.');
  }

  req.workspace = workspace;
  req.membership = membership;
  next();
});

export const requireWorkspaceOwner = (req, _res, next) => {
  if (!req.membership || req.membership.role !== WORKSPACE_ROLES.OWNER) {
    return next(new ApiError(403, 'Only workspace owners can perform this action.'));
  }
  return next();
};
