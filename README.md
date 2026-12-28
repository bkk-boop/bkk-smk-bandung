# BKK SMK Pekerjaan Umum Negeri Bandung

Website **Bursa Kerja Khusus (BKK)** SMK Pekerjaan Umum Negeri Bandung — platform penghubung antara alumni, perusahaan, dan admin BKK.

Dibangun dengan **HTML, CSS, dan JavaScript murni** (tanpa framework), di-deploy sebagai situs statis di **Netlify**, dengan **Google Sheets + Google Apps Script** sebagai database dan API backend.

📖 **Panduan pengguna (alumni, perusahaan, admin):** lihat [PANDUAN-PENGGUNA.md](PANDUAN-PENGGUNA.md) atau halaman online **[panduan.html](panduan.html)** (tautan **Panduan** di navigasi site).

## Fitur

### Halaman Publik
- Beranda dengan lowongan terbaru
- Daftar lowongan yang bisa dilihat semua pengunjung (dengan pencarian & filter)
- Halaman Tentang BKK
- Form Kontak (pesan disimpan ke Google Sheet dan bisa dilihat admin)

### Alumni
- Registrasi & login (nama, NIK, tahun lulus, email, password min. 8 karakter, no. HP/WA, alamat, jurusan via dropdown DPIB/GEO/TITL/TPM/TKR/TKJ, upload CV maks. 1 MB)
- Edit profil & upload ulang CV
- Melihat lowongan dan **melamar langsung lewat website** (data + CV otomatis terkirim)
- Rekomendasi lowongan yang cocok dengan jurusan alumni di dashboard
- Notifikasi update status lamaran di dashboard
- Memantau status lamaran (dikirim → dilihat → diproses → diterima/ditolak)

### Perusahaan
- Registrasi & login (nama perusahaan, email, password, kontak person, alamat, bidang industri, website/Instagram)
- Posting lowongan (posisi, deskripsi, kualifikasi, formasi, lokasi, jenis pekerjaan, **jurusan yang dibutuhkan**, gaji, deadline, dokumen)
- Lowongan tayang setelah **disetujui admin** (pending → disetujui/ditolak)
- Kelola lowongan sendiri (edit, tutup, hapus)
- Melihat pelamar: filter (nama, jurusan, status lamaran) & sorting (nama, tanggal) + mengupdate status lamaran
- Notifikasi approval lowongan & pelamar baru di dashboard
- Preview CV langsung di browser di tabel pelamar
- Notifikasi email otomatis

### Admin
- Dashboard statistik: card jumlah alumni/perusahaan/lowongan/lamaran + chart (donut & bar)
- Data Alumni: filter pencarian berdasarkan nama, jurusan, dan tahun lulus + sorting ascending/descending
- Approval lowongan (setujui/tolak)
- Kelola semua lowongan (edit/hapus)
- Kelola data alumni & perusahaan (nonaktifkan/hapus)
- Rekap semua lamaran
- Melihat pesan kontak
- Kirim Pesan: admin dapat mengirim pesan via email ke alumni atau perusahaan
- Riwayat Pesan: admin dapat melihat seluruh pesan yang pernah dikirim ke alumni/perusahaan
- Export Data: unduh data alumni, lowongan, dan lamaran sebagai CSV (Excel) — NIK di-masking
- Statistik lebih lengkap: tren lamaran per bulan & lowongan dengan pelamar terbanyak
- Pesan Saya (alumni & perusahaan): pesan dari admin muncul di dashboard + indikator jumlah pesan baru di bagian atas dashboard
- Privasi: NIK alumni di-masking di tampilan tabel dan saat export data
- Keamanan login: hash password dengan **salt unik** + **rate limiting** (5 gagal → kunci 15 menit) + **migrasi otomatis** hash lama (patch backend: `docs/keamanan-login-backend.md`)
- Akun admin dibuat manual di Google Sheet

### Akun & Keamanan
- Fitur **Lupa Password** self-service: user memasukkan email → sistem kirim **link reset via email** (berlaku 1 jam, single-use) → user buat password baru
- Proteksi halaman Login/Register: user yang **sudah login** otomatis diarahkan ke dashboard; email duplikat saat register menampilkan pesan + tautan login

## Struktur Proyek

```
├── index.html                  # Beranda
├── lowongan.html               # Daftar lowongan publik + detail + apply
├── tentang.html                # Tentang BKK
├── kontak.html                 # Form kontak
├── login.html                  # Login semua role
├── register.html               # Registrasi alumni & perusahaan
├── lupa-password.html          # Permintaan link reset password
├── reset-password.html         # Halaman buat password baru (dari email)
├── dashboard.html              # Dashboard (role-based: alumni/perusahaan/admin)
├── assets/
│   └── logo.png                # Logo BKK SMK PU
├── css/
│   └── style.css
└── js/
    ├── core.js                 # Konfigurasi API_URL, session, helper bersama
    ├── chart3d.js              # Chart kolom 3D (CSS isometrik, tanpa library)
    ├── home.js                 # Logika beranda
    ├── lowongan.js             # List, filter, detail, apply
    ├── kontak.js               # Form kontak
    ├── auth-pages.js           # Login & registrasi
    ├── dashboard.js            # Shell dashboard + profil
    ├── dashboard-alumni.js
    ├── dashboard-perusahaan.js
    └── dashboard-admin.js
```

## Backend (Google Sheets + Apps Script)

Frontend terhubung ke backend melalui **Web App Apps Script** (`API_URL` di `js/core.js`).

Struktur Google Sheet: tab `alumni`, `perusahaan`, `admin`, `lowongan`, `lamaran`, `kontak` (tab `sessions` dibuat otomatis). CV disimpan di Google Drive (folder `BKK-CV`), link-nya dicatat di Sheet. Password disimpan dalam hash SHA-256. Notifikasi email dikirim via MailApp.

## Menjalankan Lokal

Buka `index.html` di browser, atau jalankan server statis:

```bash
npx serve .
```

## Deploy ke Netlify

1. Push kode ke repository GitHub.
2. Di Netlify: **Add new site → Import an existing project** → pilih repo ini.
3. Build settings: **build command kosong**, **publish directory: `/`** (root).
4. Deploy. Situs statis akan langsung bisa diakses.

## Catatan Keamanan

Untuk proyek sekolah ini, autentikasi memakai token sesi sederhana dan password di-hash SHA-256. Untuk produksi publik skala besar, pertimbangkan upgrade (misal hash dengan salt + rate limiting).
