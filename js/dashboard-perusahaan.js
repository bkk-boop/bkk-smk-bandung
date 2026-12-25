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

async function renderPelamar(content) {
  try {
    const data = await api('getPelamar');
    if (!data.length) {
      content.innerHTML = '<p class="muted">Belum ada pelamar untuk lowonganmu.</p>';
      return;
    }
    content.innerHTML = `<div class="form-msg" id="pelamarMsg"></div><div class="table-wrap"><table>
      <thead><tr><th>Alumni</th><th>Lowongan</th><th>Kontak &amp; CV</th><th>Status Lamaran</th></tr></thead>
      <tbody>${data.map(x => `<tr>
        <td><strong>${esc(x.alumni.nama)}</strong><br><span class="muted">${esc(x.alumni.jurusan)}</span></td>
        <td>${esc(x.lowongan)}</td>
        <td><a href="mailto:${esc(x.alumni.email)}">${esc(x.alumni.email)}</a><br>${esc(x.alumni.noHp)}<br><a href="${esc(x.alumni.cvLink)}" target="_blank" rel="noopener">Lihat CV</a></td>
        <td><select data-lamaran="${esc(x.id)}">${STATUS_LAMARAN.map(s => `<option value="${s}" ${x.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></td>
      </tr>`).join('')}</tbody>
    </table></div>`;
    document.querySelectorAll('select[data-lamaran]').forEach(sel => sel.addEventListener('change', async () => {
      const msg = document.getElementById('pelamarMsg');
      try {
        await api('updateStatusLamaran', { lamaranId: sel.dataset.lamaran, status: sel.value });
        notify(msg, 'Status lamaran diperbarui. Alumni telah diberi notifikasi email.', 'success');
      } catch (e) {
        notify(msg, e.message, 'danger');
      }
    }));
  } catch (e) {
    content.innerHTML = `<p class="alert alert-danger">${esc(e.message)}</p>`;
  }
}
