async function renderStatistik(content) {
  try {
    const s = await api('getStats');
    const c = s.cards;
    content.innerHTML = `
      <div class="stat-cards">
        ${statCard('Alumni', c.alumni)}
        ${statCard('Perusahaan', c.perusahaan)}
        ${statCard('Lowongan Tayang', c.lowonganTayang)}
        ${statCard('Pending Approval', c.lowonganPending)}
        ${statCard('Total Lamaran', c.totalLamaran)}
      </div>
      <div class="grid-2">
        <div class="chart-box"><h3>Lamaran per Status</h3><canvas id="chartStatus"></canvas></div>
        <div class="chart-box"><h3>Lowongan per Jenis Pekerjaan</h3><canvas id="chartJenis"></canvas></div>
      </div>
      <div class="grid-2">
        <div class="chart-box"><h3>Alumni per Jurusan</h3><div id="chartJurusan3d"></div></div>
        <div class="chart-box"><h3>Alumni per Tahun Lulus</h3><div id="chartTahun3d"></div></div>
      </div>
      <div class="grid-2">
        <div class="chart-box"><h3>Tren Lamaran per Bulan</h3><canvas id="chartTren"></canvas></div>
        <div class="chart-box"><h3>Lowongan dengan Pelamar Terbanyak</h3><canvas id="chartTop"></canvas></div>
      </div>`;

    const colors = ['#1d4ed8', '#f59e0b', '#16a34a', '#dc2626', '#64748b', '#4338ca'];
    new Chart(document.getElementById('chartStatus'), {
      type: 'doughnut',
      data: {
        labels: Object.keys(s.lamaranPerStatus),
        datasets: [{ data: Object.values(s.lamaranPerStatus), backgroundColor: colors }]
      },
      options: { plugins: { legend: { position: 'bottom' } } }
    });
    new Chart(document.getElementById('chartJenis'), {
      type: 'bar',
      data: {
        labels: Object.keys(s.lowonganPerJenis),
        datasets: [{ label: 'Lowongan', data: Object.values(s.lowonganPerJenis), backgroundColor: '#1d4ed8' }]
      },
      options: {
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
      }
    });

    const alumni = await api('getAlumni');
    const perJurusan = {}, perTahun = {};
    alumni.forEach(a => {
      const j = String(a.jurusan || '').trim().toUpperCase() || '-';
      perJurusan[j] = (perJurusan[j] || 0) + 1;
      const t = String(a.lulusTahun || '-');
      perTahun[t] = (perTahun[t] || 0) + 1;
    });
    const JURUSAN_PALETTE = { DPIB: 'yellow', GEO: 'red', TITL: 'white', TPM: 'orange', TKR: 'blue', TKJ: 'green' };
    const jurusanLabels = Object.keys(perJurusan).sort((a, b) => {
      const ia = JURUSAN_LIST.indexOf(a), ib = JURUSAN_LIST.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    renderChart3D(document.getElementById('chartJurusan3d'), jurusanLabels, jurusanLabels.map(j => perJurusan[j]), JURUSAN_PALETTE);
    const tahunLabels = Object.keys(perTahun).sort();
    const TAHUN_COLORS = ['violet', 'blue', 'green', 'yellow', 'red', 'orange', 'white'];
    const tahunPalette = {};
    tahunLabels.forEach((t, i) => { tahunPalette[t] = TAHUN_COLORS[i % TAHUN_COLORS.length]; });
    renderChart3D(document.getElementById('chartTahun3d'), tahunLabels, tahunLabels.map(t => perTahun[t]), tahunPalette);

    const bulanLabels = Object.keys(s.lamaranPerBulan || {}).sort();
    new Chart(document.getElementById('chartTren'), {
      type: 'line',
      data: {
        labels: bulanLabels,
        datasets: [{ label: 'Lamaran', data: bulanLabels.map(b => s.lamaranPerBulan[b]), borderColor: '#1d4ed8', backgroundColor: 'rgba(29,78,216,0.1)', fill: true, tension: 0.3 }]
      },
      options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
    });
    const top = s.topLowongan || [];
    new Chart(document.getElementById('chartTop'), {
      type: 'bar',
      data: {
        labels: top.map(t => t.posisi),
        datasets: [{ label: 'Pelamar', data: top.map(t => t.jumlah), backgroundColor: '#16a34a' }]
      },
      options: { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0 } } } }
    });
  } catch (e) {
    content.innerHTML = `<p class="alert alert-danger">${esc(e.message)}</p>`;
  }
}

function statCard(label, value) {
  return `<div class="stat-card"><span class="stat-value">${value}</span><span class="stat-label">${label}</span></div>`;
}

async function renderApproval(content) {
  try {
    const data = (await api('getAllLowongan')).filter(l => l.status === 'pending');
    if (!data.length) {
      content.innerHTML = '<p class="muted">Tidak ada lowongan yang menunggu approval.</p>';
      return;
    }
    content.innerHTML = `<div class="form-msg" id="adminMsg"></div><div class="table-wrap"><table>
      <thead><tr><th>Posisi</th><th>Perusahaan</th><th>Jenis</th><th>Deadline</th><th>Aksi</th></tr></thead>
      <tbody>${data.map(l => `<tr>
        <td>${esc(l.posisi)}</td><td>${esc(l.perusahaan)}</td><td>${esc(l.jenisPekerjaan)}</td><td>${fmtDate(l.deadline)}</td>
        <td>
          <button class="btn btn-sm btn-success" data-setujui="${esc(l.id)}">Setujui</button>
          <button class="btn btn-sm btn-danger" data-tolak="${esc(l.id)}">Tolak</button>
        </td></tr>`).join('')}</tbody>
    </table></div>`;
    document.querySelectorAll('[data-setujui]').forEach(b => b.addEventListener('click', () => approval(b.dataset.setujui, 'disetujui', () => renderApproval(content))));
    document.querySelectorAll('[data-tolak]').forEach(b => b.addEventListener('click', () => approval(b.dataset.tolak, 'ditolak', () => renderApproval(content))));
  } catch (e) {
    content.innerHTML = `<p class="alert alert-danger">${esc(e.message)}</p>`;
  }
}

async function approval(id, status, rerender) {
  const msg = document.getElementById('adminMsg');
  try {
    await api('approvalLowongan', { id, status });
    rerender();
  } catch (e) {
    notify(msg, e.message, 'danger');
  }
}

async function renderAdminLowongan(content) {
  try {
    const data = await api('getAllLowongan');
    content.innerHTML = `<div class="form-msg" id="adminMsg"></div>` + (data.length ? `
      <div class="table-wrap"><table>
        <thead><tr><th>Posisi</th><th>Perusahaan</th><th>Status</th><th>Deadline</th><th>Aksi</th></tr></thead>
        <tbody>${data.map(l => `<tr>
          <td>${esc(l.posisi)}</td><td>${esc(l.perusahaan)}</td><td>${badge(l.status)}</td><td>${fmtDate(l.deadline)}</td>
          <td>
            ${l.status === 'pending' ? `<button class="btn btn-sm btn-success" data-setujui="${esc(l.id)}">Setujui</button><button class="btn btn-sm btn-danger" data-tolak="${esc(l.id)}">Tolak</button>` : ''}
            <button class="btn btn-sm btn-outline" data-edit="${esc(l.id)}">Edit</button>
            <button class="btn btn-sm btn-danger" data-hapus="${esc(l.id)}">Hapus</button>
          </td></tr>`).join('')}</tbody>
      </table></div>` : '<p class="muted">Belum ada lowongan.</p>');

    document.querySelectorAll('[data-setujui]').forEach(b => b.addEventListener('click', () => approval(b.dataset.setujui, 'disetujui', () => renderAdminLowongan(content))));
    document.querySelectorAll('[data-tolak]').forEach(b => b.addEventListener('click', () => approval(b.dataset.tolak, 'ditolak', () => renderAdminLowongan(content))));
    document.querySelectorAll('[data-edit]').forEach(btn => btn.addEventListener('click', () => {
      const l = data.find(x => x.id === btn.dataset.edit);
      openEditModal(l, values => api('updateLowongan', { id: l.id, ...values }), () => renderAdminLowongan(content));
    }));
    document.querySelectorAll('[data-hapus]').forEach(btn => btn.addEventListener('click', async () => {
      if (!confirm('Hapus lowongan ini beserta semua lamarannya?')) return;
      try {
        await api('hapusLowongan', { id: btn.dataset.hapus });
        renderAdminLowongan(content);
      } catch (e) { alert(e.message); }
    }));
  } catch (e) {
    content.innerHTML = `<p class="alert alert-danger">${esc(e.message)}</p>`;
  }
}

let alumniState = null;

async function renderAdminAlumni(content) {
  alumniState = { content, q: '', jurusan: '', tahun: '', sort: 'nama-asc', data: [] };
  content.innerHTML = `
    <div class="form-msg" id="adminMsg"></div>
    <div class="filter-bar">
      <input type="text" id="alumniSearch" placeholder="Cari nama alumni...">
      <select id="alumniJurusan"><option value="">Semua Jurusan</option>${JURUSAN_LIST.map(j => `<option value="${j}">${j}</option>`).join('')}</select>
      <select id="alumniTahun"><option value="">Semua Tahun</option></select>
      <select id="alumniSort">
        <option value="nama-asc">Nama: A → Z</option>
        <option value="nama-desc">Nama: Z → A</option>
        <option value="tahun-asc">Tahun Lulus: Terlama → Terbaru</option>
        <option value="tahun-desc">Tahun Lulus: Terbaru → Terlama</option>
      </select>
    </div>
    <div id="alumniTableBox"><p class="muted">Memuat...</p></div>`;
  document.getElementById('alumniSearch').addEventListener('input', e => { alumniState.q = e.target.value; applyAlumniFilter(); });
  document.getElementById('alumniJurusan').addEventListener('change', e => { alumniState.jurusan = e.target.value; applyAlumniFilter(); });
  document.getElementById('alumniTahun').addEventListener('change', e => { alumniState.tahun = e.target.value; applyAlumniFilter(); });
  document.getElementById('alumniSort').addEventListener('change', e => { alumniState.sort = e.target.value; applyAlumniFilter(); });
  await loadAlumniData();
}

async function loadAlumniData() {
  try {
    alumniState.data = await api('getAlumni');
    const years = [...new Set(alumniState.data.map(a => String(a.lulusTahun || '')))].filter(Boolean).sort();
    document.getElementById('alumniTahun').innerHTML = '<option value="">Semua Tahun</option>' + years.map(y => `<option value="${esc(y)}" ${alumniState.tahun === y ? 'selected' : ''}>${esc(y)}</option>`).join('');
    applyAlumniFilter();
  } catch (e) {
    alumniState.content.innerHTML = `<p class="alert alert-danger">${esc(e.message)}</p>`;
  }
}

function applyAlumniFilter() {
  const s = alumniState;
  const q = s.q.toLowerCase();
  let d = s.data.filter(a => {
    const matchNama = !q || String(a.nama || '').toLowerCase().includes(q);
    const matchJurusan = !s.jurusan || a.jurusan === s.jurusan;
    const matchTahun = !s.tahun || String(a.lulusTahun) === s.tahun;
    return matchNama && matchJurusan && matchTahun;
  });
  const [key, dir] = s.sort.split('-');
  d.sort((a, b) => {
    const cmp = key === 'nama'
      ? String(a.nama || '').localeCompare(String(b.nama || ''), 'id')
      : String(a.lulusTahun || '').localeCompare(String(b.lulusTahun || ''), 'id', { numeric: true });
    return dir === 'asc' ? cmp : -cmp;
  });
  document.getElementById('alumniTableBox').innerHTML = d.length
    ? userTable(d, 'alumni')
    : '<p class="muted">Tidak ada alumni yang cocok dengan filter.</p>';
  bindUserActions(d, 'alumni', loadAlumniData);
}

async function renderAdminPerusahaan(content) {
  try {
    const data = await api('getPerusahaan');
    content.innerHTML = `<div class="form-msg" id="adminMsg"></div>` + userTable(data, 'perusahaan');
    bindUserActions(data, 'perusahaan', () => renderAdminPerusahaan(content));
  } catch (e) {
    content.innerHTML = `<p class="alert alert-danger">${esc(e.message)}</p>`;
  }
}

function userTable(data, role) {
  if (!data.length) return '<p class="muted">Belum ada data.</p>';
  const isAlumni = role === 'alumni';
  const head = isAlumni
    ? '<tr><th>Nama</th><th>NIK</th><th>Email</th><th>Jurusan</th><th>Tahun Lulus</th><th>CV</th><th>Status</th><th>Aksi</th></tr>'
    : '<tr><th>Perusahaan</th><th>Email</th><th>Bidang Industri</th><th>Website</th><th>Status</th><th>Aksi</th></tr>';
  const rows = data.map(u => {
    const actions = `<button class="btn btn-sm btn-outline" data-toggle="${esc(u.id)}">${u.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button>
      <button class="btn btn-sm btn-danger" data-delete="${esc(u.id)}">Hapus</button>`;
    const status = `<td>${u.aktif ? 'Aktif' : 'Nonaktif'}</td>`;
    return isAlumni
      ? `<tr><td>${esc(u.nama)}</td><td>${esc(maskNik(u.nik))}</td><td>${esc(u.email)}</td><td>${esc(u.jurusan)}</td><td>${esc(u.lulusTahun)}</td>
         <td><a href="${esc(u.cvLink)}" target="_blank" rel="noopener">Lihat CV</a></td>${status}<td>${actions}</td></tr>`
      : `<tr><td>${esc(u.namaPerusahaan)}</td><td>${esc(u.email)}</td><td>${esc(u.bidangIndustri)}</td>
         <td>${u.website ? `<a href="${esc(u.website)}" target="_blank" rel="noopener">Link</a>` : '-'}</td>${status}<td>${actions}</td></tr>`;
  }).join('');
  return `<div class="table-wrap"><table><thead>${head}</thead><tbody>${rows}</tbody></table></div>`;
}

function bindUserActions(data, role, rerender) {
  document.querySelectorAll('[data-toggle]').forEach(btn => btn.addEventListener('click', async () => {
    const u = data.find(x => x.id === btn.dataset.toggle);
    try {
      await api('nonaktifkanUser', { role, id: u.id, aktif: !u.aktif });
      rerender();
    } catch (e) { alert(e.message); }
  }));
  document.querySelectorAll('[data-delete]').forEach(btn => btn.addEventListener('click', async () => {
    if (!confirm('Hapus data user ini? Data terkait (lowongan/lamaran) juga akan dihapus.')) return;
    try {
      await api('hapusUser', { role, id: btn.dataset.delete });
      rerender();
    } catch (e) { alert(e.message); }
  }));
}

async function renderRekapLamaran(content) {
  try {
    const data = await api('getAllLamaran');
    if (!data.length) {
      content.innerHTML = '<p class="muted">Belum ada lamaran.</p>';
      return;
    }
    content.innerHTML = `<div class="table-wrap"><table>
      <thead><tr><th>Alumni</th><th>Lowongan</th><th>Status</th><th>Tanggal</th></tr></thead>
      <tbody>${data.map(x => `<tr><td>${esc(x.alumni)}</td><td>${esc(x.lowongan)}</td><td>${badge(x.status)}</td><td>${fmtDate(x.created_at)}</td></tr>`).join('')}</tbody>
    </table></div>`;
  } catch (e) {
    content.innerHTML = `<p class="alert alert-danger">${esc(e.message)}</p>`;
  }
}

async function renderKontak(content) {
  try {
    const data = await api('getKontak');
    if (!data.length) {
      content.innerHTML = '<p class="muted">Belum ada pesan kontak.</p>';
      return;
    }
    content.innerHTML = `<div class="grid">${data.map(k => `<div class="card"><div class="card-body">
      <h3>${esc(k.nama)}</h3>
      <p class="muted">${esc(k.email)} &bull; ${fmtDate(k.created_at)}</p>
      <p>${esc(k.pesan)}</p>
    </div></div>`).join('')}</div>`;
  } catch (e) {
    content.innerHTML = `<p class="alert alert-danger">${esc(e.message)}</p>`;
  }
}

async function renderKirimPesan(content) {
  content.innerHTML = '<p class="muted">Memuat data user...</p>';
  try {
    const alumni = await api('getAlumni');
    const perusahaan = await api('getPerusahaan');
    content.innerHTML = `<form id="kirimPesanForm" class="card form-card wide">
      <h2>Kirim Pesan ke Alumni / Perusahaan</h2>
      <p class="muted" style="margin-bottom:16px;">Pesan akan dikirim ke <strong>email</strong> user yang dipilih.</p>
      <div class="form-grid">
        <div class="form-group"><label>Kepada</label><select name="role" id="kirimRole"><option value="alumni">Alumni</option><option value="perusahaan">Perusahaan</option></select></div>
        <div class="form-group"><label>Pilih User</label><select name="userId" id="kirimUser" required></select></div>
      </div>
      <div class="form-group"><label>Subjek</label><input name="subjek" required></div>
      <div class="form-group"><label>Pesan</label><textarea name="pesan" required></textarea></div>
      <button class="btn" type="submit">Kirim Pesan</button>
      <div class="form-msg" id="kirimMsg"></div>
    </form>`;
    const roleSelect = document.getElementById('kirimRole');
    const userSelect = document.getElementById('kirimUser');
    function fillUsers() {
      const list = roleSelect.value === 'alumni' ? alumni : perusahaan;
      userSelect.innerHTML = list.length
        ? list.map(u => `<option value="${esc(u.id)}">${esc(roleSelect.value === 'alumni' ? u.nama : u.namaPerusahaan)} — ${esc(u.email)}</option>`).join('')
        : '<option value="" disabled>Tidak ada user</option>';
    }
    roleSelect.addEventListener('change', fillUsers);
    fillUsers();
    document.getElementById('kirimPesanForm').addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target;
      const msg = document.getElementById('kirimMsg');
      try {
        const res = await api('kirimPesan', { role: f.role.value, userId: f.userId.value, subjek: f.subjek.value, pesan: f.pesan.value });
        notify(msg, `Pesan berhasil dikirim ke ${res.email}.`, 'success');
        f.subjek.value = '';
        f.pesan.value = '';
      } catch (err) {
        notify(msg, err.message, 'danger');
      }
    });
  } catch (e) {
    content.innerHTML = `<p class="alert alert-danger">${esc(e.message)}</p>`;
  }
}

async function renderRiwayatPesan(content) {
  try {
    const data = await api('getRiwayatPesan');
    if (!data.length) {
      content.innerHTML = '<p class="muted">Belum ada pesan yang dikirim.</p>';
      return;
    }
    content.innerHTML = `<div class="table-wrap"><table>
      <thead><tr><th>Tanggal</th><th>Kepada</th><th>Email</th><th>Subjek</th><th>Pesan</th></tr></thead>
      <tbody>${data.map(m => `<tr>
        <td>${fmtDate(m.created_at)}</td>
        <td>${esc(m.namaUser)}<br><span class="muted">${esc(m.role)}</span></td>
        <td>${esc(m.email)}</td>
        <td>${esc(m.subjek)}</td>
        <td>${esc(m.pesan)}</td>
      </tr>`).join('')}</tbody>
    </table></div>`;
  } catch (e) {
    content.innerHTML = `<p class="alert alert-danger">${esc(e.message)}</p>`;
  }
}

function toCSV(rows, headers) {
  const escCSV = v => {
    const s = String(v ?? '');
    return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const lines = [headers.join(';')];
  rows.forEach(r => lines.push(headers.map(h => escCSV(r[h])).join(';')));
  return '\uFEFF' + lines.join('\r\n');
}

function downloadCSV(filename, csv) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function renderExportData(content) {
  content.innerHTML = `<div class="card form-card wide">
    <h2>Export Data (CSV)</h2>
    <p class="muted" style="margin-bottom:16px;">Unduh data dalam format CSV yang bisa dibuka di Excel. Untuk privasi, <strong>NIK alumni di-masking</strong> dalam export.</p>
    <div class="form-group"><button class="btn" id="exportAlumni" type="button">Export Data Alumni</button></div>
    <div class="form-group"><button class="btn" id="exportLowongan" type="button">Export Data Lowongan</button></div>
    <div class="form-group"><button class="btn" id="exportLamaran" type="button">Export Data Lamaran</button></div>
    <div class="form-msg" id="exportMsg"></div>
  </div>`;
  document.getElementById('exportAlumni').addEventListener('click', () => doExport('alumni'));
  document.getElementById('exportLowongan').addEventListener('click', () => doExport('lowongan'));
  document.getElementById('exportLamaran').addEventListener('click', () => doExport('lamaran'));
}

async function doExport(type) {
  const msg = document.getElementById('exportMsg');
  const date = new Date().toISOString().slice(0, 10);
  try {
    let rows, headers, filename;
    if (type === 'alumni') {
      const data = await api('getAlumni');
      headers = ['ID', 'Nama', 'NIK', 'Tahun Lulus', 'Email', 'No HP', 'Alamat', 'Jurusan', 'Status'];
      rows = data.map(a => ({ ID: a.id, Nama: a.nama, NIK: maskNik(a.nik), 'Tahun Lulus': a.lulusTahun, Email: a.email, 'No HP': a.noHp, Alamat: a.alamat, Jurusan: a.jurusan, Status: a.aktif ? 'Aktif' : 'Nonaktif' }));
      filename = `alumni_${date}.csv`;
    } else if (type === 'lowongan') {
      const data = await api('getAllLowongan');
      headers = ['ID', 'Perusahaan', 'Posisi', 'Jenis', 'Lokasi', 'Formasi', 'Gaji', 'Deadline', 'Status'];
      rows = data.map(l => ({ ID: l.id, Perusahaan: l.perusahaan, Posisi: l.posisi, Jenis: l.jenisPekerjaan, Lokasi: l.lokasi, Formasi: l.jumlahFormasi, Gaji: l.gaji, Deadline: l.deadline, Status: l.status }));
      filename = `lowongan_${date}.csv`;
    } else {
      const data = await api('getAllLamaran');
      headers = ['ID', 'Alumni', 'Lowongan', 'Status', 'Tanggal'];
      rows = data.map(x => ({ ID: x.id, Alumni: x.alumni, Lowongan: x.lowongan, Status: x.status, Tanggal: x.created_at }));
      filename = `lamaran_${date}.csv`;
    }
    downloadCSV(filename, toCSV(rows, headers));
    notify(msg, `File ${filename} berhasil diunduh.`, 'success');
  } catch (e) {
    notify(msg, e.message, 'danger');
  }
}
