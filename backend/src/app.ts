import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { requireAuth, requireRole } from './middleware/auth';
import { errorHandler } from './middleware/errorHandler';
import attendanceRoutes from './routes/attendance.routes';
import authRoutes from './routes/auth.routes';
import contractRoutes from './routes/contract.routes';
import departmentRoutes from './routes/department.routes';
import employeeRoutes from './routes/employee.routes';
import hrRoutes from './routes/hr.routes';
import leaveRoutes from './routes/leave.routes';
import meRoutes from './routes/me.routes';
import payrollRoutes from './routes/payroll.routes';
import positionRoutes from './routes/position.routes';
import reportRoutes from './routes/report.routes';
import salaryComponentRoutes from './routes/salaryComponent.routes';
import { budgetRoutes, qrRoutes, ticketRoutes } from './routes/extra.routes';

const app = express();

// CORS dibatasi ke origin frontend yang dikonfigurasi -- bukan wildcard,
// karena aplikasi ini menangani data gaji yang sensitif.
app.use(cors({ origin: env.frontendUrl, credentials: true }));
// Lampiran laporan dikirim base64, batasnya lebih besar. Harus sebelum parser umum.
app.use('/api/tickets', requireAuth, express.json({ limit: '3mb' }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Endpoint uji skenario 5xx untuk koleksi Postman. Tidak aktif di production.
if (env.nodeEnv !== 'production') {
  app.get('/api/debug/error', (_req, _res, next) => {
    next(new Error('Simulasi error server (untuk pengujian 5xx)'));
  });
}

// Hanya peran pengelola yang boleh memakai API manajemen. Peran lain (mis. `employee`)
// hanya boleh memakai /api/auth dan /api/me (data milik sendiri).
const staffOnly = [requireAuth, requireRole('admin', 'staff', 'hr')];

app.use('/api/auth', authRoutes);
app.use('/api/me', meRoutes);
app.use('/api/qr', qrRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/budget', ...staffOnly, budgetRoutes);
app.use('/api/employees', ...staffOnly, employeeRoutes);
app.use('/api/hr', ...staffOnly, hrRoutes);
app.use('/api/salary-components', ...staffOnly, salaryComponentRoutes);
app.use('/api/payroll', ...staffOnly, payrollRoutes);
app.use('/api/reports', ...staffOnly, reportRoutes);
app.use('/api/departments', ...staffOnly, departmentRoutes);
app.use('/api/positions', ...staffOnly, positionRoutes);
app.use('/api/contracts', ...staffOnly, contractRoutes);
app.use('/api/attendance', ...staffOnly, attendanceRoutes);
app.use('/api/leave', ...staffOnly, leaveRoutes);

app.use((_req, res) => {
  res.status(404).json({ message: 'Endpoint tidak ditemukan.' });
});
app.use(errorHandler);

export default app;