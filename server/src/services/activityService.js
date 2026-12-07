import ActivityLog, { ACTIVITY_ACTIONS } from '../models/ActivityLog.js';

export const logActivity = async ({
  workspaceId,
  actorId,
  action,
  entityType,
  entityId,
  summary,
  metadata = {},
}) => {
  return ActivityLog.create({
    workspace: workspaceId,
    actor: actorId,
    action,
    entityType,
    entityId,
    summary,
    metadata,
  });
};

export const getWorkspaceActivities = async (workspaceId, limit = 25) => {
  const safeLimit = Math.min(Math.max(Number(limit) || 25, 1), 100);
  return ActivityLog.find({ workspace: workspaceId })
    .populate('actor', 'name email jobTitle avatarColor')
    .sort({ createdAt: -1 })
    .limit(safeLimit);
};

export { ACTIVITY_ACTIONS };
