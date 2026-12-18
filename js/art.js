import { itemById, itemSize } from './store.js';

export const LOGO_MARK = `<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="rotate(-8 32 32)"><rect x="8" y="10" width="50" height="50" rx="11" fill="#0f2d22"/><rect x="5" y="5" width="50" height="50" rx="11" fill="#8be04e" stroke="#0f2d22" stroke-width="4"/><path d="M42 21H24v20h18V31.5H31.5" fill="none" stroke="#0f2d22" stroke-width="7.5" stroke-linejoin="miter"/><rect x="40" y="9" width="8" height="8" rx="2" fill="#ff7a2f" stroke="#0f2d22" stroke-width="2.5"/></g></svg>`;
export const LOGO = `<span class="logo">${LOGO_MARK}<span class="wordmark">GROBLOX</span></span>`;

export function drawAvatar(canvas, av, o = {}) {
  const ctx = canvas.getContext('2d'); const W = canvas.width, H = canvas.height; ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = false;
  const u = Math.min(W / 10, H / 20.2), ox = (W - 10 * u) / 2, oy = H - 20 * u;
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(ox + x * u), Math.round(oy + y * u), Math.ceil(w * u), Math.ceil(h * u)); };
  const ol = (x, y, w, h) => { ctx.strokeStyle = 'rgba(15,45,34,.55)'; ctx.lineWidth = Math.max(1, u * .18); ctx.strokeRect(ox + x * u, oy + y * u, w * u, h * u); };
  const shirtIt = av.shirtObj || (av.shirtItem && itemById(av.shirtItem)), accIt = av.accObj || (av.accItem && itemById(av.accItem));
  // legs
  R(2.5, 13.7, 2.4, 5.8, av.pants); R(5.1, 13.7, 2.4, 5.8, av.pants); ol(2.5, 13.7, 2.4, 5.8); ol(5.1, 13.7, 2.4, 5.8);
  // arms
  R(1, 8.2, 1.5, 5, av.skin); R(7.5, 8.2, 1.5, 5, av.skin); ol(1, 8.2, 1.5, 5); ol(7.5, 8.2, 1.5, 5);
  R(1, 8.2, 1.5, 1.4, av.shirt); R(7.5, 8.2, 1.5, 1.4, av.shirt);
  // torso
  R(2.5, 8.2, 5, 5.5, av.shirt);
  if (shirtIt) { const n = 12, pw = 5 / n, ph = 5.5 / n; shirtIt.px.forEach((c, i) => { if (c) R(2.5 + (i % n) * pw, 8.2 + Math.floor(i / n) * ph, pw, ph, c); }); }
  ol(2.5, 8.2, 5, 5.5);
  // head
  R(3, 4, 4, 4, av.skin); R(3, 4, 4, 1, av.hair); R(3, 4, .5, 2, av.hair); R(6.5, 4, .5, 2, av.hair); ol(3, 4, 4, 4);
  const f = av.face || 'smile', k = '#14201c';
  if (f === 'cool') { R(3.4, 5.5, 3.2, .9, k); R(4.1, 7, 1.8, .25, k); }
  else if (f === 'wink') { R(3.8, 5.6, .6, .8, k); R(5.6, 6, .8, .25, k); R(4.2, 6.9, 1.6, .25, k); R(3.9, 6.7, .35, .3, k); R(5.75, 6.7, .35, .3, k); }
  else if (f === 'wow') { R(3.8, 5.5, .6, .9, k); R(5.6, 5.5, .6, .9, k); R(4.6, 6.8, .8, .8, k); }
  else { R(3.8, 5.6, .6, .8, k); R(5.6, 5.6, .6, .8, k); R(4.1, 6.9, 1.8, .25, k); R(3.8, 6.65, .35, .3, k); R(5.85, 6.65, .35, .3, k); }
  // accessory
  if (accIt) { const n = 8, p = 0.5; accIt.px.forEach((c, i) => { if (c) R(3 + (i % n) * p, 4 - 4 * 1 + Math.floor(i / n) * p, p, p, c); }); }
}

export function drawItem(canvas, it) {
  const n = itemSize(it), ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height; ctx.clearRect(0, 0, W, H);
  if (it.type === 'shirt') { // draw a tee silhouette with the print
    const s = Math.min(W, H) / 16, ox = (W - 16 * s) / 2, oy = (H - 14 * s) / 2; ctx.fillStyle = '#ffffff'; ctx.strokeStyle = 'rgba(15,45,34,.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.rect(ox + 3 * s, oy + 1 * s, 10 * s, 13 * s); ctx.rect(ox, oy + 1 * s, 3 * s, 5 * s); ctx.rect(ox + 13 * s, oy + 1 * s, 3 * s, 5 * s); ctx.fill(); ctx.stroke();
    const ps = 10 * s / n; ctx.imageSmoothingEnabled = false; it.px.forEach((c, i) => { if (c) { ctx.fillStyle = c; ctx.fillRect(Math.round(ox + 3 * s + (i % n) * ps), Math.round(oy + 1 * s + Math.floor(i / n) * ps * 1.08), Math.ceil(ps), Math.ceil(ps * 1.08)); } });
  } else {
    const ps = Math.min(W, H) / (n + 2), ox = (W - n * ps) / 2, oy = (H - n * ps) / 2; it.px.forEach((c, i) => { if (c) { ctx.fillStyle = c; ctx.fillRect(Math.round(ox + (i % n) * ps), Math.round(oy + Math.floor(i / n) * ps), Math.ceil(ps), Math.ceil(ps)); } });
  }
}

export function drawThumb(canvas, g) {
  const ctx = canvas.getContext('2d'), W = canvas.width, H = canvas.height, sky = (g.settings && g.settings.sky) || '#9fd8ff';
  const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, sky); gr.addColorStop(1, '#ffffff'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  const ps = (g.parts || []).filter(p => p.w < 60 && p.d < 60 && p.kind !== 'decor'); if (!ps.length) return;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; ps.forEach(p => { x0 = Math.min(x0, p.x - p.w / 2); x1 = Math.max(x1, p.x + p.w / 2); z0 = Math.min(z0, p.z - p.d / 2); z1 = Math.max(z1, p.z + p.d / 2); });
  const tr = (z1 - z0) > (x1 - x0) * 1.3; // long courses are drawn sideways to fill the card
  const A = p => tr ? [p.z, p.x, p.d, p.w] : [p.x, p.z, p.w, p.d];
  const [ax0, ax1, ay0, ay1] = tr ? [z0, z1, x0, x1] : [x0, x1, z0, z1];
  const m = 14, sc = Math.min((W - m * 2) / Math.max(1, ax1 - ax0), (H - m * 2) / Math.max(1, ay1 - ay0));
  const cx = W / 2 - (ax0 + ax1) / 2 * sc, cz = H / 2 - (ay0 + ay1) / 2 * sc;
  [...ps].sort((a, b) => a.y - b.y).forEach(p => {
    const [px, py, pw, pd] = A(p); const w = Math.max(3, pw * sc), d = Math.max(3, pd * sc), x = cx + px * sc - w / 2, y = cz + py * sc - d / 2;
    if (p.kind === 'coin') { ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(cx + px * sc, cz + py * sc, Math.max(2.5, sc * .5), 0, 7); ctx.fill(); return; }
    ctx.fillStyle = 'rgba(15,45,34,.25)'; ctx.fillRect(x + 2, y + 3, w, d);
    ctx.fillStyle = p.color; ctx.fillRect(x, y, w, d); ctx.strokeStyle = 'rgba(15,45,34,.4)'; ctx.lineWidth = 1; ctx.strokeRect(x, y, w, d);
  });
}

export function emblem(canvas, name, color) {
  const ctx = canvas.getContext('2d'), s = canvas.width; ctx.clearRect(0, 0, s, s);
  ctx.fillStyle = color; ctx.fillRect(0, 0, s, s); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(0, 0, s, s / 2);
  ctx.fillStyle = '#0f2d22'; ctx.font = `800 ${s * .55}px Fredoka, Trebuchet MS, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText((name || '?')[0].toUpperCase(), s / 2, s / 2 + s * .04);
  ctx.strokeStyle = '#0f2d22'; ctx.lineWidth = Math.max(2, s * .05); ctx.strokeRect(0, 0, s, s);
}

export function hydrateCanvases(root, getters) {
  root.querySelectorAll('canvas[data-av]').forEach(c => drawAvatar(c, getters.avatar(c.dataset.av)));
  root.querySelectorAll('canvas[data-item]').forEach(c => { const it = itemById(c.dataset.item); if (it) drawItem(c, it); });
  root.querySelectorAll('canvas[data-thumb]').forEach(c => { const g = getters.game(c.dataset.thumb); if (g) drawThumb(c, g); });
  root.querySelectorAll('canvas[data-emblem]').forEach(c => { const g = getters.group(c.dataset.emblem); if (g) emblem(c, g.name, g.color); });
}
