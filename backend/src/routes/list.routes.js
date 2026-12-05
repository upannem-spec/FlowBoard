import { Router } from 'express';
import { updateList, deleteList } from '../controllers/list.controller.js';
import { createCard } from '../controllers/card.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateListSchema, createCardSchema } from '../validators/schemas.js';

const router = Router();

router.use(requireAuth);

router.patch('/:id', validate(updateListSchema), updateList);
router.delete('/:id', deleteList);
router.post('/:id/cards', validate(createCardSchema), createCard);

export default router;
