function renderChart3D(container, labels, values, palette = 'blue') {
  const schemes = {
    blue: { front: '#1d4ed8', top: '#60a5fa', side: '#1e3a8a' },
    orange: { front: '#f59e0b', top: '#fbbf24', side: '#b45309' }
  };
  const s = schemes[palette] || schemes.blue;
  if (!labels.length) {
    container.innerHTML = '<p class="muted">Belum ada data.</p>';
    return;
  }
  const max = Math.max(...values, 1);
  const bars = labels.map((label, i) => {
    const h = Math.max(8, Math.round((values[i] / max) * 80));
    return `<div class="ch3d-item">
      <div class="ch3d-col" style="height:${h}%; --ch3d-front:${s.front}; --ch3d-top:${s.top}; --ch3d-side:${s.side};">
        <span class="ch3d-val">${values[i]}</span>
      </div>
    </div>`;
  }).join('');
  const xlabels = labels.map(l => `<span>${esc(l)}</span>`).join('');
  container.innerHTML = `<div class="ch3d">
    <div class="ch3d-bars">${bars}</div>
    <div class="ch3d-xlabels">${xlabels}</div>
  </div>`;
}
