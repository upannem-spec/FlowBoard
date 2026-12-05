import { Router } from 'express';
import { getMyProfile, updateMyProfile, searchUsers } from '../controllers/user.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateProfileSchema, userSearchSchema } from '../validators/schemas.js';

const router = Router();

router.use(requireAuth);

router.get('/me', getMyProfile);
router.patch('/me', validate(updateProfileSchema), updateMyProfile);
router.get('/', validate(userSearchSchema, 'query'), searchUsers);

export default router;
