import type { Response } from 'express';
import { prisma } from '../config/prisma';
import { AppError, notFound } from '../errors/AppError';
import { sendPayslip } from './payroll.service';

// employee_id selalu diambil dari akun yang sedang login, tidak pernah dari request,
// sehingga karyawan tidak bisa melihat data orang lain dengan mengubah id di URL.
async function employeeIdOf(userId: number): Promise<number> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { employee_id: true } });
  if (!user?.employee_id) throw new AppError(403, 'Akun ini tidak terhubung ke data karyawan.');
  return user.employee_id;
}

export async function getMyProfile(userId: number) {
  const employeeId = await employeeIdOf(userId);
  const employee = await prisma.employee.findUnique({
    where: { id: employeeId },
    select: {
      id: true,
      employee_code: true,
      name: true,
      email: true,
      position: true,
      department: true,
      join_date: true,
      base_salary: true,
      bank_account: true,
      status: true,
      salary_components: {
        select: { id: true, type: true, name: true, amount: true, is_percentage: true, category: true },
        orderBy: [{ type: 'asc' }, { name: 'asc' }],
      },
    },
  });
  if (!employee) throw notFound('Data karyawan tidak ditemukan.');
  return employee;
}

export async function listMyPayslips(userId: number) {
  const employeeId = await employeeIdOf(userId);
  return prisma.payrollRun.findMany({
    where: { employee_id: employeeId },
    select: {
      id: true,
      base_salary: true,
      total_allowance: true,
      total_bonus: true,
      total_deduction: true,
      total_tax: true,
      total_bpjs: true,
      gross_salary: true,
      net_salary: true,
      component_breakdown: true,
      generated_at: true,
      period: { select: { month: true, year: true, status: true } },
    },
    orderBy: [{ period: { year: 'desc' } }, { period: { month: 'desc' } }],
  });
}

// Slip yang bukan milik pengguna dijawab 404 (bukan 403) agar keberadaannya tidak bocor.
export async function sendMyPayslip(userId: number, runId: number, res: Response) {
  const employeeId = await employeeIdOf(userId);
  const run = await prisma.payrollRun.findFirst({
    where: { id: runId, employee_id: employeeId },
    select: { id: true },
  });
  if (!run) throw notFound('Slip gaji tidak ditemukan.');
  await sendPayslip(run.id, res);
}