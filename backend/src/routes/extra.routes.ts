import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth';
import * as budget from '../services/budget.service';
import * as qr from '../services/qr.service';
import * as tickets from '../services/ticket.service';
import { asyncHandler as h } from '../utils/asyncHandler';
import { idParam } from '../utils/helpers';

export const qrRoutes = Router();
qrRoutes.use(requireAuth);
qrRoutes.get('/today', requireRole('admin', 'staff', 'hr'), h(async (_req, res) => { res.json(qr.todayCode()); }));
qrRoutes.post('/scan', h(async (req, res) => { res.json(await qr.scan(req.user!.id, req.body?.code, req.body?.action)); }));

export const budgetRoutes = Router();
budgetRoutes.get('/:year', h(async (req, res) => { res.json(await budget.budgetOverview(Number(req.params.year))); }));
budgetRoutes.put('/:year', requireRole('admin'), h(async (req, res) => {
  res.json(await budget.setBudget(Number(req.params.year), Number(req.body?.amount)));
}));

export const ticketRoutes = Router();
ticketRoutes.use(requireAuth);
ticketRoutes.get('/', h(async (req, res) => { res.json(await tickets.listTickets(req.user!)); }));
ticketRoutes.post('/', h(async (req, res) => { res.status(201).json(await tickets.createTicket(req.user!, req.body ?? {})); }));
ticketRoutes.get('/:id', h(async (req, res) => { res.json(await tickets.getTicket(req.user!, idParam(req.params.id))); }));
ticketRoutes.post('/:id/comments', h(async (req, res) => {
  res.status(201).json(await tickets.addComment(req.user!, idParam(req.params.id), req.body?.body));
}));
ticketRoutes.put('/:id/status', requireRole('admin'), h(async (req, res) => {
  res.json(await tickets.setStatus(req.user!, idParam(req.params.id), req.body?.status));
}));
ticketRoutes.get('/:id/file', h(async (req, res) => {
  const f = await tickets.getFile(req.user!, idParam(req.params.id));
  res.setHeader('Content-Type', f.file_mime!);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.attachment(f.file_name!);
  res.send(Buffer.from(f.file_data!));
}));
