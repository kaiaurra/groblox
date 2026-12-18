export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const num = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1).replace('.0', '') + 'K' : String(n);
export const ago = t => { const m = Math.round((Date.now() - t) / 60000); if (m < 1) return 'just now'; if (m < 60) return m + 'm ago'; if (m < 1440) return Math.round(m / 60) + 'h ago'; if (m < 43200) return Math.round(m / 1440) + 'd ago'; return new Date(t).toLocaleDateString('en-AU', { month: 'short', year: 'numeric' }); };
export function toast(msg, kind = '') {
  let box = $('#toasts'); if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = msg; box.appendChild(t); setTimeout(() => t.remove(), 3200);
}
export function modal({ title, html, actions = [], wide = false, onMount }) {
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="modal-card ${wide ? 'wide' : ''}" role="dialog" aria-label="${esc(title)}"><div class="modal-h"><h3>${esc(title)}</h3><button class="x" data-x aria-label="Close">&times;</button></div><div class="modal-b">${html}</div><div class="modal-f"></div></div>`;
  const close = () => m.remove();
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-x]')) close(); });
  const f = $('.modal-f', m);
  actions.forEach(a => { const b = document.createElement('button'); b.className = 'btn ' + (a.primary ? 'primary' : 'ghost'); b.textContent = a.label; b.onclick = () => { if (a.onClick(m, close) !== false && !a.keep) close(); }; f.appendChild(b); });
  document.body.appendChild(m); onMount && onMount(m, close); return close;
}
export const confirmBox = (title, text, label, fn) => modal({ title, html: `<p>${esc(text)}</p>`, actions: [{ label: 'Cancel', onClick() { } }, { label, primary: true, onClick() { fn(); } }] });
