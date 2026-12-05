import { Router } from 'express';
import {
  deleteChecklist,
  createItem,
  updateItem,
  deleteItem,
} from '../controllers/checklist.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createChecklistItemSchema, updateChecklistItemSchema } from '../validators/schemas.js';

const router = Router();

router.use(requireAuth);

router.delete('/:id', deleteChecklist);
router.post('/:id/items', validate(createChecklistItemSchema), createItem);
router.patch('/:id/items/:itemId', validate(updateChecklistItemSchema), updateItem);
router.delete('/:id/items/:itemId', deleteItem);

export default router;
