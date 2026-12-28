# Patch Backend Lengkap: Lupa Password + Pelamar + Jurusan Lowongan

Patch ini melengkapi backend Google Apps Script **BKK Backend** (`Code.gs`) untuk tiga fitur yang frontend-nya sudah ter-merge:

- **A. Lupa Password (PR #5)** — action `forgotPassword` & `resetPassword`
- **B. getPelamar created_at (PR #9)** — supaya sorting tanggal lamaran di dashboard perusahaan bekerja
- **C. Jurusan Dibutuhkan (PR #15)** — field `jurusan_dibutuhkan` untuk rekomendasi lowongan

Frontend **tidak berubah**. Semua perubahan backend bisa diterapkan dalam **satu deploy *New version***.

---

## A. Lupa Password

### A1. Di `route()`, tambahkan sebelum `default:`

```javascript
    case 'forgotPassword': return forgotPassword(b);
    case 'resetPassword': return resetPassword(b);
```

### A2. Paste block berikut di akhir `Code.gs`

> **Penting:** sesuaikan `SITE_URL` jika alamat website-mu berbeda. Saat ini `https://bkksmkpu.netlify.app`.

```javascript
// ===== LUPA PASSWORD =====
var SITE_URL = 'https://bkksmkpu.netlify.app';
function roleConfig(role){
  var config = {
    alumni: { sheet: 'alumni', emailCol: 4, passCol: 5 },
    perusahaan: { sheet: 'perusahaan', emailCol: 2, passCol: 3 },
    admin: { sheet: 'admin', emailCol: 2, passCol: 3 }
  };
  return config[role] || null;
}
function forgotPasswordSheet(){
  var sh = ss().getSheetByName('password_resets');
  if(!sh){ sh = ss().insertSheet('password_resets'); sh.appendRow(['token','role','userId','email','expires_at','used']); }
  return sh;
}
function forgotPassword(b){
  var c = roleConfig(b.role);
  if(!c) throw new Error('Role tidak valid.');
  if(!b.email) throw new Error('Email wajib diisi.');
  var row = findRowByEmail(c.sheet, c.emailCol, b.email);
  if(row < 0) return { ok: true };
  var data = values(c.sheet)[row - 1];
  var token = uid().replace(/-/g, '');
  var expires = new Date(Date.now() + 60 * 60 * 1000);
  forgotPasswordSheet().appendRow([token, b.role, data[0], data[c.emailCol], expires, false]);
  var link = SITE_URL + '/reset-password.html?token=' + token + '&role=' + b.role;
  kirimEmail(data[c.emailCol], 'Reset Password BKK', 'Halo,\n\nKami menerima permintaan reset password untuk akun Anda.\n\nBuka link berikut untuk membuat password baru (berlaku 1 jam):\n' + link + '\n\nJika Anda tidak merasa meminta reset, abaikan email ini.\n\nSalam,\nBKK SMK PU Negeri Bandung');
  return { ok: true };
}
function resetPassword(b){
  var c = roleConfig(b.role);
  if(!c) throw new Error('Role tidak valid.');
  if(!b.token) throw new Error('Token reset tidak ada.');
  if(!b.password || String(b.password).length < 8) throw new Error('Password minimal 8 karakter.');
  var sh = forgotPasswordSheet();
  var d = sh.getDataRange().getValues();
  var row = -1;
  for(var i = 1; i < d.length; i++){
    if(d[i][0] === b.token){ row = i + 1; break; }
  }
  if(row < 0) throw new Error('Link reset tidak valid.');
  var r = d[row - 1];
  if(r[1] !== b.role) throw new Error('Link reset tidak valid.');
  if(r[5] === true) throw new Error('Link reset sudah digunakan. Minta link baru.');
  if(new Date(r[4]).getTime() < Date.now()) throw new Error('Link reset sudah kedaluwarsa. Minta link baru.');
  var uRow = findRowById(c.sheet, r[2]);
  if(uRow < 0) throw new Error('User tidak ditemukan.');
  var newHash = (typeof makeSaltedHash === 'function') ? makeSaltedHash(b.password) : hashPassword(b.password);
  tab(c.sheet).getRange(uRow, c.passCol + 1).setValue(newHash);
  sh.getRange(row, 6).setValue(true);
  var sess = sessionSheet().getDataRange().getValues();
  for(var i = sess.length - 1; i > 0; i--){ if(sess[i][2] === r[2]) sessionSheet().deleteRow(i + 1); }
  return { ok: true };
}
```

Perilaku:
- Link reset berlaku **1 jam**, **single-use** (token ditandai `used`)
- Email tidak terdaftar tetap mendapat respons `ok` (tidak bocorkan apakah email terdaftar)
- Setelah reset berhasil, **semua sesi lama user dihapus** (paksa login ulang)
- Password baru disimpan dengan `makeSaltedHash` jika patch keamanan login (PR #17) sudah diterapkan

---

## B. getPelamar — tambahkan `created_at` (PR #9)

Di function `getPelamar`, cari baris `out.push({ ... })` dan **ganti** menjadi:

```javascript
      out.push({ id: d[i][0], lowongan: posMap[d[i][1]], status: d[i][3], created_at: d[i][4], alumni: { nama: a[1] || '-', email: a[4] || '-', noHp: a[6] || '-', jurusan: a[8] || '-', cvLink: a[9] || '-' } });
```

(Hanya tambahkan `created_at: d[i][4],` setelah `status: d[i][3],`.)

---

## C. Jurusan Dibutuhkan (PR #15)

### C1. Google Sheet
Tab `lowongan` → tulis header `jurusan_dibutuhkan` di **sel N1** (sudah dilakukan).

### C2. Apps Script — 5 perubahan kecil

**1. `postLowongan`** — ganti baris `appendRow` menjadi:
```javascript
  tab('lowongan').appendRow([id, s.userId, b.posisi, b.deskripsi, b.kualifikasi, b.jumlahFormasi, b.lokasi, b.jenisPekerjaan, b.gaji, b.deadline, b.persyaratanDokumen, 'pending', now(), b.jurusanDibutuhkan || '']);
```

**2. `updateLowongan`** — tambahkan baris ini **tepat sebelum** `return { ok: true };`:
```javascript
  if(b.jurusanDibutuhkan !== undefined) tab('lowongan').getRange(row, 14).setValue(b.jurusanDibutuhkan);
```

**3. `getLowongan`** — ganti baris `out.push` menjadi:
```javascript
      out.push({ id: d[i][0], perusahaan: pmap[d[i][1]] || '', posisi: d[i][2], deskripsi: d[i][3], kualifikasi: d[i][4], jumlahFormasi: d[i][5], lokasi: d[i][6], jenisPekerjaan: d[i][7], gaji: d[i][8], deadline: d[i][9], persyaratanDokumen: d[i][10], jurusanDibutuhkan: d[i][13] || '' });
```

**4. `getLowonganPerusahaan`** — ganti baris `out.push` menjadi:
```javascript
    if(d[i][1] === s.userId) out.push({ id: d[i][0], posisi: d[i][2], deskripsi: d[i][3], kualifikasi: d[i][4], jumlahFormasi: d[i][5], lokasi: d[i][6], jenisPekerjaan: d[i][7], gaji: d[i][8], deadline: d[i][9], persyaratanDokumen: d[i][10], status: d[i][11], created_at: d[i][12], jurusanDibutuhkan: d[i][13] || '' });
```

**5. `getAllLowongan`** — ganti baris `out.push` menjadi:
```javascript
    out.push({ id: d[i][0], perusahaan: pmap[d[i][1]] || '-', posisi: d[i][2], deskripsi: d[i][3], kualifikasi: d[i][4], jumlahFormasi: d[i][5], lokasi: d[i][6], jenisPekerjaan: d[i][7], gaji: d[i][8], deadline: d[i][9], persyaratanDokumen: d[i][10], status: d[i][11], created_at: d[i][12], jurusanDibutuhkan: d[i][13] || '' });
```

---

## Verifikasi

- Logika lupa password diuji di sandbox Node.js dengan stub Apps Script: **7/7 test lulus**
  - Link reset berisi token & role, email terkirim
  - Email tidak terdaftar → `ok` tanpa leak
  - Reset berhasil: password berubah, token `used`, sesi lama dihapus
  - Token single-use, token invalid/expired ditolak, password < 8 karakter ditolak
- Patch B & C adalah penambahan field pada kode yang sudah ada (berdasarkan `Code.gs` terbaru)
