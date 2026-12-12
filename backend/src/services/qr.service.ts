import { createHmac } from 'crypto';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { AppError, badRequest, conflict } from '../errors/AppError';
import { checkIn, checkOut } from './attendance.service';

// Kode harian diturunkan dari secret + tanggal: otomatis berganti tiap hari,
// tidak perlu disimpan, dan tidak bisa ditebak tanpa secret server.
function today(now = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

export function todayCode() {
  const date = today();
  const sign = createHmac('sha256', env.jwtSecret).update(`qr:${date}`).digest('hex').slice(0, 16);
  return { date, code: `${date}.${sign}` };
}

// employee_id diambil dari akun login, jadi tidak bisa absen atas nama orang lain.
export async function scan(userId: number, code: unknown, action: unknown) {
  if (code !== todayCode().code) throw badRequest('Kode QR tidak valid atau sudah kedaluwarsa.');
  if (action !== 'in' && action !== 'out') throw badRequest('Pilih absen masuk atau pulang.');

  const user = await prisma.user.findUnique({ where: { id: userId }, include: { employee: true } });
  if (!user?.employee || user.employee.status !== 'active') {
    throw new AppError(403, 'Akun ini tidak terhubung ke karyawan aktif.');
  }
  const date = todayCode().date;
  const row = await prisma.attendance.findUnique({
    where: { employee_id_attendance_date: { employee_id: user.employee.id, attendance_date: new Date(date) } },
  });

  if (action === 'in') {
    if (row) throw conflict('Anda sudah punya data absensi hari ini.');
    await checkIn({ employee_id: user.employee.id, attendance_date: date, notes: 'Scan QR' });
    return { message: 'Absen masuk berhasil.' };
  }
  if (!row?.check_in) throw badRequest('Anda belum absen masuk hari ini.');
  if (row.check_out) throw conflict('Anda sudah absen pulang hari ini.');
  await checkOut(row.id);
  return { message: 'Absen pulang berhasil.' };
}
