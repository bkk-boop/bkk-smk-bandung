async function renderPerusahaanLowongan(content) {
  content.innerHTML = `
    <button class="btn" id="toggleFormBtn">+ Tambah Lowongan</button>
    <div id="formContainer" style="display:none; margin-top:20px;"></div>
    <div class="form-msg" id="perusahaanMsg" style="margin-top:12px;"></div>
    <div id="listContainer" style="margin-top:24px;"><p class="muted">Memuat...</p></div>`;

  document.getElementById('toggleFormBtn').addEventListener('click', () => {
    const container = document.getElementById('formContainer');
    if (container.style.display !== 'none') {
      container.style.display = 'none';
      container.innerHTML = '';
      return;
    }
    container.innerHTML = lowonganFormHtml();
    container.style.display = 'block';
    document.getElementById('lowonganForm').addEventListener('submit', async e => {
      e.preventDefault();
      const msg = document.getElementById('lowonganMsg');
      try {
        await api('postLowongan', readLowonganForm(e.target));
        notify(msg, 'Lowongan dikirim! Status: pending approval admin.', 'success');
        container.style.display = 'none';
        container.innerHTML = '';
        loadPerusahaanLowongan();
      } catch (err) {
        notify(msg, err.message, 'danger');
      }
    });
  });

  loadPerusahaanLowongan();
}

async function loadPerusahaanLowongan() {
  const container = document.getElementById('listContainer');
  try {
    const data = await api('getLowonganPerusahaan');
    if (!data.length) {
      container.innerHTML = '<p class="muted">Belum ada lowongan.</p>';
      return;
    }
    container.innerHTML = `<div class="table-wrap"><table>
      <thead><tr><th>Posisi</th><th>Status</th><th>Deadline</th><th>Aksi</th></tr></thead>
      <tbody>${data.map(l => `<tr>
        <td>${esc(l.posisi)}</td><td>${badge(l.status)}</td><td>${fmtDate(l.deadline)}</td>
        <td>
          <button class="btn btn-sm btn-outline" data-edit="${esc(l.id)}">Edit</button>
          <button class="btn btn-sm btn-outline" data-tutup="${esc(l.id)}">Tutup</button>
          <button class="btn btn-sm btn-danger" data-hapus="${esc(l.id)}">Hapus</button>
        </td></tr>`).join('')}</tbody>
    </table></div>`;
    bindLowonganActions(data, loadPerusahaanLowongan);
  } catch (e) {
    container.innerHTML = `<p class="alert alert-danger">${esc(e.message)}</p>`;
  }
}

function bindLowonganActions(data, reload) {
  document.querySelectorAll('[data-edit]').forEach(btn => btn.addEventListener('click', () => {
    const l = data.find(x => x.id === btn.dataset.edit);
    openEditModal(l, values => api('updateLowongan', { id: l.id, ...values }), reload);
  }));
  document.querySelectorAll('[data-tutup]').forEach(btn => btn.addEventListener('click', async () => {
    try {
      await api('tutupLowongan', { id: btn.dataset.tutup });
      reload();
    } catch (e) { alert(e.message); }
  }));
  document.querySelectorAll('[data-hapus]').forEach(btn => btn.addEventListener('click', async () => {
    if (!confirm('Hapus lowongan ini beserta semua lamarannya?')) return;
    try {
      await api('hapusLowongan', { id: btn.dataset.hapus });
      reload();
    } catch (e) { alert(e.message); }
  }));
}

let pelamarState = null;

async function renderPelamar(content) {
  pelamarState = { content, q: '', jurusan: '', status: '', sort: 'nama-asc', data: [] };
  content.innerHTML = `
    <div class="form-msg" id="pelamarMsg"></div>
    <div class="filter-bar">
      <input type="text" id="pelamarSearch" placeholder="Cari nama alumni...">
      <select id="pelamarJurusan"><option value="">Semua Jurusan</option>${JURUSAN_LIST.map(j => `<option value="${j}">${j}</option>`).join('')}</select>
      <select id="pelamarStatus"><option value="">Semua Status</option>${STATUS_LAMARAN.map(s => `<option value="${s}">${s}</option>`).join('')}</select>
      <select id="pelamarSort">
        <option value="nama-asc">Nama: A → Z</option>
        <option value="nama-desc">Nama: Z → A</option>
        <option value="tanggal-asc">Tanggal: Terlama → Terbaru</option>
        <option value="tanggal-desc">Tanggal: Terbaru → Terlama</option>
      </select>
    </div>
    <div id="pelamarTableBox"><p class="muted">Memuat...</p></div>`;
  document.getElementById('pelamarSearch').addEventListener('input', e => { pelamarState.q = e.target.value; applyPelamarFilter(); });
  document.getElementById('pelamarJurusan').addEventListener('change', e => { pelamarState.jurusan = e.target.value; applyPelamarFilter(); });
  document.getElementById('pelamarStatus').addEventListener('change', e => { pelamarState.status = e.target.value; applyPelamarFilter(); });
  document.getElementById('pelamarSort').addEventListener('change', e => { pelamarState.sort = e.target.value; applyPelamarFilter(); });
  await loadPelamarData();
}

async function loadPelamarData() {
  try {
    pelamarState.data = await api('getPelamar');
    applyPelamarFilter();
  } catch (e) {
    pelamarState.content.innerHTML = `<p class="alert alert-danger">${esc(e.message)}</p>`;
  }
}

function applyPelamarFilter() {
  const s = pelamarState;
  const q = s.q.toLowerCase();
  let d = s.data.filter(x => {
    const matchNama = !q || String(x.alumni.nama || '').toLowerCase().includes(q);
    const matchJurusan = !s.jurusan || x.alumni.jurusan === s.jurusan;
    const matchStatus = !s.status || x.status === s.status;
    return matchNama && matchJurusan && matchStatus;
  });
  const [key, dir] = s.sort.split('-');
  d.sort((a, b) => {
    const cmp = key === 'nama'
      ? String(a.alumni.nama || '').localeCompare(String(b.alumni.nama || ''), 'id')
      : String(a.created_at || '').localeCompare(String(b.created_at || ''), 'id');
    return dir === 'asc' ? cmp : -cmp;
  });
  const box = document.getElementById('pelamarTableBox');
  if (!s.data.length) {
    box.innerHTML = '<p class="muted">Belum ada pelamar untuk lowonganmu.</p>';
    return;
  }
  box.innerHTML = d.length ? `<div class="table-wrap"><table>
    <thead><tr><th>Alumni</th><th>Lowongan</th><th>Kontak &amp; CV</th><th>Tanggal</th><th>Status Lamaran</th></tr></thead>
    <tbody>${d.map(x => `<tr>
      <td><strong>${esc(x.alumni.nama)}</strong><br><span class="muted">${esc(x.alumni.jurusan)}</span></td>
      <td>${esc(x.lowongan)}</td>
      <td><a href="mailto:${esc(x.alumni.email)}">${esc(x.alumni.email)}</a><br>${esc(x.alumni.noHp)}<br><button class="btn btn-sm btn-outline" data-cv="${esc(x.alumni.cvLink)}" data-nama="${esc(x.alumni.nama)}">Preview CV</button></td>
      <td>${fmtDate(x.created_at)}</td>
      <td><select data-lamaran="${esc(x.id)}">${STATUS_LAMARAN.map(st => `<option value="${st}" ${x.status === st ? 'selected' : ''}>${st}</option>`).join('')}</select></td>
    </tr>`).join('')}</tbody>
  </table></div>` : '<p class="muted">Tidak ada pelamar yang cocok dengan filter.</p>';
  box.querySelectorAll('[data-cv]').forEach(btn => btn.addEventListener('click', () => openCVPreview(btn.dataset.cv, btn.dataset.nama)));
  box.querySelectorAll('select[data-lamaran]').forEach(sel => sel.addEventListener('change', async () => {
    const msg = document.getElementById('pelamarMsg');
    try {
      await api('updateStatusLamaran', { lamaranId: sel.dataset.lamaran, status: sel.value });
      notify(msg, 'Status lamaran diperbarui. Alumni telah diberi notifikasi email.', 'success');
      loadPelamarData();
    } catch (e) {
      notify(msg, e.message, 'danger');
    }
  }));
}
