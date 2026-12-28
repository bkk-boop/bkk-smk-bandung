const ROLE_LABELS = { alumni: 'Alumni', perusahaan: 'Perusahaan', admin: 'Admin' };

const ROLES = {
  alumni: [
    { id: 'lowongan', label: 'Lowongan Kerja', render: renderAlumniLowongan },
    { id: 'lamaran', label: 'Lamaran Saya', render: renderAlumniLamaran },
    { id: 'pesanSaya', label: 'Pesan Saya', render: renderPesanSaya },
    { id: 'notifikasi', label: 'Notifikasi', render: renderNotifikasi },
    { id: 'profil', label: 'Profil Saya', render: renderProfil }
  ],
  perusahaan: [
    { id: 'lowongan', label: 'Lowongan Saya', render: renderPerusahaanLowongan },
    { id: 'pelamar', label: 'Pelamar', render: renderPelamar },
    { id: 'pesanSaya', label: 'Pesan Saya', render: renderPesanSaya },
    { id: 'notifikasi', label: 'Notifikasi', render: renderNotifikasi },
    { id: 'profil', label: 'Profil Perusahaan', render: renderProfil }
  ],
  admin: [
    { id: 'statistik', label: 'Statistik', render: renderStatistik },
    { id: 'approval', label: 'Approval Lowongan', render: renderApproval },
    { id: 'lowongan', label: 'Semua Lowongan', render: renderAdminLowongan },
    { id: 'alumni', label: 'Data Alumni', render: renderAdminAlumni },
    { id: 'perusahaan', label: 'Data Perusahaan', render: renderAdminPerusahaan },
    { id: 'lamaran', label: 'Rekap Lamaran', render: renderRekapLamaran },
    { id: 'kontak', label: 'Pesan Kontak', render: renderKontak },
    { id: 'kirimPesan', label: 'Kirim Pesan', render: renderKirimPesan },
    { id: 'riwayatPesan', label: 'Riwayat Pesan', render: renderRiwayatPesan },
    { id: 'export', label: 'Export Data', render: renderExportData }
  ]
};

document.addEventListener('DOMContentLoaded', () => {
  const session = Session.get();
  if (!session || !ROLES[session.role]) {
    Session.clear();
    location.href = 'login.html';
    return;
  }

  document.getElementById('userInfo').innerHTML = `Login sebagai <strong>${ROLE_LABELS[session.role]}</strong>`;

  const nav = document.getElementById('sideNav');
  const content = document.getElementById('content');
  const items = ROLES[session.role];

  function showSection(item) {
    document.getElementById('pageTitle').textContent = item.label;
    content.innerHTML = '<p class="muted">Memuat...</p>';
    item.render(content);
  }

  const initialId = location.hash.slice(1);
  const initial = items.find(i => i.id === initialId) || items[0];
  items.forEach(item => {
    const a = document.createElement('a');
    a.href = '#';
    a.className = 'side-link' + (item.id === initial.id ? ' active' : '');
    a.textContent = item.label;
    a.addEventListener('click', e => {
      e.preventDefault();
      location.hash = item.id;
      location.reload();
    });
    nav.appendChild(a);
    item.el = a;
  });
  showSection(initial);

  document.getElementById('logoutBtn').addEventListener('click', async () => {
    try { await api('logout'); } catch (e) { /* sesi sudah tidak valid */ }
    Session.clear();
    location.href = 'login.html';
  });

  const editModal = document.getElementById('editModal');
  document.getElementById('editModalClose').addEventListener('click', () => editModal.classList.remove('open'));
  editModal.addEventListener('click', e => { if (e.target === editModal) editModal.classList.remove('open'); });

  if (session.role === 'alumni' || session.role === 'perusahaan') {
    const notif = document.getElementById('notifPesan');
    const notifUpdate = document.getElementById('notifUpdate');
    const refreshNotif = () => {
      api('getJumlahPesanBaru').then(res => {
        if (res.unread > 0) {
          notif.style.display = '';
          notif.textContent = `📨 Pesan Baru (${res.unread})`;
        } else {
          notif.style.display = 'none';
        }
      }).catch(() => {});
    };
    const refreshNotifUpdate = () => {
      api('getJumlahNotifBaru').then(res => {
        if (res.unread > 0) {
          notifUpdate.style.display = '';
          notifUpdate.textContent = `🔔 Update (${res.unread})`;
        } else {
          notifUpdate.style.display = 'none';
        }
      }).catch(() => {});
    };
    notif.addEventListener('click', () => {
      const item = items.find(i => i.id === 'pesanSaya');
      if (item && item.el) item.el.click();
    });
    notifUpdate.addEventListener('click', () => {
      const item = items.find(i => i.id === 'notifikasi');
      if (item && item.el) item.el.click();
    });
    window.refreshNotifPesan = refreshNotif;
    window.refreshNotifUpdate = refreshNotifUpdate;
    refreshNotif();
    refreshNotifUpdate();
  }

  const cvModal = document.getElementById('cvModal');
  document.getElementById('cvModalClose').addEventListener('click', () => {
    cvModal.classList.remove('open');
    document.getElementById('cvFrame').src = '';
  });
  cvModal.addEventListener('click', e => {
    if (e.target === cvModal) {
      cvModal.classList.remove('open');
      document.getElementById('cvFrame').src = '';
    }
  });
});

// ===== Form lowongan bersama (perusahaan & admin) =====
const JENIS_PEKERJAAN = ['full-time', 'kontrak', 'magang', 'paruh-waktu', 'lain-lain'];
const STATUS_LAMARAN = ['dikirim', 'dilihat', 'diproses', 'diterima', 'ditolak'];

function inputGroup(label, name, value = '', type = 'text') {
  return `<div class="form-group"><label>${label}</label><input type="${type}" name="${name}" value="${esc(value)}" required></div>`;
}

function jurusanOptions(current) {
  const list = JURUSAN_LIST.slice();
  if (current && !list.includes(current)) list.push(current);
  return '<option value="" disabled>Pilih jurusan</option>' + list.map(j => `<option value="${j}" ${current === j ? 'selected' : ''}>${j}</option>`).join('');
}

function lowonganFormHtml(l = {}) {
  const options = JENIS_PEKERJAAN.map(j => `<option value="${j}" ${l.jenisPekerjaan === j ? 'selected' : ''}>${j}</option>`).join('');
  return `<form id="lowonganForm" class="card form-card wide">
    <h2>${l.id ? 'Edit Lowongan' : 'Tambah Lowongan'}</h2>
    <div class="form-grid">
      ${inputGroup('Posisi / Jabatan', 'posisi', l.posisi)}
      ${inputGroup('Lokasi Penempatan', 'lokasi', l.lokasi)}
      ${inputGroup('Jumlah Formasi', 'jumlahFormasi', l.jumlahFormasi, 'number')}
      <div class="form-group"><label>Jenis Pekerjaan</label><select name="jenisPekerjaan">${options}</select></div>
      <div class="form-group"><label>Jurusan yang Dibutuhkan</label><select name="jurusanDibutuhkan"><option value="">Semua Jurusan</option>${JURUSAN_LIST.map(j => `<option value="${j}" ${l.jurusanDibutuhkan === j ? 'selected' : ''}>${j}</option>`).join('')}</select></div>
      ${inputGroup('Kisaran Gaji', 'gaji', l.gaji)}
      ${inputGroup('Deadline', 'deadline', dateInputValue(l.deadline), 'date')}
    </div>
    <div class="form-group"><label>Deskripsi Pekerjaan</label><textarea name="deskripsi" required>${esc(l.deskripsi)}</textarea></div>
    <div class="form-group"><label>Kualifikasi &amp; Persyaratan</label><textarea name="kualifikasi" required>${esc(l.kualifikasi)}</textarea></div>
    <div class="form-group"><label>Persyaratan Dokumen</label><input name="persyaratanDokumen" value="${esc(l.persyaratanDokumen)}"></div>
    <button class="btn" type="submit">Simpan Lowongan</button>
    <div class="form-msg" id="lowonganMsg"></div>
  </form>`;
}

function readLowonganForm(form) {
  return {
    posisi: form.posisi.value,
    deskripsi: form.deskripsi.value,
    kualifikasi: form.kualifikasi.value,
    jumlahFormasi: form.jumlahFormasi.value,
    lokasi: form.lokasi.value,
    jenisPekerjaan: form.jenisPekerjaan.value,
    jurusanDibutuhkan: form.jurusanDibutuhkan.value,
    gaji: form.gaji.value,
    deadline: form.deadline.value,
    persyaratanDokumen: form.persyaratanDokumen.value
  };
}

function openEditModal(l, onSave, onDone) {
  const modal = document.getElementById('editModal');
  document.getElementById('editModalBody').innerHTML = lowonganFormHtml(l);
  modal.classList.add('open');
  document.getElementById('lowonganForm').addEventListener('submit', async e => {
    e.preventDefault();
    const msg = document.getElementById('lowonganMsg');
    try {
      await onSave(readLowonganForm(e.target));
      modal.classList.remove('open');
      onDone();
    } catch (err) {
      notify(msg, err.message, 'danger');
    }
  });
}

// ===== Profil (alumni & perusahaan) =====
async function renderProfil(content) {
  try {
    const p = await api('getProfil');
    if (p.role === 'alumni') renderAlumniProfil(content, p);
    else renderPerusahaanProfil(content, p);
  } catch (e) {
    content.innerHTML = `<p class="alert alert-danger">${esc(e.message)}</p>`;
  }
}

function renderAlumniProfil(content, p) {
  content.innerHTML = `<form id="profilForm" class="card form-card wide">
    <h2>Profil Alumni</h2>
    <div class="form-grid">
      ${inputGroup('Nama Lengkap', 'nama', p.nama)}
      <div class="form-group"><label>Email (tidak dapat diubah)</label><input value="${esc(p.email)}" readonly></div>
      <div class="form-group"><label>NIK</label><input value="${esc(p.nik)}" readonly></div>
      ${inputGroup('Tahun Lulus', 'lulusTahun', p.lulusTahun)}
      ${inputGroup('Nomor HP / WhatsApp', 'noHp', p.noHp)}
      <div class="form-group"><label>Jurusan</label><select name="jurusan" required>${jurusanOptions(p.jurusan)}</select></div>
    </div>
    <div class="form-group"><label>Alamat</label><textarea name="alamat">${esc(p.alamat)}</textarea></div>
    <div class="form-group"><label>CV saat ini: <a href="${esc(p.cvLink)}" target="_blank" rel="noopener">Lihat CV</a> — upload ulang (maks 1 MB) jika ingin mengganti</label><input type="file" name="cv" accept=".pdf,.doc,.docx"></div>
    <button class="btn" type="submit">Simpan Perubahan</button>
    <div class="form-msg" id="profilMsg"></div>
  </form>`;
  document.getElementById('profilForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target;
    const msg = document.getElementById('profilMsg');
    const data = { nama: f.nama.value, lulusTahun: f.lulusTahun.value, noHp: f.noHp.value, alamat: f.alamat.value, jurusan: f.jurusan.value };
    const cvFile = f.cv.files[0];
    try {
      if (cvFile) {
        if (cvFile.size > 1024 * 1024) throw new Error('Ukuran CV maksimal 1 MB.');
        data.cv = { fileName: cvFile.name, contentBase64: await readFileBase64(cvFile) };
      }
      await api('updateProfil', data);
      notify(msg, 'Profil berhasil diperbarui.', 'success');
    } catch (err) {
      notify(msg, err.message, 'danger');
    }
  });
}

function renderPerusahaanProfil(content, p) {
  content.innerHTML = `<form id="profilForm" class="card form-card wide">
    <h2>Profil Perusahaan</h2>
    <div class="form-grid">
      ${inputGroup('Nama Perusahaan', 'namaPerusahaan', p.namaPerusahaan)}
      <div class="form-group"><label>Email (tidak dapat diubah)</label><input value="${esc(p.email)}" readonly></div>
      ${inputGroup('Nomor HP / Kontak Person', 'noHp', p.noHp)}
      ${inputGroup('Bidang Industri', 'bidangIndustri', p.bidangIndustri)}
      ${inputGroup('Website / Instagram', 'website', p.website)}
    </div>
    <div class="form-group"><label>Alamat Perusahaan</label><textarea name="alamat">${esc(p.alamat)}</textarea></div>
    <button class="btn" type="submit">Simpan Perubahan</button>
    <div class="form-msg" id="profilMsg"></div>
  </form>`;
  document.getElementById('profilForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target;
    const msg = document.getElementById('profilMsg');
    try {
      await api('updateProfil', { namaPerusahaan: f.namaPerusahaan.value, noHp: f.noHp.value, alamat: f.alamat.value, bidangIndustri: f.bidangIndustri.value, website: f.website.value });
      notify(msg, 'Profil berhasil diperbarui.', 'success');
    } catch (err) {
      notify(msg, err.message, 'danger');
    }
  });
}
