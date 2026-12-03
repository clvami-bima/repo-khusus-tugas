import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';
import { AppError } from '../errors/AppError';

type Source = 'body' | 'query' | 'params';

// Validasi input dengan Zod. Body diganti dengan hasil parse (field asing dibuang,
// string di-trim), sehingga controller/service hanya menerima data yang sudah bersih.
export const validate =
  (schema: ZodType, source: Source = 'body') =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const errors = result.error.issues.map((i) => ({
        field: i.path.join('.'),
        message: i.message,
      }));
      next(new AppError(400, 'Validasi gagal.', { errors }));
      return;
    }
    if (source === 'body') req.body = result.data;
    next();
  };