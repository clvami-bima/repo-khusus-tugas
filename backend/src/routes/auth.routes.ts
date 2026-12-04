import { Router } from 'express';
import * as auth from '../controllers/auth.controller';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { changePasswordSchema, loginSchema } from '../validators/auth.schema';
import { asyncHandler as h } from '../utils/asyncHandler';

const router = Router();

router.post('/login', validate(loginSchema), h(auth.login));
router.get('/me', requireAuth, auth.me);
router.put('/change-password', requireAuth, validate(changePasswordSchema), h(auth.changePassword));

export default router;