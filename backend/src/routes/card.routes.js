import { Router } from 'express';
import {
  getCard,
  updateCard,
  deleteCard,
  moveCard,
} from '../controllers/card.controller.js';
import { listComments, createComment } from '../controllers/comment.controller.js';
import { createChecklist } from '../controllers/checklist.controller.js';
import { addLabelToCard, removeLabelFromCard } from '../controllers/label.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  updateCardSchema,
  moveCardSchema,
  createCommentSchema,
  createChecklistSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(requireAuth);

router.get('/:id', getCard);
router.patch('/:id', validate(updateCardSchema), updateCard);
router.delete('/:id', deleteCard);
router.patch('/:id/move', validate(moveCardSchema), moveCard);

router.get('/:id/comments', listComments);
router.post('/:id/comments', validate(createCommentSchema), createComment);

router.post('/:id/checklists', validate(createChecklistSchema), createChecklist);

router.post('/:id/labels/:labelId', addLabelToCard);
router.delete('/:id/labels/:labelId', removeLabelFromCard);

export default router;
