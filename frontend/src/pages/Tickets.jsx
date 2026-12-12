import { useEffect, useState } from 'react';
import DashboardLayout from '../components/Layout/DashboardLayout';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = { gaji: 'Gaji', absensi: 'Absensi', cuti: 'Cuti', akun: 'Akun', lainnya: 'Lainnya' };
const STATUSES = { open: 'Terkirim', in_progress: 'Ditindaklanjuti', resolved: 'Selesai', rejected: 'Ditolak' };
const EMPTY = { title: '', category: 'gaji', description: '' };
const input = 'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm';
const button = 'px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium disabled:opacity-50';
const time = (v) => new Date(v).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

// Server menyimpan UTC tanpa zona; JSON-nya berakhiran Z sehingga tampil sesuai waktu lokal.
const readFile = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ name: file.name, data: reader.result.split(',')[1] });
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

export default function Tickets() {
  const isAdmin = useAuth().user?.role === 'admin';
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api.get('/tickets').then((r) => setRows(r.data));

  async function act(fn) {
    setBusy(true);
    setError('');
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Permintaan gagal. Coba lagi.');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    act(async () => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function submit(e) {
    e.preventDefault();
    const el = e.target;
    if (file && file.size > 2 * 1024 * 1024) return setError('Ukuran lampiran maksimal 2 MB.');
    act(async () => {
      const { data } = await api.post('/tickets', { ...form, file: file ? await readFile(file) : undefined });
      setOpen(data);
      setForm(EMPTY);
      setFile(null);
      el.reset();
    });
  }

  function sendComment(e) {
    e.preventDefault();
    act(async () => {
      setOpen((await api.post(`/tickets/${open.id}/comments`, { body: comment })).data);
      setComment('');
    });
  }

  function download() {
    act(async () => {
      const res = await api.get(`/tickets/${open.id}/file`, { responseType: 'blob' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(res.data);
      a.download = open.file_name;
      a.click();
      URL.revokeObjectURL(a.href);
    });
  }

  return (
    <DashboardLayout title={isAdmin ? 'Laporan Masuk' : 'Lapor Admin'}>
      {error && <p role="alert" className="mb-3 text-sm text-danger">{error}</p>}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          {!isAdmin && (
            <form onSubmit={submit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <input required maxLength={150} placeholder="Judul kendala" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={input} />
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={input}>
                {Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <textarea required maxLength={4000} rows={4} placeholder="Jelaskan kendala atau kesalahan" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={input} />
              <label className="block text-xs text-slate-500">
                Lampiran (PDF, PNG, JPG, DOCX, maks. 2 MB)
                <input type="file" accept=".pdf,.png,.jpg,.jpeg,.docx" onChange={(e) => setFile(e.target.files[0] || null)} className="block mt-1" />
              </label>
              <button disabled={busy} className={button}>Kirim Laporan</button>
            </form>
          )}
          {rows.length === 0 && <p className="text-sm text-slate-400">Belum ada laporan.</p>}
          {rows.map((t) => (
            <button key={t.id} onClick={() => act(async () => setOpen((await api.get(`/tickets/${t.id}`)).data))} className={`w-full text-left bg-white rounded-xl border p-4 ${open?.id === t.id ? 'border-accent' : 'border-slate-200'}`}>
              <p className="text-sm font-semibold">#{t.id} {t.title}</p>
              <p className="text-xs text-slate-500">
                {CATEGORIES[t.category]} · {STATUSES[t.status]} · {time(t.created_at)}
                {isAdmin && ` · ${t.user.name}`}
              </p>
            </button>
          ))}
        </div>

        {open && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 self-start">
            <h2 className="font-semibold">#{open.id} {open.title}</h2>
            <p className="text-xs text-slate-500">{open.user.name} · {time(open.created_at)} · {STATUSES[open.status]}</p>
            <p className="text-sm whitespace-pre-wrap">{open.description}</p>
            {open.file_name && <button onClick={download} className="text-accent text-sm underline">Unduh {open.file_name}</button>}
            {isAdmin && (
              <div className="flex flex-wrap gap-2">
                {Object.entries(STATUSES).map(([k, v]) => (
                  <button key={k} disabled={busy || open.status === k} onClick={() => act(async () => setOpen((await api.put(`/tickets/${open.id}/status`, { status: k })).data))} className="px-3 py-1 border border-slate-300 rounded-lg text-xs disabled:bg-accent disabled:text-white">
                    {v}
                  </button>
                ))}
              </div>
            )}
            {open.comments.map((c) => (
              <div key={c.id} className="bg-slate-50 rounded-lg px-3 py-2">
                <p className="text-xs text-slate-500">{c.user.name}{c.user.role === 'admin' && ' (Admin)'} · {time(c.created_at)}</p>
                <p className="text-sm whitespace-pre-wrap">{c.body}</p>
              </div>
            ))}
            <form onSubmit={sendComment} className="space-y-2">
              <textarea required maxLength={2000} rows={2} placeholder="Tulis komentar" value={comment} onChange={(e) => setComment(e.target.value)} className={input} />
              <button disabled={busy} className={button}>Kirim Komentar</button>
            </form>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
