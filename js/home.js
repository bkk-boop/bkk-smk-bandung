document.addEventListener('DOMContentLoaded', async () => {
  const box = document.getElementById('latestLowongan');
  if (!box) return;
  try {
    const data = await api('getLowongan');
    const countEl = document.getElementById('statLowongan');
    if (countEl) countEl.textContent = data.length;
    if (!data.length) {
      box.innerHTML = '<p class="muted">Belum ada lowongan yang tayang saat ini.</p>';
      return;
    }
    data.slice(0, 3).forEach(l => box.insertAdjacentHTML('beforeend', lowonganCard(l)));
  } catch (e) {
    box.innerHTML = `<p class="alert alert-danger">${esc(e.message)}</p>`;
  }
});
