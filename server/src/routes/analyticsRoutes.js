import { Router } from 'express';
import { getAnalytics } from '../controllers/analyticsController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireWorkspaceMember } from '../middleware/workspaceMiddleware.js';

const router = Router({ mergeParams: true });

router.use(protect, requireWorkspaceMember);
router.get('/', getAnalytics);

export default router;
