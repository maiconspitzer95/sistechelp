import { Router } from 'express';
import { authMiddleware } from '../../middlewares/auth.js';
import {
  listGroups,
  getGroupById,
  updateGroup,
  addMember,
  updateMember,
  removeMember,
  linkCategories,
} from './groups.controller.js';

const router = Router();

router.use(authMiddleware);

router.get('/', listGroups);
router.get('/:id', getGroupById);
router.put('/:id', updateGroup);
router.post('/:id/members', addMember);
router.put('/:id/members/:userId', updateMember);
router.delete('/:id/members/:userId', removeMember);
router.put('/:id/categories', linkCategories);

export default router;
