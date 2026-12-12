import { useEffect, useState } from 'react';
import DashboardLayout from '../components/Layout/DashboardLayout';
import api from '../api/axios';

const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const TYPE_LABEL = { allowance: 'Tunjangan', deduction: 'Potongan', bonus: 'Bonus' };

const rupiah = (v) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(v) || 0);

const formatDate = (v) =>
  v ? new Date(v).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-';

function Card({ title, children }) {
  return (
    <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
      <h2 className="text-base font-semibold text-navy-900 mb-4">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, value }) {
  return (
    <div>
      <p className="text-xs text-slate-400">{label}</p>
      <p className="text-sm font-medium text-slate-800 mt-0.5 break-words">{value || '-'}</p>
    </div>
  );
}

function ChangePasswordCard() {
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  function update(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (form.next.length < 8) return setError('Password baru minimal 8 karakter.');
    if (form.next !== form.confirm) return setError('Konfirmasi password tidak sama.');

    setSaving(true);
    try {
      await api.put('/auth/change-password', {
        current_password: form.current,
        new_password: form.next,
      });
      setSuccess('Password berhasil diganti.');
      setForm({ current: '', next: '', confirm: '' });
    } catch (err) {
      setError(
        err.response?.data?.errors?.[0]?.message ||
          err.response?.data?.message ||
          'Gagal mengganti password.'
      );
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    'w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-accent focus:border-accent outline-none';

  return (
    <Card title="Ganti Password">
      <p className="text-sm text-slate-500 mb-4">
        Password awal akun Anda adalah kode karyawan. Disarankan segera menggantinya.
      </p>
      <form onSubmit={handleSubmit} className="grid gap-4 max-w-md">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Password saat ini</label>
          <input type="password" required value={form.current} onChange={(e) => update('current', e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Password baru</label>
          <input type="password" required value={form.next} onChange={(e) => update('next', e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Konfirmasi password baru</label>
          <input type="password" required value={form.confirm} onChange={(e) => update('confirm', e.target.value)} className={inputClass} />
        </div>

        {error && (
          <p role="alert" className="text-sm text-danger bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>
        )}
        {success && (
          <p role="status" className="text-sm text-success bg-green-50 border border-green-100 rounded-lg px-3 py-2">{success}</p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="justify-self-start bg-accent hover:bg-blue-600 disabled:opacity-60 text-white font-medium px-4 py-2 rounded-lg text-sm transition-colors"
        >
          {saving ? 'Menyimpan...' : 'Simpan Password'}
        </button>
      </form>
    </Card>
  );
}

export default function MySalary() {
  const [profile, setProfile] = useState(null);
  const [payslips, setPayslips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/me/profile'), api.get('/me/payslips')])
      .then(([p, s]) => {
        if (!active) return;
        setProfile(p.data);
        setPayslips(s.data);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Gagal memuat data gaji.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function downloadPayslip(run) {
    setError('');
    try {
      const res = await api.get(`/me/payslips/${run.id}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `slip-gaji-${MONTHS[run.period.month - 1]}-${run.period.year}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setError('Gagal mengunduh slip gaji.');
    }
  }

  const latest = payslips[0];

  return (
    <DashboardLayout title="Gaji Saya">
      {loading ? (
        <p className="text-sm text-slate-500">Memuat data...</p>
      ) : (
        <div className="grid gap-6 max-w-4xl">
          {error && (
            <p role="alert" className="text-sm text-danger bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>
          )}

          {profile && (
            <>
              <Card title="Gaji Bersih Terakhir">
                {latest ? (
                  <div>
                    <p className="text-3xl font-bold text-navy-900">{rupiah(latest.net_salary)}</p>
                    <p className="text-sm text-slate-500 mt-1">
                      Periode {MONTHS[latest.period.month - 1]} {latest.period.year}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">Belum ada slip gaji untuk Anda.</p>
                )}
              </Card>

              <Card title="Data Saya">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <Field label="Nama" value={profile.name} />
                  <Field label="Kode Karyawan" value={profile.employee_code} />
                  <Field label="Email" value={profile.email} />
                  <Field label="Departemen" value={profile.department} />
                  <Field label="Jabatan" value={profile.position} />
                  <Field label="Tanggal Bergabung" value={formatDate(profile.join_date)} />
                  <Field label="Gaji Pokok" value={rupiah(profile.base_salary)} />
                  <Field label="Rekening Bank" value={profile.bank_account} />
                  <Field label="Status" value={profile.status} />
                </div>
              </Card>

              <Card title="Komponen Gaji">
                {profile.salary_components.length === 0 ? (
                  <p className="text-sm text-slate-500">Belum ada komponen gaji.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-slate-500 border-b border-slate-200">
                          <th className="py-2 pr-4 font-medium">Jenis</th>
                          <th className="py-2 pr-4 font-medium">Nama</th>
                          <th className="py-2 text-right font-medium">Nilai</th>
                        </tr>
                      </thead>
                      <tbody>
                        {profile.salary_components.map((c) => (
                          <tr key={c.id} className="border-b border-slate-100">
                            <td className="py-2 pr-4">{TYPE_LABEL[c.type] || c.type}</td>
                            <td className="py-2 pr-4">{c.name}</td>
                            <td className="py-2 text-right">
                              {c.is_percentage ? `${Number(c.amount)}% = ${rupiah(Math.round((Number(c.amount) / 100) * Number(profile.base_salary)))}` : rupiah(c.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </>
          )}

          <Card title="Riwayat Slip Gaji">
            {payslips.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada slip gaji.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-slate-500 border-b border-slate-200">
                      <th className="py-2 pr-4 font-medium">Periode</th>
                      <th className="py-2 pr-4 text-right font-medium">Gaji Pokok</th>
                      <th className="py-2 pr-4 text-right font-medium">Tunjangan</th>
                      <th className="py-2 pr-4 text-right font-medium">Potongan</th>
                      <th className="py-2 pr-4 text-right font-medium">Gaji Bersih</th>
                      <th className="py-2 text-right font-medium">Slip</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payslips.map((r) => (
                      <tr key={r.id} className="border-b border-slate-100">
                        <td className="py-2 pr-4">{MONTHS[r.period.month - 1]} {r.period.year}</td>
                        <td className="py-2 pr-4 text-right">{rupiah(r.base_salary)}</td>
                        <td className="py-2 pr-4 text-right">{rupiah(r.total_allowance)}</td>
                        <td className="py-2 pr-4 text-right">{rupiah(r.total_deduction)}</td>
                        <td className="py-2 pr-4 text-right font-semibold">{rupiah(r.net_salary)}</td>
                        <td className="py-2 text-right">
                          <button onClick={() => downloadPayslip(r)} className="text-accent hover:underline font-medium">
                            Unduh PDF
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <ChangePasswordCard />
        </div>
      )}
    </DashboardLayout>
  );
}