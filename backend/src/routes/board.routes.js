import { Router } from 'express';
import {
  listBoards,
  createBoard,
  getBoard,
  updateBoard,
  deleteBoard,
  listMembers,
  addMember,
  updateMemberRole,
  removeMember,
} from '../controllers/board.controller.js';
import { createList, reorderLists } from '../controllers/list.controller.js';
import {
  listLabels,
  createLabel,
  updateLabel,
  deleteLabel,
} from '../controllers/label.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createBoardSchema,
  updateBoardSchema,
  addMemberSchema,
  updateMemberSchema,
  createListSchema,
  reorderSchema,
  createLabelSchema,
  updateLabelSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(requireAuth);

router.get('/', listBoards);
router.post('/', validate(createBoardSchema), createBoard);

router.get('/:id', getBoard);
router.patch('/:id', validate(updateBoardSchema), updateBoard);
router.delete('/:id', deleteBoard);

router.get('/:id/members', listMembers);
router.post('/:id/members', validate(addMemberSchema), addMember);
router.patch('/:id/members/:userId', validate(updateMemberSchema), updateMemberRole);
router.delete('/:id/members/:userId', removeMember);

router.post('/:id/lists', validate(createListSchema), createList);
router.patch('/:id/lists/reorder', validate(reorderSchema), reorderLists);

router.get('/:id/labels', listLabels);
router.post('/:id/labels', validate(createLabelSchema), createLabel);
// PATCH is the correct verb for a partial update; PUT stays as an alias so
// existing clients keep working.
router.patch('/:id/labels/:labelId', validate(updateLabelSchema), updateLabel);
router.put('/:id/labels/:labelId', validate(updateLabelSchema), updateLabel);
router.delete('/:id/labels/:labelId', deleteLabel);

export default router;
