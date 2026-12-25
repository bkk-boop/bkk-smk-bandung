let allLowongan = [];
let currentDetail = null;

document.addEventListener('DOMContentLoaded', async () => {
  const list = document.getElementById('lowonganList');
  if (!list) return;

  try {
    allLowongan = await api('getLowongan');
    renderList(allLowongan);
    const jenisSet = [...new Set(allLowongan.map(l => l.jenisPekerjaan).filter(Boolean))];
    const filter = document.getElementById('filterJenis');
    jenisSet.forEach(j => filter.insertAdjacentHTML('beforeend', `<option value="${esc(j)}">${esc(j)}</option>`));
  } catch (e) {
    list.innerHTML = `<p class="alert alert-danger">${esc(e.message)}</p>`;
  }

  document.getElementById('searchInput').addEventListener('input', applyFilter);
  document.getElementById('filterJenis').addEventListener('change', applyFilter);

  const modal = document.getElementById('detailModal');
  document.getElementById('modalClose').addEventListener('click', () => modal.classList.remove('open'));
  modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('open'); });
  document.getElementById('applyBtn').addEventListener('click', applyLowongan);

  const id = new URLSearchParams(location.search).get('id');
  if (id) {
    const l = allLowongan.find(x => x.id === id);
    if (l) openDetail(l);
  }
});

function applyFilter() {
  const q = document.getElementById('searchInput').value.toLowerCase();
  const jenis = document.getElementById('filterJenis').value;
  const filtered = allLowongan.filter(l => {
    const matchText = [l.posisi, l.perusahaan, l.lokasi].join(' ').toLowerCase().includes(q);
    const matchJenis = !jenis || l.jenisPekerjaan === jenis;
    return matchText && matchJenis;
  });
  renderList(filtered);
}

function renderList(data) {
  const list = document.getElementById('lowonganList');
  if (!data.length) {
    list.innerHTML = '<p class="muted">Tidak ada lowongan yang cocok.</p>';
    return;
  }
  list.innerHTML = '';
  data.forEach(l => list.insertAdjacentHTML('beforeend', lowonganCard(l)));
}

function openDetail(l) {
  currentDetail = l;
  document.getElementById('modalBody').innerHTML = `
    <h2>${esc(l.posisi)}</h2>
    <p class="muted">${esc(l.perusahaan)}</p>
    <div class="detail-row"><strong>Lokasi</strong> ${esc(l.lokasi)}</div>
    <div class="detail-row"><strong>Jenis Pekerjaan</strong> ${esc(l.jenisPekerjaan)}</div>
    <div class="detail-row"><strong>Jumlah Formasi</strong> ${esc(l.jumlahFormasi)}</div>
    <div class="detail-row"><strong>Kisaran Gaji</strong> ${esc(l.gaji)}</div>
    <div class="detail-row"><strong>Deadline</strong> ${fmtDate(l.deadline)}</div>
    <div class="detail-row"><strong>Deskripsi</strong><br>${esc(l.deskripsi)}</div>
    <div class="detail-row"><strong>Kualifikasi</strong><br>${esc(l.kualifikasi)}</div>
    <div class="detail-row"><strong>Dokumen</strong> ${esc(l.persyaratanDokumen)}</div>`;
  document.getElementById('modalMsg').className = '';
  document.getElementById('applyBtn').disabled = false;
  document.getElementById('detailModal').classList.add('open');
}

async function applyLowongan() {
  const msg = document.getElementById('modalMsg');
  const session = Session.get();
  if (!session) { location.href = 'login.html'; return; }
  if (session.role !== 'alumni') {
    notify(msg, 'Hanya akun alumni yang bisa melamar lowongan.', 'danger');
    return;
  }
  try {
    await api('applyLowongan', { lowonganId: currentDetail.id });
    notify(msg, 'Lamaran berhasil dikirim! Perusahaan dan admin telah diberi notifikasi.', 'success');
    document.getElementById('applyBtn').disabled = true;
  } catch (e) {
    notify(msg, e.message, 'danger');
  }
}
