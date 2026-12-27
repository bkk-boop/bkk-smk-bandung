const API_URL = 'https://script.google.com/macros/s/AKfycbzBF84reMmEkSCiFdredDrNfT44PgFUh_0zRTXh0_GJ-F7rhbfgpK4Ap2_X8LVZTel18Q/exec';

const JURUSAN_LIST = ['DPIB', 'GEO', 'TITL', 'TPM', 'TKR', 'TKJ'];

const Session = {
  get() {
    try { return JSON.parse(localStorage.getItem('bkk_session')); } catch (e) { return null; }
  },
  set(data) { localStorage.setItem('bkk_session', JSON.stringify(data)); },
  clear() { localStorage.removeItem('bkk_session'); }
};

async function api(action, data = {}) {
  const session = Session.get();
  if (session && session.token) data.token = session.token;
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, ...data })
  });
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || 'Terjadi kesalahan pada server');
  return json.data;
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function maskNik(nik) {
  const s = String(nik || '');
  if (s.length < 8) return s;
  return s.substring(0, 6) + '******' + s.substring(s.length - 4);
}

function fmtDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  return isNaN(d) ? String(value) : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

function dateInputValue(value) {
  if (!value) return '';
  const d = new Date(value);
  if (isNaN(d)) return String(value).slice(0, 10);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function badge(status) {
  const labels = {
    pending: 'Pending', disetujui: 'Tayang', ditolak: 'Ditolak', ditutup: 'Ditutup',
    dikirim: 'Dikirim', dilihat: 'Dilihat', diproses: 'Diproses', diterima: 'Diterima'
  };
  return `<span class="badge badge-${esc(status)}">${labels[status] || esc(status)}</span>`;
}

function notify(el, message, type = 'success') {
  el.className = `alert alert-${type}`;
  el.textContent = message;
}

function readFileBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function lowonganCard(l) {
  return `<article class="card lowongan-card">
    <div class="card-body">
      <span class="badge badge-jenis">${esc(l.jenisPekerjaan)}</span>
      <h3>${esc(l.posisi)}</h3>
      <p class="muted">${esc(l.perusahaan)} &bull; ${esc(l.lokasi)}</p>
      <p class="muted">Deadline: ${fmtDate(l.deadline)}</p>
      <a class="btn btn-sm btn-outline" href="lowongan.html?id=${encodeURIComponent(l.id)}">Lihat Detail</a>
    </div>
  </article>`;
}

function openCVPreview(cvLink, nama) {
  const m = String(cvLink || '').match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (!m) { window.open(cvLink, '_blank'); return; }
  const previewUrl = `https://drive.google.com/file/d/${m[1]}/preview`;
  document.getElementById('cvTitle').textContent = `CV — ${nama || 'Alumni'}`;
  document.getElementById('cvFrame').src = previewUrl;
  document.getElementById('cvFallback').innerHTML = `Tidak tampil? <a href="${esc(previewUrl)}" target="_blank" rel="noopener">Buka di tab baru</a>. Preview terbaik untuk file PDF.`;
  document.getElementById('cvModal').classList.add('open');
}

document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('navToggle');
  if (toggle) toggle.addEventListener('click', () => document.getElementById('navMenu').classList.toggle('open'));
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
});
