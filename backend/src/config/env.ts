import 'dotenv/config';

// Tanggal absensi & jam terlambat memakai zona waktu kantor, bukan zona server.
process.env.TZ ||= 'Asia/Jakarta';

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Environment variable ${name} wajib diisi (lihat .env.example).`);
  }
  return value;
}

export const env = {
  port: Number(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
};

// Secret JWT hanya dibaca dari environment variable. Di production, tolak secret lemah/placeholder.
if (env.nodeEnv === 'production' && (env.jwtSecret.length < 32 || env.jwtSecret.startsWith('change_this'))) {
  throw new Error('JWT_SECRET terlalu lemah untuk production (minimal 32 karakter, bukan placeholder).');
}