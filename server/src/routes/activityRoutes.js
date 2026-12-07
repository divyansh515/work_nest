import { Router } from 'express';
import { listActivities } from '../controllers/activityController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireWorkspaceMember } from '../middleware/workspaceMiddleware.js';

const router = Router({ mergeParams: true });

router.use(protect, requireWorkspaceMember);
router.get('/', listActivities);

export default router;
