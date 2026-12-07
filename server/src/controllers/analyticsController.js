import asyncHandler from '../utils/asyncHandler.js';
import { getWorkspaceAnalytics } from '../services/analyticsService.js';

export const getAnalytics = asyncHandler(async (req, res) => {
  const analytics = await getWorkspaceAnalytics(req.params.workspaceId);
  res.status(200).json({
    success: true,
    data: analytics,
  });
});
