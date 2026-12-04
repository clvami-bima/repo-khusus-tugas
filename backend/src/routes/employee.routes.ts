import { Router } from 'express';
import * as c from '../controllers/employee.controller';
import { requireAuth, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  createEmployeeSchema,
  listEmployeesQuerySchema,
  updateEmployeeSchema,
} from '../validators/employee.schema';
import { asyncHandler as h } from '../utils/asyncHandler';

const router = Router();

router.use(requireAuth); // semua endpoint karyawan wajib login

// RBAC: admin = CRUD penuh, staff = hanya baca.
// requireRole diletakkan SEBELUM validate agar peran yang tidak berhak mendapat 403, bukan 400.
router.get('/', validate(listEmployeesQuerySchema, 'query'), h(c.listEmployees));
router.get('/:id', h(c.getEmployee));
router.post('/', requireRole('admin'), validate(createEmployeeSchema), h(c.createEmployee));
router.put('/:id', requireRole('admin'), validate(updateEmployeeSchema), h(c.updateEmployee));
router.delete('/:id', requireRole('admin'), h(c.deleteEmployee));

export default router;