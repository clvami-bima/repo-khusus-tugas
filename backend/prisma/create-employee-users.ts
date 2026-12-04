import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '../src/generated/prisma/client';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

// Membuat akun login (peran `employee`) untuk setiap karyawan yang belum punya akun.
//   email         = email karyawan
//   password awal = kode karyawan (disimpan sebagai hash bcrypt)
// Aman dijalankan berulang: akun yang sudah ada tidak diubah. Jalankan lagi setiap
// ada karyawan baru. Suruh karyawan mengganti password setelah login pertama.
async function main() {
  const employees = await prisma.employee.findMany({ include: { user: true }, orderBy: { id: 'asc' } });
  const rows: Record<string, string>[] = [];
  let created = 0;

  for (const emp of employees) {
    const base = { kode: emp.employee_code, nama: emp.name, email: emp.email };

    if (emp.user) {
      rows.push({ ...base, password_awal: '-', hasil: 'dilewati (sudah punya akun)' });
      continue;
    }

    const taken = await prisma.user.findUnique({ where: { email: emp.email } });
    if (taken) {
      rows.push({ ...base, password_awal: '-', hasil: `dilewati (email dipakai akun ${taken.role})` });
      continue;
    }

    await prisma.user.create({
      data: {
        name: emp.name,
        email: emp.email,
        password_hash: await bcrypt.hash(emp.employee_code, 10),
        role: 'employee',
        employee_id: emp.id,
      },
    });
    created++;
    rows.push({ ...base, password_awal: emp.employee_code, hasil: 'dibuat' });
  }

  console.table(rows);
  console.log(`Selesai. Karyawan: ${employees.length}, akun baru dibuat: ${created}.`);
}

main()
  .catch((err) => {
    console.error('Gagal:', err.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());