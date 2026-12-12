import { useEffect, useState } from 'react';
import { Bar, BarChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../api/axios';
import StatCard from './StatCard';
import { useAuth } from '../context/AuthContext';

const rupiah = (v) => 'Rp ' + Math.round(Number(v) || 0).toLocaleString('id-ID');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export default function BudgetPanel() {
  const isAdmin = useAuth().user?.role === 'admin';
  const [year, setYear] = useState(new Date().getFullYear());
  const [data, setData] = useState(null);
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setData(null);
    setError('');
    api.get(`/budget/${year}`).then((r) => setData(r.data)).catch(() => setError('Gagal memuat anggaran.'));
  }, [year]);

  async function save(e) {
    e.preventDefault();
    try {
      setData((await api.put(`/budget/${year}`, { amount })).data);
      setAmount('');
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menyimpan anggaran.');
    }
  }

  const used = data?.budget ? Math.round((data.spent / data.budget) * 100) : 0;
  const now = new Date().getFullYear();

  return (
    <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-navy-900">Anggaran Gaji</h2>
        <div className="flex gap-2">
          {[now - 1, now, now + 1].map((y) => (
            <button key={y} onClick={() => setYear(y)} className={`px-3 py-1 rounded-lg text-xs ${y === year ? 'bg-accent text-white' : 'border border-slate-200'}`}>
              {y}
            </button>
          ))}
        </div>
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
      {data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Pagu Anggaran" value={rupiah(data.budget)} />
            <StatCard label="Anggaran Keluar" value={rupiah(data.spent)} sublabel={`${used}% terpakai`} />
            <StatCard label="Anggaran Tersedia" value={rupiah(data.remaining)} accent="success" />
            <StatCard label="Proyeksi Akhir Tahun" value={rupiah(data.projected)} />
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className={`h-full ${used >= 90 ? 'bg-red-500' : 'bg-accent'}`} style={{ width: `${Math.min(used, 100)}%` }} />
          </div>
          {data.budget > 0 && data.projected > data.budget && (
            <p role="alert" className="text-sm text-danger bg-red-50 rounded-lg px-3 py-2">
              Proyeksi melebihi pagu sebesar {rupiah(data.projected - data.budget)}.
            </p>
          )}
          <p className="text-xs text-slate-500">
            Dibayar ke karyawan {rupiah(data.net)} · Potongan disetor {rupiah(data.deduction)} · Pejabat {rupiah(data.groups.pejabat)} · Staff {rupiah(data.groups.staff)}
          </p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data.monthly.map((m) => ({ name: MONTHS[m.month - 1], Realisasi: m.spent }))}>
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(v / 1e5) / 10}jt`} />
              <Tooltip formatter={rupiah} />
              {data.budget > 0 && <ReferenceLine y={data.budget / 12} stroke="#EF4444" strokeDasharray="4 4" />}
              <Bar dataKey="Realisasi" fill="#3B82F6" />
            </BarChart>
          </ResponsiveContainer>
          {isAdmin && (
            <form onSubmit={save} className="flex flex-wrap gap-2">
              <input type="number" min="0" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={`Pagu ${year} (Rp)`} className="px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <button className="px-4 py-2 bg-navy-900 text-white rounded-lg text-sm">Simpan Pagu</button>
            </form>
          )}
        </>
      )}
    </section>
  );
}
