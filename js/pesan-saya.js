async function renderPesanSaya(content) {
  try {
    const res = await api('getPesanSaya');
    const msgs = res.messages;
    if (!msgs.length) {
      content.innerHTML = '<p class="muted">Belum ada pesan dari admin.</p>';
    } else {
      content.innerHTML = `<div class="grid">${msgs.map(m => `<div class="card"><div class="card-body">
        <h3>${esc(m.subjek)} ${m.dibaca ? '' : '<span class="badge badge-pending">Baru</span>'}</h3>
        <p class="muted">${fmtDate(m.created_at)} &bull; dari Admin BKK</p>
        <p>${esc(m.pesan)}</p>
      </div></div>`).join('')}</div>`;
    }
    await api('tandaiPesanDibaca');
    if (window.refreshNotifPesan) window.refreshNotifPesan();
  } catch (e) {
    content.innerHTML = `<p class="alert alert-danger">${esc(e.message)}</p>`;
  }
}
