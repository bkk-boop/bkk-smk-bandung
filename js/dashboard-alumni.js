async function renderAlumniLowongan(content) {
  try {
    let profil = null;
    try { profil = await api('getProfil'); } catch (e) { profil = null; }
    const data = await api('getLowongan');
    content.innerHTML = '<div class="form-msg" id="alumniMsg"></div><div id="alumniLowongan"></div>';
    const box = document.getElementById('alumniLowongan');
    if (!data.length) {
      box.innerHTML = '<p class="muted">Belum ada lowongan yang tayang.</p>';
      return;
    }
    const jurusan = profil && profil.role === 'alumni' ? (profil.jurusan || '') : '';
    if (!jurusan) {
      const grid = document.createElement('div');
      grid.className = 'grid';
      box.appendChild(grid);
      data.forEach(l => appendLowonganCard(grid, l, false));
      return;
    }
    const cocok = data.filter(l => !l.jurusanDibutuhkan || l.jurusanDibutuhkan === jurusan);
    const lainnya = data.filter(l => l.jurusanDibutuhkan && l.jurusanDibutuhkan !== jurusan);
    box.insertAdjacentHTML('beforeend', `<h3 style="margin:8px 0;">Rekomendasi untuk Jurusan ${esc(jurusan)}</h3>`);
    if (!cocok.length) {
      box.insertAdjacentHTML('beforeend', '<p class="muted">Belum ada lowongan yang cocok dengan jurusanmu saat ini.</p>');
    } else {
      const grid = document.createElement('div');
      grid.className = 'grid';
      box.appendChild(grid);
      cocok.forEach(l => appendLowonganCard(grid, l, true));
    }
    if (lainnya.length) {
      box.insertAdjacentHTML('beforeend', '<h3 style="margin:20px 0 8px;">Lowongan Lainnya</h3>');
      const grid = document.createElement('div');
      grid.className = 'grid';
      box.appendChild(grid);
      lainnya.forEach(l => appendLowonganCard(grid, l, false));
    }
  } catch (e) {
    content.innerHTML = `<p class="alert alert-danger">${esc(e.message)}</p>`;
  }
}

function appendLowonganCard(box, l, isMatch) {
  const wrapper = document.createElement('div');
  wrapper.innerHTML = lowonganCard(l);
  const card = wrapper.firstElementChild;
  if (isMatch) {
    card.querySelector('.card-body').insertAdjacentHTML('afterbegin', '<span class="badge badge-disetujui">Cocok dengan jurusanmu</span>');
  }
  const btn = document.createElement('button');
  btn.className = 'btn btn-sm';
  btn.textContent = 'Lamar Sekarang';
  btn.addEventListener('click', async () => {
    const msg = document.getElementById('alumniMsg');
    try {
      await api('applyLowongan', { lowonganId: l.id });
      notify(msg, `Lamaran untuk "${l.posisi}" berhasil dikirim.`, 'success');
      btn.disabled = true;
      btn.textContent = 'Terkirim';
    } catch (err) {
      notify(msg, err.message, 'danger');
    }
  });
  card.querySelector('.card-body').appendChild(btn);
  box.appendChild(card);
}

async function renderAlumniLamaran(content) {
  try {
    const data = await api('getLamaranAlumni');
    if (!data.length) {
      content.innerHTML = '<p class="muted">Kamu belum melamar lowongan apa pun.</p>';
      return;
    }
    content.innerHTML = `<div class="table-wrap"><table>
      <thead><tr><th>Posisi</th><th>Tanggal Lamaran</th><th>Status</th></tr></thead>
      <tbody>${data.map(x => `<tr><td>${esc(x.posisi)}</td><td>${fmtDate(x.created_at)}</td><td>${badge(x.status)}</td></tr>`).join('')}</tbody>
    </table></div>`;
  } catch (e) {
    content.innerHTML = `<p class="alert alert-danger">${esc(e.message)}</p>`;
  }
}
