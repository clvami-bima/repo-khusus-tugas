import { z } from 'zod';

const dateString = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)), 'Format tanggal tidak valid (gunakan YYYY-MM-DD).');

const salary = z.coerce
  .number()
  .min(0, 'Gaji pokok tidak boleh negatif.')
  .max(999999999999, 'Gaji pokok terlalu besar.');

const group = z.enum(['pejabat', 'staff']);

export const createEmployeeSchema = z.object({
  employee_code: z.string().trim().min(1, 'Kode karyawan wajib diisi.').max(30),
  name: z.string().trim().min(1, 'Nama wajib diisi.').max(150),
  email: z.string().trim().email('Format email tidak valid.').max(150),
  join_date: dateString,
  position: z.string().trim().max(100).nullish(),
  department: z.string().trim().max(100).nullish(),
  base_salary: salary.nullish(),
  bank_account: z.string().trim().max(50).nullish(),
  employee_group: group.optional(),
});

export const updateEmployeeSchema = z
  .object({
    name: z.string().trim().min(1, 'Nama tidak boleh kosong.').max(150),
    email: z.string().trim().email('Format email tidak valid.').max(150),
    join_date: dateString,
    position: z.string().trim().max(100),
    department: z.string().trim().max(100),
    base_salary: salary,
    bank_account: z.string().trim().max(50),
    status: z.string().trim().min(1).max(20),
    employee_group: group,
  })
  .partial()
  .refine((obj) => Object.keys(obj).length > 0, 'Minimal satu field harus diisi.');

export const listEmployeesQuerySchema = z.object({
  search: z.string().max(100).optional(),
  employee_group: group.or(z.literal('')).optional(),
  department: z.string().max(100).optional(),
  status: z.string().max(20).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});