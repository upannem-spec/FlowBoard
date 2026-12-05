import { Router } from 'express';
import {
  getCard,
  updateCard,
  deleteCard,
  moveCard,
} from '../controllers/card.controller.js';
import { listComments, createComment } from '../controllers/comment.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateCardSchema, moveCardSchema, createCommentSchema } from '../validators/schemas.js';

const router = Router();

router.use(requireAuth);

router.get('/:id', getCard);
router.patch('/:id', validate(updateCardSchema), updateCard);
router.delete('/:id', deleteCard);
router.patch('/:id/move', validate(moveCardSchema), moveCard);

router.get('/:id/comments', listComments);
router.post('/:id/comments', validate(createCommentSchema), createComment);

export default router;
