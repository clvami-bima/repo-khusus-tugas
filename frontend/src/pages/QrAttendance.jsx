import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import DashboardLayout from '../components/Layout/DashboardLayout';
import api from '../api/axios';

export default function QrAttendance() {
  const [qr, setQr] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    // Dicek tiap menit supaya layar yang dibiarkan terbuka ikut berganti tengah malam.
    async function load() {
      try {
        const { data } = await api.get('/qr/today');
        const image = await QRCode.toDataURL(`${window.location.origin}/scan?c=${data.code}`, { width: 320 });
        setQr({ ...data, image });
        setError('');
      } catch {
        setError('Gagal memuat QR.');
      }
    }
    load();
    const timer = setInterval(load, 60000);
    return () => clearInterval(timer);
  }, []);

  return (
    <DashboardLayout title="QR Absensi">
      <div className="max-w-md mx-auto bg-white rounded-xl border border-slate-200 p-6 text-center space-y-3">
        {error && <p className="text-sm text-danger">{error}</p>}
        {qr && (
          <>
            <p className="text-sm font-semibold">Berlaku tanggal {qr.date}</p>
            <img src={qr.image} alt="QR absensi hari ini" className="mx-auto max-w-full" />
            <p className="text-xs text-slate-500">Scan dengan kamera HP. Atau ketik kode ini di menu Scan Absensi:</p>
            <code className="text-sm break-all">{qr.code}</code>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
