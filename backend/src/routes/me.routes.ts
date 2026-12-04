import { Router } from 'express';
import * as c from '../controllers/me.controller';
import { requireAuth } from '../middleware/auth';
import { asyncHandler as h } from '../utils/asyncHandler';

const router = Router();

router.use(requireAuth);

// Data milik pengguna yang sedang login (karyawan melihat gajinya sendiri).
router.get('/profile', h(c.getMyProfile));
router.get('/payslips', h(c.listMyPayslips));
router.get('/payslips/:runId/pdf', h(c.downloadMyPayslip));

export default router;