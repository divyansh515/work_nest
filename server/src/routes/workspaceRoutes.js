import { Router } from 'express';
import {
  changeMemberRole,
  createNewWorkspace,
  editWorkspace,
  getWorkspace,
  inviteMember,
  kickMember,
  listWorkspaces,
} from '../controllers/workspaceController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireWorkspaceMember, requireWorkspaceOwner } from '../middleware/workspaceMiddleware.js';
import projectRoutes from './projectRoutes.js';
import taskRoutes from './taskRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import activityRoutes from './activityRoutes.js';

const router = Router();

router.use(protect);

router.route('/').get(listWorkspaces).post(createNewWorkspace);

router
  .route('/:workspaceId')
  .get(requireWorkspaceMember, getWorkspace)
  .put(requireWorkspaceMember, requireWorkspaceOwner, editWorkspace);

router.post('/:workspaceId/members', requireWorkspaceMember, requireWorkspaceOwner, inviteMember);
router
  .route('/:workspaceId/members/:userId')
  .patch(requireWorkspaceMember, requireWorkspaceOwner, changeMemberRole)
  .delete(requireWorkspaceMember, requireWorkspaceOwner, kickMember);

router.use('/:workspaceId/projects', projectRoutes);
router.use('/:workspaceId/tasks', taskRoutes);
router.use('/:workspaceId/analytics', analyticsRoutes);
router.use('/:workspaceId/notifications', notificationRoutes);
router.use('/:workspaceId/activities', activityRoutes);

export default router;
