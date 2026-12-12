import { prisma } from '../config/prisma';
import { badRequest } from '../errors/AppError';
import { PERIOD_STATUS } from './payroll.service';

// Realisasi = gaji kotor (biaya perusahaan), karena potongan tetap disetor ke pihak lain.
export async function budgetOverview(year: number) {
  if (!Number.isInteger(year) || year < 2000 || year > 2100) throw badRequest('Tahun tidak valid.');
  const [budget, runs] = await Promise.all([
    prisma.payrollBudget.findUnique({ where: { year } }),
    prisma.payrollRun.findMany({
      where: { period: { year, status: { in: [PERIOD_STATUS.COMPLETED, PERIOD_STATUS.LOCKED] } } },
      select: {
        gross_salary: true,
        net_salary: true,
        total_deduction: true,
        period: { select: { month: true } },
        employee: { select: { employee_group: true } },
      },
    }),
  ]);

  const monthly = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, spent: 0 }));
  const groups = { pejabat: 0, staff: 0 };
  let spent = 0;
  let net = 0;
  let deduction = 0;
  for (const r of runs) {
    const gross = Number(r.gross_salary);
    spent += gross;
    net += Number(r.net_salary);
    deduction += Number(r.total_deduction);
    monthly[r.period.month - 1]!.spent += gross;
    groups[r.employee.employee_group === 'pejabat' ? 'pejabat' : 'staff'] += gross;
  }

  // Proyeksi: biaya bulan terakhir diulang untuk bulan setelahnya.
  const last = [...monthly].reverse().find((m) => m.spent > 0);
  const projected = spent + (last ? last.spent * (12 - last.month) : 0);
  const amount = budget ? Number(budget.amount) : 0;

  return { year, budget: amount, spent, net, deduction, remaining: amount - spent, projected, monthly, groups };
}

export async function setBudget(year: number, amount: number) {
  if (!Number.isInteger(year) || year < 2000 || year > 2100) throw badRequest('Tahun tidak valid.');
  if (!Number.isFinite(amount) || amount < 0 || amount > 9e13) throw badRequest('Nilai anggaran tidak valid.');
  await prisma.payrollBudget.upsert({ where: { year }, update: { amount }, create: { year, amount } });
  return budgetOverview(year);
}
