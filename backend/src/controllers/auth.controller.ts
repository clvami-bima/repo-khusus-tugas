import type { Request, Response } from 'express';
import * as authService from '../services/auth.service';

export async function login(req: Request, res: Response) {
  const { email, password } = req.body ?? {};
  res.json(await authService.login(email, password));
}

export function me(req: Request, res: Response) {
  res.json({ user: req.user });
}

export async function changePassword(req: Request, res: Response) {
  const { current_password, new_password } = req.body;
  await authService.changePassword(req.user!.id, current_password, new_password);
  res.status(204).send();
}