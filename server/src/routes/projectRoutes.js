import { Router } from 'express';
import {
  createNewProject,
  editProject,
  getProjects,
  getSingleProject,
  removeProject,
} from '../controllers/projectController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireWorkspaceMember, requireWorkspaceOwner } from '../middleware/workspaceMiddleware.js';

const router = Router({ mergeParams: true });

router.use(protect, requireWorkspaceMember);

router.route('/').get(getProjects).post(createNewProject);

router
  .route('/:projectId')
  .get(getSingleProject)
  .put(editProject)
  .delete(requireWorkspaceOwner, removeProject);

export default router;
