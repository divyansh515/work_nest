import { Router } from 'express';
import {
  changeTaskStatus,
  createNewTask,
  editTask,
  getSingleTask,
  getTasks,
  removeTask,
} from '../controllers/taskController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireWorkspaceMember } from '../middleware/workspaceMiddleware.js';

const router = Router({ mergeParams: true });

router.use(protect, requireWorkspaceMember);

router.route('/').get(getTasks).post(createNewTask);
router.route('/:taskId').get(getSingleTask).put(editTask).delete(removeTask);
router.patch('/:taskId/status', changeTaskStatus);

export default router;
