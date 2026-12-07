import asyncHandler from '../utils/asyncHandler.js';
import { getWorkspaceActivities } from '../services/activityService.js';

export const listActivities = asyncHandler(async (req, res) => {
  const activities = await getWorkspaceActivities(req.params.workspaceId, req.query.limit);
  res.status(200).json({
    success: true,
    data: { activities },
  });
});
