import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import DashboardLayout from '../components/Layout/DashboardLayout';
import api from '../api/axios';

export default function Scan() {
  const [params] = useSearchParams();
  const [code, setCode] = useState(params.get('c') || '');
  const [result, setResult] = useState(null);

  async function send(action) {
    try {
      const { data } = await api.post('/qr/scan', { code: code.trim(), action });
      setResult({ ok: true, text: data.message });
    } catch (err) {
      setResult({ ok: false, text: err.response?.data?.message || 'Absensi gagal.' });
    }
  }

  return (
    <DashboardLayout title="Scan Absensi">
      <div className="max-w-md mx-auto bg-white rounded-xl border border-slate-200 p-6 space-y-3">
        <label className="block text-sm font-medium">
          Kode QR hari ini
          <input value={code} onChange={(e) => setCode(e.target.value)} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
        </label>
        <div className="flex gap-2">
          <button onClick={() => send('in')} disabled={!code} className="flex-1 py-2 bg-accent text-white rounded-lg text-sm disabled:opacity-50">Absen Masuk</button>
          <button onClick={() => send('out')} disabled={!code} className="flex-1 py-2 bg-navy-900 text-white rounded-lg text-sm disabled:opacity-50">Absen Pulang</button>
        </div>
        {result && <p role="alert" className={`text-sm ${result.ok ? 'text-success' : 'text-danger'}`}>{result.text}</p>}
      </div>
    </DashboardLayout>
  );
}
