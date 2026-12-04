# Dokumentasi Perubahan dan Panduan Kerja Tim (Payroll Admin)

- Ditulis oleh: Bima Yudha Pratama (branch `bima251`), 4 Desember 2026
- Untuk: Muhammad Alfaraby (`alfa270`) dan Ahdan Fadhil Arkan (`ahdan279`)
- Repo: https://github.com/clvami-bima/repo-khusus-tugas
- Posisi `main` saat dokumen ini ditulis: `686f01c` (Merge pull request #1 from clvami-bima/bima251)
- Tag `m02` menunjuk `66fe6d6` dan **tidak boleh dipindah lagi**. Tag itu adalah hasil M02 yang dinilai dosen.

---

## 1. Ringkasan: apa yang sudah dikerjakan Bima

| Perubahan | Commit / PR | Area |
|---|---|---|
| Bantu migrasi backend ke TypeScript + Prisma | PR #3 (`fae66be`) | Backend |
| Halaman Data Master (departemen dan jabatan) | `54090d8` | Frontend |
| Implementasi awal M02 (Zod, RBAC admin/staff, JWT HS256, koleksi Postman) | `46155bd` (branch `m02/backend-api`) | Backend |
| Sinkronisasi `bima251` dengan `main` setelah M02 | `4429852` | Git |
| **Akun login per karyawan** (peran `employee`) dan endpoint "data saya" | `58edf0d` | Backend |
| **Halaman Gaji Saya**, menu dan route per peran, ganti password | `8029f52` | Frontend |
| Merge ke `main` lewat PR #1 (4 commit, 18 berkas) | `686f01c` | Git |

Bagian 2 menjelaskan perubahan terbaru (PR #1). Bagian 4 adalah panduan kerja untuk Alfa dan Ahdan.

---

## 2. Fitur baru: akun login per karyawan

### 2.1 Tujuan

Setiap karyawan punya akun sendiri. Saat login, karyawan hanya melihat data dirinya (profil, komponen gaji, riwayat dan slip gaji PDF), dan tidak bisa membuka data karyawan lain.

### 2.2 Perubahan database

Migrasi baru: `backend/prisma/migrations/20261204000000_add_user_employee_link/`

| Perubahan | Keterangan |
|---|---|
| `users.employee_id` | Kolom baru `INTEGER`, boleh kosong, **unik** |
| Foreign key | `users.employee_id` mengacu ke `employees.id`, `ON DELETE CASCADE` |

Akibatnya satu karyawan punya paling banyak satu akun. Kalau data karyawan dihapus, akunnya ikut terhapus. Akun `admin` dan `staff` tidak terhubung ke karyawan (`employee_id` kosong).

**Semua anggota wajib menjalankan migrasi ini di database lokal masing-masing** (lihat bagian 4.1).

### 2.3 Perubahan backend

| Berkas | Perubahan |
|---|---|
| `prisma/schema.prisma` | Relasi `User.employee_id` dan `Employee.user` |
| `src/app.ts` | Semua API manajemen dibungkus `requireAuth` dan `requireRole('admin','staff','hr')`. Route `/api/me` ditambahkan |
| `src/routes/me.routes.ts`, `controllers/me.controller.ts`, `services/me.service.ts` | Endpoint data milik sendiri |
| `src/services/auth.service.ts`, `controllers/auth.controller.ts`, `routes/auth.routes.ts` | `PUT /api/auth/change-password` |
| `src/validators/auth.schema.ts` | Skema `changePasswordSchema` |
| `prisma/create-employee-users.ts` | Script pembuat akun untuk karyawan (`npm run create-employee-users`) |

### 2.4 Endpoint baru

| Method | Endpoint | Fungsi | Respons |
|---|---|---|---|
| GET | `/api/me/profile` | Profil, gaji pokok, dan komponen gaji milik sendiri | 200 |
| GET | `/api/me/payslips` | Riwayat slip gaji milik sendiri | 200 |
| GET | `/api/me/payslips/:runId/pdf` | Unduh slip PDF milik sendiri | 200 (PDF), 404 jika bukan milik sendiri |
| PUT | `/api/auth/change-password` | Ganti password (`current_password`, `new_password` minimal 8 karakter) | 204, 400 jika password lama salah |

### 2.5 Hak akses setelah perubahan

| Kelompok endpoint | admin | staff | hr | employee |
|---|---|---|---|---|
| `/api/auth/login`, `/api/auth/me`, `/api/auth/change-password` | ya | ya | ya | ya |
| `/api/me/*` | 403 (tidak terhubung ke karyawan) | 403 | 403 | ya |
| `/api/employees`, `/api/hr`, `/api/salary-components`, `/api/payroll`, `/api/reports`, `/api/departments`, `/api/positions`, `/api/contracts`, `/api/attendance`, `/api/leave` | ya | ya | ya | **403** |

Aturan per endpoint di dalam masing-masing router tetap berlaku (misalnya hapus data hanya untuk `admin`, dan tulis data karyawan hanya untuk `admin`). Belum ada akun dengan peran `hr` di data seed.

### 2.6 Keamanan

- `employee_id` selalu diambil dari akun yang sedang login, **tidak pernah dari request**. Mengubah id di URL tidak membuka data orang lain.
- Slip milik orang lain dijawab **404** (bukan 403), supaya keberadaannya tidak bocor.
- Password disimpan sebagai hash bcrypt.
- Password awal = kode karyawan (mudah ditebak). Karena itu ada fitur ganti password, dan karyawan sebaiknya menggantinya setelah login pertama.

### 2.7 Perubahan frontend

| Berkas | Perubahan |
|---|---|
| `src/pages/MySalary.jsx` (baru) | Halaman **Gaji Saya**: gaji bersih terakhir, data saya, komponen gaji, riwayat slip beserta unduh PDF, form ganti password |
| `src/App.jsx` | Route per peran. Halaman utama `/` mengarahkan karyawan ke `/my-salary` |
| `src/components/ProtectedRoute.jsx` | Parameter `roles`. Peran yang tidak berhak dialihkan ke halaman utamanya |
| `src/components/Layout/Sidebar.jsx` | Karyawan hanya melihat menu "Gaji Saya", judul menjadi "Portal Karyawan" |
| `src/components/Layout/Topbar.jsx` | Menampilkan nama pengguna |

Perlindungan sesungguhnya ada di backend. Route frontend hanya mengatur tampilan.

### 2.8 Script pembuat akun

```powershell
cd backend
npm run create-employee-users
```

- Untuk setiap karyawan yang belum punya akun: email = email karyawan, password awal = kode karyawan, peran `employee`.
- Aman dijalankan berulang. Karyawan yang sudah punya akun dilewati, dan email yang bentrok dengan akun lain dilewati beserta alasannya di tabel hasil.
- **Karyawan yang ditambahkan lewat website belum otomatis punya akun.** Jalankan script ini lagi setiap ada karyawan baru.

### 2.9 Perubahan perilaku yang perlu diketahui

- Peran `employee` **belum bisa mengajukan cuti**, karena `/api/leave` kini khusus pengelola. Rencana lanjutan: `/api/me/leave`.
- Payroll hanya dijalankan untuk karyawan berstatus `active`. Karyawan nonaktif tidak punya slip.
- Data karyawan lokal (hasil input manual di website) tidak ada di Git. Setiap anggota punya data sendiri di database lokalnya.

---

## 3. Data Master (frontend)

Halaman `/master-data` (menu "Data Master") punya dua tab, **Departemen** dan **Jabatan**, dengan tambah, ubah, dan hapus. Tombol tulis hanya tampil untuk `admin`. Halaman ini memakai API `/api/departments` dan `/api/positions` yang sudah ada.

---

## 4. Panduan kerja untuk Alfa (`alfa270`) dan Ahdan (`ahdan279`)

### 4.1 Wajib dilakukan sekali sekarang (setelah PR #1 di-merge)

Database lokal belum punya kolom `employee_id`. Tanpa migrasi, backend bisa error. Jalankan di PowerShell:

```powershell
cd C:\dev\repo-khusus-tugas
git fetch --all --tags
git switch main
git pull
cd backend
npm install
npm run prisma:deploy
npm run prisma:generate
npm run create-employee-users
cd ..\frontend
npm install
```

`create-employee-users` bersifat opsional, hanya untuk membuat akun karyawan di database lokalmu. Kalau `prisma:generate` gagal dengan error `EPERM` di Windows, hentikan dulu backend yang sedang berjalan, lalu ulangi.

Pastikan `git tag` dan `git ls-remote --tags origin m02` masih menunjuk `66fe6d6826713a59a991e2caf50da7a1ad886d82`.

### 4.2 Setup dari nol (laptop baru)

1. Pasang Node.js, Git, dan PostgreSQL. Buat satu database kosong (nama bebas, mis. `payroll_db`).
2. Kloning repo:

```powershell
git clone https://github.com/clvami-bima/repo-khusus-tugas.git C:\dev\repo-khusus-tugas
```

3. Siapkan file lingkungan (**jangan di-commit**, sudah masuk `.gitignore`):

```powershell
cd C:\dev\repo-khusus-tugas\backend
copy .env.example .env
cd ..\frontend
copy .env.example .env
```

Isi `backend\.env`:

| Variabel | Isi |
|---|---|
| `DATABASE_URL` | URL PostgreSQL lokalmu, mis. `postgresql://USER:PASSWORD@localhost:5432/NAMA_DB` |
| `JWT_SECRET` | String acak panjang (minimal 32 karakter), jangan dibagikan |
| `JWT_EXPIRES_IN` | Default `8h` |
| `PORT` | Default `4000` |
| `FRONTEND_URL` | `http://localhost:5173` |

4. Pasang dependensi, migrasi, dan data awal:

```powershell
cd C:\dev\repo-khusus-tugas\backend
npm install
npm run prisma:deploy
npm run seed
npm run create-employee-users

cd ..\frontend
npm install
```

`npm run seed` hanya menambah akun `admin`, `staff`, dan contoh karyawan `EMP001` sampai `EMP003` jika belum ada. CI memakai seed ini, jadi **jangan menghapus atau mengubah isinya tanpa mengecek CI dan tes Playwright**.

5. Jalankan (dua terminal, biarkan hidup):

```powershell
# Terminal 1
cd C:\dev\repo-khusus-tugas\backend
npm run dev
```

```powershell
# Terminal 2
cd C:\dev\repo-khusus-tugas\frontend
npm run dev
```

Backend di `http://localhost:4000` (cek `http://localhost:4000/api/health`), frontend di `http://localhost:5173`.

### 4.3 Alur kerja harian

Satu orang, satu branch:

| Orang | Branch | Area utama (sesuai Jobdesc di Milestone 1) |
|---|---|---|
| Muhammad Alfaraby | `alfa270` | Backend (`backend/src`, `backend/prisma`, `backend/tests`, koleksi Postman) |
| Ahdan Fadhil Arkan | `ahdan279` | DevOps (`.github/workflows`, CI, tes Playwright di `frontend/tests`) |
| Bima Yudha Pratama | `bima251` | Frontend (`frontend/src`) |

Boleh bekerja lintas area, asal dikabarkan ke tim supaya tidak bentrok.

Langkah tiap kali mulai bekerja:

```powershell
cd C:\dev\repo-khusus-tugas
git fetch --all
git switch NAMA-BRANCH-KAMU
git merge origin/main
```

Setelah selesai mengerjakan sesuatu:

```powershell
git status -s
git add BERKAS-YANG-DIUBAH
git commit -m "feat(area): deskripsi singkat"
git push origin NAMA-BRANCH-KAMU
```

Lalu di GitHub:

1. Buka **Pull requests**, **New pull request**, pilih **base: `main`** dan **compare: branch kamu**.
2. Isi judul dan deskripsi (apa yang berubah dan cara mengujinya).
3. Tunggu pengecekan CI hijau.
4. Klik **Merge pull request** (merge biasa, bukan squash), lalu **Confirm merge**.
5. **Jangan hapus branch** setelah merge. Branch berguna sebagai bukti kontribusi.

Sebelum `git add`, selalu lihat `git status -s`. Pastikan hanya berkas yang memang kamu ubah yang ikut, dan tidak ada `.env`.

### 4.4 Aturan tim

1. **Jangan push langsung ke `main`.** Selalu lewat Pull Request dari branch masing-masing.
2. **Jangan memindahkan atau menghapus tag `m02`.** Jangan jalankan `git tag -f m02` atau `git push -f origin m02`.
3. **Jangan commit rahasia:** `.env`, password asli, token, dump database. Kalau terlanjur ter-push, segera ganti `JWT_SECRET` dan password terkait, lalu beri tahu tim.
4. **Jangan menulis ulang riwayat** branch yang sudah di-push (`push --force`, `rebase` pada branch bersama).
5. **Pesan commit** memakai pola `jenis(area): deskripsi`, mis. `feat(auth): ...`, `fix(frontend): ...`, `test(m02): ...`, `docs: ...`.
6. **Bentuk API adalah kontrak dengan frontend.** Kalau mengubah nama field atau kode status, beri tahu tim dan perbarui koleksi Postman dan tes.
7. **Pahami sebelum mengumpulkan.** Setiap anggota harus bisa menjelaskan kode yang ada di repo saat ditanya dosen.
8. Akun seed (`admin123`, `staff123`) dan password awal karyawan (kode karyawan) **hanya untuk pengembangan**, jangan dipakai di server publik.

### 4.5 Mengubah skema database (Prisma)

1. Ubah `backend/prisma/schema.prisma`.
2. Buat migrasi:

```powershell
cd backend
npm run prisma:migrate -- --name deskripsi_singkat
```

3. Commit **folder migrasi baru** bersama `schema.prisma`.
4. **Jangan mengedit migrasi yang sudah di-push**. Buat migrasi baru.
5. Anggota lain menerapkannya dengan `npm run prisma:deploy` setelah `git pull`/merge, dan `npm run prisma:generate` bila perlu.
6. Kabari tim setiap ada migrasi baru, karena database lokal mereka perlu diperbarui.

### 4.6 Checklist sebelum push atau PR

Backend (jalankan dari folder `backend`):

```powershell
npm run typecheck
npm test
```

Dengan backend menyala dan database sudah di-seed, dari root repo:

```powershell
npx --yes newman run backend\postman\payroll-api-m02.postman_collection.json
```

Hasil yang diharapkan: `typecheck` bersih, semua tes lulus, dan newman `failed = 0`.

Frontend (dari folder `frontend`):

```powershell
npm run build
```

Langkah CI yang persis ada di `.github/workflows/ci.yml`. Berdasarkan riwayat commit, CI menjalankan PostgreSQL, migrasi, seed, menunggu backend di port 4000, lalu tes Playwright.

### 4.7 Pembagian tugas lanjutan (usulan, belum dikerjakan)

| Untuk | Tugas |
|---|---|
| Alfa (backend) | Tambah request Postman dan tes untuk peran `employee` (403 di endpoint manajemen, 404 untuk slip milik orang lain, ganti password). Tambah `/api/me/leave` (Cuti Saya) dan `/api/me/attendance` (Absen Saya) |
| Ahdan (DevOps) | Tambah tes Playwright untuk login karyawan dan penjagaan route (karyawan membuka `/employees` dialihkan ke Gaji Saya). Pastikan langkah CI membuat akun karyawan uji (mis. lewat `npm run create-employee-users`) |
| Bima (frontend) | Halaman Cuti Saya dan Absen Saya setelah endpoint tersedia, serta pembaruan README |

---

## 5. Akun untuk uji coba (lingkungan pengembangan)

| Peran | Email | Password | Keterangan |
|---|---|---|---|
| admin | `admin@company.com` | `admin123` | Akses penuh, dari `npm run seed` |
| staff | `staff@company.com` | `staff123` | Hanya baca, dari `npm run seed` |
| employee | email karyawan di database | kode karyawan (mis. `EMP001`) | Dari `npm run create-employee-users`, huruf besar kecil berpengaruh |

Contoh uji cepat peran karyawan: login sebagai karyawan, harus langsung masuk ke Gaji Saya. Mengetik `localhost:5173/employees` di address bar harus dialihkan kembali ke Gaji Saya. Slip bisa diunduh setelah admin menjalankan payroll di menu Proses Payroll.

---

## 6. Pemecahan masalah

| Gejala | Penyebab umum | Solusi |
|---|---|---|
| Error Prisma `P2022` atau pesan kolom `employee_id` tidak ada | Migrasi terbaru belum diterapkan | `npm run prisma:deploy`, lalu `npm run prisma:generate` |
| `Unable to connect to the remote server` saat menguji API | Backend belum menyala | `npm run dev` di folder `backend`, tunggu "Payroll API berjalan" |
| `P1001` atau tidak bisa konek database | PostgreSQL mati atau `DATABASE_URL` salah | Nyalakan PostgreSQL dan cek `backend\.env` |
| Login karyawan gagal (401) | Akun belum dibuat, atau password bukan kode karyawan | `npm run create-employee-users`, lalu coba lagi (huruf besar kecil berpengaruh) |
| Karyawan baru tidak bisa login | Akun tidak dibuat otomatis | Jalankan `npm run create-employee-users` |
| Karyawan mendapat 403 di `/api/employees` dan sejenisnya | Memang disengaja | Gunakan halaman Gaji Saya (`/api/me/*`) |
| Admin atau staff mendapat 403 di `/api/me/profile` | Akun tidak terhubung ke karyawan, disengaja | Endpoint itu hanya untuk akun peran karyawan |
| Slip gaji kosong | Payroll belum dijalankan, atau karyawan tidak aktif | Jalankan payroll di menu Proses Payroll, pastikan status karyawan `active` |
| Newman gagal di request 06 (409) | Ada sisa data uji dari run sebelumnya | Hapus karyawan sisa uji, atau jalankan ulang |
| `git push` ditolak (rejected) | Branch di GitHub lebih baru | `git fetch --all`, `git merge origin/NAMA-BRANCH`, selesaikan konflik, push lagi |
| Konflik saat merge | Dua orang mengubah berkas yang sama | Selesaikan di VS Code, pertahankan kerja teman, lalu `git add` dan `git commit`. Tanya tim bila ragu |
| Port 4000 atau 5173 sudah dipakai | Proses lama masih hidup | Tutup terminal lama, atau hentikan proses yang memakai port itu |

---

## 7. Ringkasan perintah

| Keperluan | Perintah |
|---|---|
| Ambil perubahan terbaru | `git fetch --all`, lalu `git merge origin/main` di branch kamu |
| Terapkan migrasi | `cd backend`, `npm run prisma:deploy`, `npm run prisma:generate` |
| Buat akun karyawan | `cd backend`, `npm run create-employee-users` |
| Jalankan backend | `cd backend`, `npm run dev` |
| Jalankan frontend | `cd frontend`, `npm run dev` |
| Cek tipe dan tes backend | `cd backend`, `npm run typecheck`, `npm test` |
| Uji API otomatis | `npx --yes newman run backend\postman\payroll-api-m02.postman_collection.json` |
| Build frontend | `cd frontend`, `npm run build` |
