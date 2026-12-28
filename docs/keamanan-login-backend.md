# Patch Backend: Keamanan Login (Salted Hash + Rate Limiting)

Dokumen ini berisi patch backend untuk Google Apps Script **BKK Backend** (file `Code.gs`).
Frontend **tidak berubah** — contract API login tetap sama.

## Yang diubah

1. **Hash password dengan salt unik** per user, disimpan sebagai `salt$hash` (bukan SHA-256 polos).
2. **Migrasi transparan**: user lama yang login dengan password benar otomatis di-upgrade ke format salted — **password lama tetap bisa digunakan**.
3. **Rate limiting**: maksimal **5 kali gagal login** per `role|email` → **dikunci 15 menit**; login berhasil mereset hitungan.
4. Tab `login_attempts` dibuat otomatis di Google Sheet.

## Langkah penerapan

1. Paste **block helper keamanan** di bawah (bisa di akhir file `Code.gs`).
2. **Ganti** function `login`, `registerAlumni`, `registerPerusahaan`, dan `buatHashPassword` dengan versi di bawah.
3. **Save** → **Deploy → Manage deployments → New version → Deploy**.

## 1. Block helper keamanan (paste di akhir file)

```javascript
// ===== KEAMANAN: SALTED HASH & RATE LIMITING =====
function hashWithSalt(pw, salt){
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + pw));
}
function makeSaltedHash(pw){
  var salt = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, uid() + '|' + now().getTime()));
  return salt + '$' + hashWithSalt(pw, salt);
}
function verifyPassword(stored, pw){
  stored = String(stored || '');
  if(stored.indexOf('$') > -1){
    var parts = stored.split('$');
    return hashWithSalt(pw, parts[0]) === parts[1];
  }
  return hashPassword(pw) === stored;
}
function attemptSheet(){
  var sh = ss().getSheetByName('login_attempts');
  if(!sh){ sh = ss().insertSheet('login_attempts'); sh.appendRow(['key','attempts','lock_until','last_attempt']); }
  return sh;
}
function rateKey(role, email){ return role + '|' + String(email).toLowerCase(); }
function getAttempt(key){
  var d = attemptSheet().getDataRange().getValues();
  for(var i = 1; i < d.length; i++){
    if(d[i][0] === key) return { row: i + 1, attempts: Number(d[i][1]) || 0, lockUntil: d[i][2] ? new Date(d[i][2]).getTime() : 0 };
  }
  return null;
}
function saveAttempt(key, attempts, lockUntil){
  var sh = attemptSheet();
  var d = sh.getDataRange().getValues();
  for(var i = 1; i < d.length; i++){
    if(d[i][0] === key){
      sh.getRange(i + 1, 2).setValue(attempts);
      sh.getRange(i + 1, 3).setValue(lockUntil ? new Date(lockUntil) : '');
      sh.getRange(i + 1, 4).setValue(now());
      return;
    }
  }
  sh.appendRow([key, attempts, lockUntil ? new Date(lockUntil) : '', now()]);
}
function checkRateLimit(role, email){
  var a = getAttempt(rateKey(role, email));
  var MAX_ATTEMPTS = 5, LOCK_MS = 15 * 60 * 1000;
  if(a && a.lockUntil && a.lockUntil > Date.now()){
    var waitMin = Math.ceil((a.lockUntil - Date.now()) / 60000);
    throw new Error('Terlalu banyak percobaan login gagal. Coba lagi dalam ' + waitMin + ' menit.');
  }
  return { key: rateKey(role, email), attempts: a ? a.attempts : 0, max: MAX_ATTEMPTS, lockMs: LOCK_MS };
}
function recordFailedLogin(rl){
  var attempts = rl.attempts + 1;
  if(attempts >= rl.max){
    saveAttempt(rl.key, 0, Date.now() + rl.lockMs);
    throw new Error('Terlalu banyak percobaan login gagal. Akun dikunci 15 menit. Coba lagi nanti.');
  }
  saveAttempt(rl.key, attempts, 0);
}
function clearFailedLogin(rl){ saveAttempt(rl.key, 0, 0); }
```

## 2. Ganti function `login`

```javascript
function login(b){
  var config = {
    alumni: { sheet: 'alumni', emailCol: 4, passCol: 5, activeCol: 11 },
    perusahaan: { sheet: 'perusahaan', emailCol: 2, passCol: 3, activeCol: 9 },
    admin: { sheet: 'admin', emailCol: 2, passCol: 3, activeCol: null }
  };
  var c = config[b.role];
  if(!c) throw new Error('Role tidak valid.');
  var rl = checkRateLimit(b.role, b.email);
  var row = findRowByEmail(c.sheet, c.emailCol, b.email);
  if(row < 0){ recordFailedLogin(rl); throw new Error('Email atau password salah.'); }
  var data = values(c.sheet)[row - 1];
  var stored = String(data[c.passCol] || '');
  if(!verifyPassword(stored, b.password)){ recordFailedLogin(rl); throw new Error('Email atau password salah.'); }
  if(c.activeCol && data[c.activeCol - 1] !== true) throw new Error('Akun Anda nonaktif. Hubungi admin.');
  if(stored.indexOf('$') === -1){
    tab(c.sheet).getRange(row, c.passCol + 1).setValue(makeSaltedHash(b.password));
  }
  clearFailedLogin(rl);
  var token = createSession(b.role, data[0], data[c.emailCol]);
  return { token: token, role: b.role, userId: data[0] };
}
```

## 3. Ganti function `registerAlumni`

```javascript
function registerAlumni(b){
  if(!b.nama || !b.nik || !b.email || !b.password) throw new Error('Data wajib belum lengkap.');
  if(String(b.password).length < 8) throw new Error('Password minimal 8 karakter.');
  if(findRowByEmail('alumni', 4, b.email) > 0) throw new Error('Email sudah terdaftar.');
  if(!b.cv || !b.cv.contentBase64) throw new Error('CV wajib diupload.');
  if(b.cv.contentBase64.length > 1400000) throw new Error('Ukuran CV maksimal 1 MB.');
  var cvLink = uploadCV(b.cv.fileName || 'CV.pdf', b.cv.contentBase64);
  var id = uid();
  tab('alumni').appendRow([id, b.nama, b.nik, b.lulusTahun, b.email, makeSaltedHash(b.password), b.noHp || '', b.alamat || '', b.jurusan || '', cvLink, true, now()]);
  return { id: id, email: b.email };
}
```

## 4. Ganti function `registerPerusahaan`

```javascript
function registerPerusahaan(b){
  if(!b.namaPerusahaan || !b.email || !b.password) throw new Error('Data wajib belum lengkap.');
  if(String(b.password).length < 8) throw new Error('Password minimal 8 karakter.');
  if(findRowByEmail('perusahaan', 2, b.email) > 0) throw new Error('Email sudah terdaftar.');
  var id = uid();
  tab('perusahaan').appendRow([id, b.namaPerusahaan, b.email, makeSaltedHash(b.password), b.noHp || '', b.alamat || '', b.bidangIndustri || '', b.website || '', true, now()]);
  return { id: id, email: b.email };
}
```

## 5. Ganti helper `buatHashPassword` (opsional, untuk admin manual)

```javascript
function buatHashPassword(){
  Logger.log(makeSaltedHash('GantiPasswordAdmin123!'));
}
```

## Verifikasi

Logika patch telah diuji di sandbox Node.js (dengan stub Apps Script): **5/5 test lulus**
- Salted hash: password benar lulus, salah gagal, salt unik per hash
- Legacy hash (tanpa salt) masih terverifikasi → migrasi transparan
- 5 kali gagal → terkunci 15 menit dengan pesan yang jelas
- Login berhasil → hitungan & kunci direset
- Rate limit terisolasi per `role|email`
