async function renderNotifikasi(content) {
  try {
    const res = await api('getNotifSaya');
    const items = res.items;
    if (!items.length) {
      content.innerHTML = '<p class="muted">Belum ada notifikasi.</p>';
    } else {
      content.innerHTML = `<div class="grid">${items.map(n => {
        const title = n.type === 'lamaran' ? 'Update Lamaran' : n.type === 'lowongan' ? 'Update Lowongan' : 'Pelamar Baru';
        return `<div class="card"><div class="card-body">
          <h3>${title} ${n.dibaca ? '' : '<span class="badge badge-pending">Baru</span>'}</h3>
          <p class="muted">${fmtDate(n.created_at)}</p>
          <p>${esc(n.message)}</p>
        </div></div>`;
      }).join('')}</div>`;
    }
    await api('tandaiNotifDibaca');
    if (window.refreshNotifUpdate) window.refreshNotifUpdate();
  } catch (e) {
    content.innerHTML = `<p class="alert alert-danger">${esc(e.message)}</p>`;
  }
}
