async function renderAlumniLowongan(content) {
  try {
    const data = await api('getLowongan');
    content.innerHTML = `<div class="form-msg" id="alumniMsg"></div><div class="grid" id="alumniLowongan"></div>`;
    const box = document.getElementById('alumniLowongan');
    if (!data.length) {
      box.innerHTML = '<p class="muted">Belum ada lowongan yang tayang.</p>';
      return;
    }
    data.forEach(l => {
      const wrapper = document.createElement('div');
      wrapper.innerHTML = lowonganCard(l);
      const card = wrapper.firstElementChild;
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
    });
  } catch (e) {
    content.innerHTML = `<p class="alert alert-danger">${esc(e.message)}</p>`;
  }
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
