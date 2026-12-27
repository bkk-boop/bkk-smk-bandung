const CH3D_SCHEMES = {
  blue: { front: '#1d4ed8', top: '#60a5fa', side: '#1e3a8a' },
  orange: { front: '#f59e0b', top: '#fbbf24', side: '#b45309' },
  violet: { front: '#8b5cf6', top: '#a78bfa', side: '#6d28d9' },
  yellow: { front: '#facc15', top: '#fde047', side: '#ca8a04' },
  red: { front: '#ef4444', top: '#f87171', side: '#b91c1c' },
  white: { front: '#ffffff', top: '#f1f5f9', side: '#cbd5e1', outline: 'box-shadow:inset 0 0 0 1px #cbd5e1;' },
  green: { front: '#22c55e', top: '#4ade80', side: '#15803d' }
};

function renderChart3D(container, labels, values, palette = 'blue') {
  if (!labels.length) {
    container.innerHTML = '<p class="muted">Belum ada data.</p>';
    return;
  }
  const max = Math.max(...values, 1);
  const bars = labels.map((label, i) => {
    const key = typeof palette === 'string' ? palette : (palette[label] || 'blue');
    const s = CH3D_SCHEMES[key] || CH3D_SCHEMES.blue;
    const h = Math.max(8, Math.round((values[i] / max) * 80));
    const outline = s.outline || '';
    return `<div class="ch3d-item">
      <div class="ch3d-col" style="height:${h}%; --ch3d-front:${s.front}; --ch3d-top:${s.top}; --ch3d-side:${s.side}; ${outline}">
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
