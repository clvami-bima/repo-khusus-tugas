import { prisma } from '../config/prisma';
import { badRequest, notFound } from '../errors/AppError';

type Actor = { id: number; role: string };

const CATEGORIES = ['gaji', 'absensi', 'cuti', 'akun', 'lainnya'];
const STATUSES = ['open', 'in_progress', 'resolved', 'rejected'];
const MAX_BYTES = 2 * 1024 * 1024;

// Tipe file ditentukan dari isi (magic bytes), bukan dari klaim klien.
const TYPES = [
  { ext: '.pdf', mime: 'application/pdf', magic: '25504446' },
  { ext: '.png', mime: 'image/png', magic: '89504e47' },
  { ext: '.jpg', mime: 'image/jpeg', magic: 'ffd8ff' },
  { ext: '.jpeg', mime: 'image/jpeg', magic: 'ffd8ff' },
  { ext: '.docx', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', magic: '504b0304' },
];

const summary = {
  id: true, title: true, category: true, description: true, status: true, file_name: true,
  created_at: true, updated_at: true,
  user: { select: { name: true, role: true } },
} as const;

// Non-admin hanya melihat miliknya; milik orang lain dijawab 404.
const scope = (actor: Actor) => (actor.role === 'admin' ? {} : { user_id: actor.id });

async function findOwned(actor: Actor, id: number) {
  const ticket = await prisma.ticket.findFirst({
    where: { id, ...scope(actor) },
    select: {
      ...summary,
      comments: {
        select: { id: true, body: true, created_at: true, user: { select: { name: true, role: true } } },
        orderBy: { created_at: 'asc' },
      },
    },
  });
  if (!ticket) throw notFound('Laporan tidak ditemukan.');
  return ticket;
}
export const getTicket = findOwned;

export function listTickets(actor: Actor) {
  return prisma.ticket.findMany({ where: scope(actor), select: summary, orderBy: { updated_at: 'desc' } });
}

function text(value: unknown, label: string, max: number) {
  const v = typeof value === 'string' ? value.trim() : '';
  if (!v || v.length > max) throw badRequest(`${label} wajib diisi (maksimal ${max} karakter).`);
  return v;
}

function parseFile(file?: { name?: string; data?: string }) {
  if (!file?.name || !file.data) return {};
  const data = Buffer.from(file.data, 'base64');
  const type = TYPES.find((t) => file.name!.toLowerCase().endsWith(t.ext));
  if (!type || !data.toString('hex', 0, 4).startsWith(type.magic)) {
    throw badRequest('Lampiran harus PDF, PNG, JPG, atau DOCX yang valid.');
  }
  if (data.length > MAX_BYTES) throw badRequest('Ukuran lampiran maksimal 2 MB.');
  return { file_name: file.name.replace(/[^\w.\- ]/g, '_').slice(-200), file_mime: type.mime, file_data: data };
}

export async function createTicket(actor: Actor, body: Record<string, any>) {
  if (!CATEGORIES.includes(body.category)) throw badRequest('Kategori tidak valid.');
  const created = await prisma.ticket.create({
    data: {
      user_id: actor.id,
      title: text(body.title, 'Judul', 150),
      category: body.category,
      description: text(body.description, 'Uraian', 4000),
      ...parseFile(body.file),
    },
    select: { id: true },
  });
  return findOwned(actor, created.id);
}

export async function addComment(actor: Actor, id: number, body: unknown) {
  await findOwned(actor, id);
  await prisma.$transaction([
    prisma.ticketComment.create({ data: { ticket_id: id, user_id: actor.id, body: text(body, 'Komentar', 2000) } }),
    prisma.ticket.update({ where: { id }, data: { updated_at: new Date() } }),
  ]);
  return findOwned(actor, id);
}

export async function setStatus(actor: Actor, id: number, status: string) {
  if (!STATUSES.includes(status)) throw badRequest('Status tidak valid.');
  await findOwned(actor, id);
  await prisma.ticket.update({ where: { id }, data: { status } });
  return findOwned(actor, id);
}

export async function getFile(actor: Actor, id: number) {
  const t = await prisma.ticket.findFirst({
    where: { id, ...scope(actor) },
    select: { file_name: true, file_mime: true, file_data: true },
  });
  if (!t?.file_data) throw notFound('Lampiran tidak ditemukan.');
  return t;
}
