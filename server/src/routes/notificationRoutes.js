import { Router } from 'express';
import {
  listNotifications,
  readAllNotifications,
  readNotification,
} from '../controllers/notificationController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireWorkspaceMember } from '../middleware/workspaceMiddleware.js';

const router = Router({ mergeParams: true });

router.use(protect, requireWorkspaceMember);
router.get('/', listNotifications);
router.patch('/read-all', readAllNotifications);
router.patch('/:notificationId/read', readNotification);

export default router;
