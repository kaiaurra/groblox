// Roblox-Studio-style extras for Groblox Studio: ribbon, move/scale gizmos, snapping, toolbox models,
// copy/paste, redo, fly camera, status bar and shortcuts. Receives the studio's internals through `c`.
import { uidGen } from './store.js';
import { modal, toast, $, $$ } from './ui.js';

const AX = [[1, 0, 0, '#ef476f', 'x', 'w'], [0, 1, 0, '#8be04e', 'y', 'h'], [0, 0, 1, '#2d9cff', 'z', 'd']];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// ----- Toolbox: ready-made models (relative to origin) -----
const B = (name, x, y, z, w, h, d, color, kind = 'block', collide) => ({ name, kind, x, y, z, w, h, d, color, collide });
export const MODELS = {
  Staircase: () => Array.from({ length: 8 }, (_, i) => B('Step', 0, 0.5 + i, -i * 2, 6, 1, 2, '#c9d1d9')),
  Bridge: () => [B('Plank', 0, 0, 0, 4, 0.6, 22, '#8a5a3b'), ...[-1, 1].flatMap(s => [-9, 0, 9].map(z => B('Post', s * 1.9, 1, z, 0.4, 2, 0.4, '#5e3a1e')))],
  Tower: () => [B('Tower Base', 0, 2, 0, 8, 4, 8, '#9aa5a0'), B('Tower Mid', 0, 6, 0, 6, 4, 6, '#b8c2bd'), B('Tower Top', 0, 10, 0, 4, 4, 4, '#d3dbd7'), B('Tower Roof', 0, 13, 0, 6, 2, 6, '#ef476f')],
  Tree: () => [B('Trunk', 0, 2.5, 0, 1.2, 5, 1.2, '#8a5a3b'), B('Leaves', 0, 6.5, 0, 5, 4, 5, '#3fbf6a', 'decor', false)],
  'Coin Ring': () => Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 6.283; return B('Coin', Math.cos(a) * 4, 1.5, Math.sin(a) * 4, 1, 1, 1, '#ffd23f', 'coin', false); }),
  'Checkpoint Gate': () => [B('Checkpoint', 0, 0, 0, 6, 1.2, 6, '#fff3a3', 'checkpoint'), B('Pillar', -2.6, 3, 0, 0.8, 6, 0.8, '#ffb703', 'decor', false), B('Pillar', 2.6, 3, 0, 0.8, 6, 0.8, '#ffb703', 'decor', false), B('Beam', 0, 6.2, 0, 6.4, 0.8, 0.8, '#ffb703', 'decor', false)],
  'Lava Stones': () => [B('Lava', 0, -0.2, 0, 16, 1.2, 8, '#ff4d4d', 'lava'), ...[-6, -2, 2, 6].map((x, i) => B('Stone', x, 0.6, i % 2 ? 1.5 : -1.5, 2.6, 1, 2.6, '#c9d1d9'))],
  'Obby Starter': () => [B('Spawn', 0, 0, 0, 8, 1.2, 8, '#06d6a0', 'spawn'), ...Array.from({ length: 5 }, (_, i) => B('Jump', (i % 2 ? 2 : -2), 1 + i * 0.8, -9 - i * 6, 4, 1, 4, ['#5fb8ff', '#a78bfa', '#ff8a3d', '#ef476f', '#ffd166'][i])), B('Goal', 0, 6, -42, 10, 1.2, 10, '#ffb703', 'goal')]
};

export function studioPlus(c) {
  const { vp, cam, prj, parts, find } = c; const st = { tool: 'move', snap: 1, grid: true, clip: [], redo: c.redoStack };
  const rib = document.createElement('div'); rib.className = 'st-rib';
  rib.innerHTML = `<div class="rg"><div class="rg-b"><button data-tool="select" title="Select (1)"><svg viewBox="0 0 24 24"><path d="M5 3l14 8-6 2-3 6z"/></svg>Select</button><button data-tool="move" title="Move (2)"><svg viewBox="0 0 24 24"><path d="M12 2l3 3h-2v4h4V7l3 3-3 3v-2h-4v4h2l-3 3-3-3h2v-4H7v2l-3-3 3-3v2h4V5H9z"/></svg>Move</button><button data-tool="scale" title="Scale (3)"><svg viewBox="0 0 24 24"><path d="M4 4h7v2H7.4l4.3 4.3-1.4 1.4L6 7.4V11H4zm16 16h-7v-2h3.6l-4.3-4.3 1.4-1.4 4.3 4.3V13h2z"/></svg>Scale</button></div><span>Tools</span></div>
  <div class="rg"><div class="rg-b"><label class="rsel">Snap<select data-snap><option value="0">Off</option><option value="0.5">0.5</option><option value="1" selected>1 stud</option><option value="2">2</option><option value="4">4</option></select></label><button data-grid class="on"><svg viewBox="0 0 24 24"><path d="M3 3h18v18H3zm6 2v4H5V5zm0 6v4H5v-4zm0 6v2H5v-2zm2-12v4h4V5zm0 6v4h4v-4zm0 6v2h4v-2zm6-12v4h2V5zm0 6v4h2v-4zm0 6v2h2v-2z"/></svg>Grid</button><button data-act2="focus" title="Focus selection (F)"><svg viewBox="0 0 24 24"><path d="M12 8a4 4 0 100 8 4 4 0 000-8zM3 3h6v2H5v4H3zm12 0h6v6h-2V5h-4zM3 15h2v4h4v2H3zm16 0h2v6h-6v-2h4z"/></svg>Focus</button></div><span>View</span></div>
  <div class="rg"><div class="rg-b"><button data-act2="copy" title="Ctrl+C">Copy</button><button data-act2="paste" title="Ctrl+V">Paste</button><button data-act2="dup" title="Ctrl+D">Duplicate</button><button data-act2="del" title="Delete">Delete</button><button data-act2="redo" title="Ctrl+Y">Redo</button></div><span>Edit</span></div>
  <div class="rg"><div class="rg-b"><button class="rplay" data-act2="play"><svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>Play</button><button data-act2="keys"><svg viewBox="0 0 24 24"><path d="M3 6h18v12H3zm2 2v2h2V8zm3 0v2h2V8zm3 0v2h2V8zm3 0v2h2V8zm3 0v2h2V8zM5 11v2h2v-2zm3 0v2h8v-2z"/></svg>Shortcuts</button></div><span>Test</span></div>`;
  document.querySelector('.st-bar').after(rib);
  const status = document.createElement('div'); status.className = 'st-status'; vp.after(status);

  // ----- toolbox panel (left) -----
  const tb = document.createElement('div');
  tb.innerHTML = `<div class="pnl-h">Toolbox <small>models</small></div><div class="tbgrid">${Object.keys(MODELS).map(k => `<button class="tbm" data-model="${k}"><i></i>${k}</button>`).join('')}</div>`;
  $('.st-left').insertBefore(tb, [...$('.st-left').children].find(el => el.classList.contains('pnl-h') && /Explorer/.test(el.textContent)));
  tb.querySelectorAll('[data-model]').forEach(b => b.onclick = () => insertModel(b.dataset.model));
  function insertModel(name) {
    c.snap(); const ox = Math.round(cam.tx), oz = Math.round(cam.tz), oy = Math.max(0, Math.round(cam.ty)); let last;
    MODELS[name]().forEach(m => { const D = c.KIND_DEFAULT[m.kind]; const p = { id: uidGen('p'), kind: m.kind, name: m.name, x: m.x + ox, y: m.y + oy, z: m.z + oz, w: m.w, h: m.h, d: m.d, color: m.color, collide: m.collide != null ? m.collide : D.collide }; parts().push(p); c.addMesh(p); last = p; });
    c.select(last.id); c.dirty(); toast(name + ' added at the camera target', 'good');
  }

  // ----- tools / snapping -----
  const sv = v => st.snap > 0 ? Math.round(v / st.snap) * st.snap : Math.round(v * 100) / 100;
  const setTool = t => { st.tool = t; $$('[data-tool]', rib).forEach(b => b.classList.toggle('on', b.dataset.tool === t)); gizmoVis(); stat(); };
  rib.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tool) return setTool(b.dataset.tool);
    if (b.dataset.grid != null) { st.grid = !st.grid; b.classList.toggle('on', st.grid); const g = c.getGrid(); if (g) g.visible = st.grid; return; }
    const a = b.dataset.act2; if (a) run(a);
  });
  rib.addEventListener('change', e => { if (e.target.dataset.snap != null) { st.snap = +e.target.value; stat(); } });
  function run(a) {
    if (a === 'focus') focus(); else if (a === 'copy') copy(); else if (a === 'paste') paste(); else if (a === 'dup') c.dup(); else if (a === 'del') c.del();
    else if (a === 'redo') redo(); else if (a === 'play') $('#stest').click(); else if (a === 'keys') keys();
  }
  function focus() { const p = find(c.getSel()); if (!p) return toast('Select a part first'); cam.tx = p.x; cam.ty = p.y; cam.tz = p.z; cam.dist = Math.max(12, Math.max(p.w, p.h, p.d) * 3); }
  function copy() { const p = find(c.getSel()); if (!p) return; st.clip = [JSON.parse(JSON.stringify(p))]; toast('Copied ' + p.name); }
  function paste() { if (!st.clip.length) return toast('Nothing copied yet'); c.snap(); let last; st.clip.forEach(s => { const p = JSON.parse(JSON.stringify(s)); p.id = uidGen('p'); p.x = sv(p.x + 2); p.z = sv(p.z + 2); parts().push(p); c.addMesh(p); last = p; s.x = p.x; s.z = p.z; }); c.select(last.id); c.dirty(); }
  function redo() { const s = st.redo.pop(); if (!s) return toast('Nothing to redo'); c.undoStack.push(JSON.stringify({ parts: prj.parts, script: prj.script })); c.applyState(JSON.parse(s)); }
  function keys() {
    modal({ title: 'Studio shortcuts', html: `<table class="kt">${[['1 / 2 / 3', 'Select, Move and Scale tools'], ['Drag a gizmo arrow', 'Move along one axis (Scale tool: resize one side)'], ['Right-drag', 'Look around'], ['Right-drag + W A S D', 'Fly the camera. Q / E go down and up'], ['Middle-drag or Shift-drag', 'Pan the camera'], ['Scroll', 'Zoom'], ['F', 'Focus the selected part'], ['Arrow keys, PgUp / PgDn', 'Nudge the part (hold Shift for bigger steps)'], ['Ctrl + C / V / D', 'Copy, paste, duplicate'], ['Ctrl + Z / Y', 'Undo and redo'], ['Delete', 'Delete the selected part']].map(([k, d]) => `<tr><td><kbd>${k}</kbd></td><td>${d}</td></tr>`).join('')}</table>`, actions: [{ label: 'Got it', primary: true, onClick() { } }] });
  }

  // ----- gizmo -----
  let T = null, scene = null, gizmo = null, handles = [], act = null; const hv = [0, 0, 0];
  function build() {
    T = c.getT(); scene = c.getScene(); if (!T || gizmo) return; gizmo = new T.Group(); gizmo.renderOrder = 999;
    const mat = col => new T.MeshBasicMaterial({ color: col, depthTest: false, transparent: true });
    AX.forEach(([x, y, z, col], i) => {
      const dir = new T.Vector3(x, y, z), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
      const mv = new T.Group(); const sh = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 1, 8), mat(col)); sh.position.y = 0.5; const hd = new T.Mesh(new T.ConeGeometry(0.14, 0.34, 14), mat(col)); hd.position.y = 1.15; mv.add(sh, hd); mv.quaternion.copy(q); mv.userData = { tool: 'move', i, s: 1 }; gizmo.add(mv); handles.push(mv);
      [1, -1].forEach(sg => { const g = new T.Group(); const sh2 = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.8, 6), mat(col)); sh2.position.y = 0.4; const cb = new T.Mesh(new T.BoxGeometry(0.22, 0.22, 0.22), mat(col)); cb.position.y = 0.9; g.add(sh2, cb); g.quaternion.copy(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().multiplyScalar(sg))); g.userData = { tool: 'scale', i, s: sg }; gizmo.add(g); handles.push(g); });
    });
    gizmo.traverse(o => { o.renderOrder = 999; }); scene.add(gizmo); gizmoVis();
  }
  function gizmoVis() { if (!gizmo) return; const p = find(c.getSel()); const show = !!p && !p.locked && st.tool !== 'select'; gizmo.visible = show; handles.forEach(h => h.visible = h.userData.tool === st.tool); }
  // ray helpers
  const seg = (o, d, a, b, r) => { // ray vs thin box around segment a->b (axis aligned) with radius r
    const mn = [0, 0, 0].map((_, i) => Math.min(a[i], b[i]) - r), mx = [0, 0, 0].map((_, i) => Math.max(a[i], b[i]) + r); let t0 = 0, t1 = 1e9;
    for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-9) { if (o[i] < mn[i] || o[i] > mx[i]) return null; } else { let q = (mn[i] - o[i]) / d[i], w = (mx[i] - o[i]) / d[i]; if (q > w) [q, w] = [w, q]; t0 = Math.max(t0, q); t1 = Math.min(t1, w); if (t0 > t1) return null; } }
    return t0;
  };
  // parameter s along axis a (unit) from c0 closest to the ray
  const axisParam = (o, d, c0, a) => { const w0 = [c0[0] - o[0], c0[1] - o[1], c0[2] - o[2]]; const A = dot(a, a), Bb = dot(a, d), C = dot(d, d), D = dot(a, w0), E = dot(d, w0); const den = A * C - Bb * Bb; if (Math.abs(den) < 1e-6) return null; return (Bb * E - C * D) / den; };
  const scaleK = () => cam.dist * 0.16;
  function down(e) {
    if (e.button !== 0) return false; build(); const sel = find(c.getSel());
    if (sel && !sel.locked && st.tool !== 'select' && gizmo && gizmo.visible) {
      const { o, d } = c.rayDir(e), k = scaleK(), ctr = [sel.x, sel.y, sel.z]; let best = null, bt = 1e9;
      AX.forEach((ax, i) => {
        const half = [sel.w, sel.h, sel.d][i] / 2, a = [ax[0], ax[1], ax[2]];
        const dirs = st.tool === 'move' ? [1] : [1, -1];
        dirs.forEach(sg => {
          const a0 = ctr.map((v, j) => v + a[j] * sg * (st.tool === 'move' ? half : half)), len = st.tool === 'move' ? k * 1.35 : k * 1.05;
          const a1 = a0.map((v, j) => v + a[j] * sg * len); const t = seg(o, d, a0, a1, k * 0.12); if (t != null && t < bt) { bt = t; best = { i, sg, a: a.map(v => v * sg), a0 }; }
        });
      });
      if (best) {
        vp.setPointerCapture(e.pointerId); const s0 = axisParam(o, d, ctr, [AX[best.i][0], AX[best.i][1], AX[best.i][2]]);
        act = { ...best, s0: s0 || 0, p: sel, ox: sel.x, oy: sel.y, oz: sel.z, size: [sel.w, sel.h, sel.d][best.i], moved: false, tool: st.tool }; return true;
      }
    }
    const hp = c.hit(e); if (hp && st.tool === 'scale' && !hp.locked) { c.select(hp.id); return true; }
    if (hp && hp.locked) { c.select(hp.id); toast(hp.name + ' is locked. Unlock it in the Explorer to move it.'); return true; }
    return false;
  }
  function move(e) {
    if (!act) return false; const { o, d } = c.rayDir(e), p = act.p, i = act.i, axis = [AX[i][0], AX[i][1], AX[i][2]];
    const s = axisParam(o, d, [act.ox, act.oy, act.oz], axis); if (s == null) return true; let dl = s - act.s0; if (!act.moved) { if (Math.abs(dl) < 0.05) return true; c.snap(); act.moved = true; }
    if (act.tool === 'move') { const nv = sv([act.ox, act.oy, act.oz][i] + dl); p[AX[i][4]] = nv; if (AX[i][4] === 'y') { /* allow */ } }
    else { const grow = dl * act.sg; let ns = Math.max(0.2, sv(act.size + grow)); const diff = ns - act.size; p[AX[i][5]] = ns; p[AX[i][4]] = Math.round(([act.ox, act.oy, act.oz][i] + diff / 2 * act.sg) * 100) / 100; }
    c.refreshMesh(p); c.props(); return true;
  }
  function up() { if (!act) return false; if (act.moved) c.dirty(); act = null; return true; }

  // ----- fly camera + keys -----
  const down_ = {}; let rmb = false;
  const inField = e => e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
  const kd = e => {
    if (inField(e) || c.isDead()) return; const k = e.key.toLowerCase(), ctl = e.ctrlKey || e.metaKey;
    if (ctl && k === 'z' && !e.shiftKey) { c.undo(); e.preventDefault(); e.stopImmediatePropagation(); }
    else if (ctl && k === 'c') { copy(); e.preventDefault(); e.stopImmediatePropagation(); }
    else if (ctl && k === 'v') { paste(); e.preventDefault(); e.stopImmediatePropagation(); }
    else if (ctl && (k === 'y' || (k === 'z' && e.shiftKey))) { redo(); e.preventDefault(); e.stopImmediatePropagation(); }
    else if (!ctl && !e.altKey && ['1', '2', '3'].includes(k)) { setTool(['select', 'move', 'scale'][+k - 1]); }
    else if (!ctl && k === 'f') { focus(); }
    else if (!ctl) down_[k] = true;
  };
  const ku = e => { down_[e.key.toLowerCase()] = false; };
  addEventListener('keydown', kd, true); addEventListener('keyup', ku);
  vp.addEventListener('pointerdown', e => { if (e.button === 2) rmb = true; }, true); addEventListener('pointerup', () => { rmb = false; });
  let sT = 0;
  function frame(dt) {
    build(); gizmoVis();
    const sel = find(c.getSel());
    if (gizmo && gizmo.visible && sel) {
      const k = scaleK(); gizmo.position.set(sel.x, sel.y, sel.z);
      handles.forEach(h => { const i = h.userData.i, half = [sel.w, sel.h, sel.d][i] / 2, sg = h.userData.s; h.scale.setScalar(k); const off = half * sg; h.position.set(AX[i][0] * off, AX[i][1] * off, AX[i][2] * off); });
    }
    if (rmb) { const sp = (14 + cam.dist * 0.5) * dt, fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = -fz, rz = fx; let mx = 0, mz = 0, my = 0; if (down_.w) { mx += fx; mz += fz; } if (down_.s) { mx -= fx; mz -= fz; } if (down_.d) { mx += rx; mz += rz; } if (down_.a) { mx -= rx; mz -= rz; } if (down_.e) my += 1; if (down_.q) my -= 1; cam.tx += mx * sp; cam.tz += mz * sp; cam.ty += my * sp; }
    sT -= dt; if (sT <= 0) { sT = 0.15; stat(); }
  }
  function stat() { const p = find(c.getSel()); status.innerHTML = `<span><b>${{ select: 'Select', move: 'Move', scale: 'Scale' }[st.tool]}</b> tool</span><span>Snap ${st.snap ? st.snap + ' stud' : 'off'}</span><span>${parts().length} parts</span><span class="grow">${p ? `${p.name}${p.locked ? ' (locked)' : ''}: ${(+p.x).toFixed(1)}, ${(+p.y).toFixed(1)}, ${(+p.z).toFixed(1)} &middot; size ${(+p.w).toFixed(1)} &times; ${(+p.h).toFixed(1)} &times; ${(+p.d).toFixed(1)}` : 'Nothing selected'}</span>`; }
  setTool('move'); stat();
  return { sv, down, move, up, frame, stat, gizmoVis, get active() { return !!act; }, dispose() { removeEventListener('keydown', kd, true); removeEventListener('keyup', ku); rib.remove(); status.remove(); tb.remove(); try { gizmo && scene.remove(gizmo); } catch (e) { } } };
}
