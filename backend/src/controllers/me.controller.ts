import type { Request, Response } from 'express';
import * as service from '../services/me.service';
import { idParam } from '../utils/helpers';

export async function getMyProfile(req: Request, res: Response) {
  res.json(await service.getMyProfile(req.user!.id));
}

export async function listMyPayslips(req: Request, res: Response) {
  res.json(await service.listMyPayslips(req.user!.id));
}

export async function downloadMyPayslip(req: Request, res: Response) {
  await service.sendMyPayslip(req.user!.id, idParam(req.params.runId), res);
}