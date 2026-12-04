import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Format email tidak valid.').max(150),
  password: z.string().min(1, 'Password wajib diisi.').max(128),
});

export const changePasswordSchema = z.object({
  current_password: z.string().min(1, 'Password saat ini wajib diisi.').max(128),
  new_password: z.string().min(8, 'Password baru minimal 8 karakter.').max(128),
});