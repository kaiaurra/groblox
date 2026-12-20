import { state, save, projectById, GENRES, group, uidGen, nameOk } from './store.js';
import { loadThree, makePartMesh, addLights, partMat, KIND_DEFAULT } from './engine.js';
import { launch } from './play.js';
import { esc, toast, modal, $, $$ } from './ui.js';
import { LOGO_MARK } from './art.js';
import { studioPlus } from './studio_plus.js';
import { parseOBJ, serializeOBJ } from './obj.js';

const KINDS = [['block', 'Block'], ['lava', 'Lava'], ['checkpoint', 'Checkpoint'], ['goal', 'Goal'], ['coin', 'Coin'], ['spawn', 'Spawn'], ['decor', 'Decor'], ['mesh', 'Mesh']];
const ADD_KINDS = KINDS.filter(([kind]) => kind !== 'mesh');
const TEMPLATES = {
  'Rising lava': `// Lava that rises. Name a Lava part "Tide" first.\nconst tide = world.find('Tide');\ngame.onTick((dt) => { if (tide) tide.y += dt * 0.5; });`,
  'Trampolines': `// Any part named "Bounce" launches the player.\ngame.onStart(() => {\n  for (const pad of world.findAll('Bounce')) pad.onTouch((p) => p.launch(23));\n});`,
  'Coin counter + win': `const total = world.findAll('coin').length;\ngame.onCoin(() => {\n  game.score = player.coins;\n  if (player.coins >= total) game.win('All coins found!');\n});`,
  'Speed boost pad': `// Touch a part named "Boost" to run fast for 4 seconds.\ngame.onStart(() => {\n  for (const pad of world.findAll('Boost')) pad.onTouch((p) => {\n    p.speed = 20; ui.say('Speed boost!', 1.5);\n    game.after(4, () => { p.speed = 9.5; });\n  });\n});`,
  'Vanishing platforms': `// Platforms named "Fade" disappear 1s after you touch them, then return.\ngame.onStart(() => {\n  for (const part of world.findAll('Fade')) part.onTouch(() => {\n    game.after(1, () => { part.visible = false; part.solid = false; });\n    game.after(4, () => { part.visible = true; part.solid = true; });\n  });\n});`,
  'Disco floor': `// Spawns a grid of tiles that change colour every second.\nconst tiles = [];\nfor (let x = 0; x < 6; x++) for (let z = 0; z < 6; z++) {\n  tiles.push(world.spawn({ name: 'Tile', x: x * 4 - 10, y: 0, z: z * 4 - 30, width: 4, depth: 4, height: 1, color: '#5fb8ff' }));\n}\ngame.every(1, () => { for (const t of tiles) t.color = color(random() * 255, random() * 255, random() * 255); });`
};
const API = `<h4>game</h4><code>game.onStart(fn)</code> runs once when play begins<br><code>game.onTick((dt, time) =&gt; ...)</code> every frame<br><code>game.every(seconds, fn)</code> repeat on a timer<br><code>game.after(seconds, fn)</code> run once later<br><code>game.onCoin(fn)</code> a coin was collected<br><code>game.win('text')</code> finish the game<br><code>game.score</code> read or set the score shown on screen<br><code>game.setSky('#9fd8ff')</code> change the sky colour
<h4>player</h4><code>player.x / y / z</code> position (read only)<br><code>player.teleport(x, y, z)</code><br><code>player.launch(power)</code> throw upward<br><code>player.speed</code>, <code>player.jumpPower</code>, <code>player.gravity</code> (set them)<br><code>player.coins</code>, <code>player.falls</code>, <code>player.onGround</code><br><code>player.kill('text')</code>, <code>player.respawn()</code>
<h4>world</h4><code>world.find('Name')</code> one part or null<br><code>world.findAll('Name' | 'coin')</code> list of parts by name prefix or kind<br><code>world.spawn({name, kind, x, y, z, width, height, depth, color, solid})</code>
<h4>a part</h4><code>part.x / y / z</code> move it by setting these<br><code>part.width / height / depth</code>, <code>part.color</code> (hex), <code>part.visible</code>, <code>part.solid</code><br><code>part.onTouch((player, part) =&gt; ...)</code><br><code>part.destroy()</code>
<h4>other</h4><code>ui.say('text', seconds)</code> show a message<br><code>console.log(...)</code> prints to the Output tab<br><code>color(r, g, b)</code> makes a hex colour, <code>random()</code> is 0 to 1`;

export async function openStudio(root, id, onExit, lite = false) {
  const prj = projectById(id); if (!prj) { location.hash = '#/create'; return () => { }; }
  root.innerHTML = `<div class="studio ${lite ? 'studio-lite' : ''}"><div class="st-bar"><button class="btn ghost sm" id="sx">&larr; Exit</button><span class="st-logo">${LOGO_MARK}<b>${lite ? 'Studio Lite' : 'Groblox Studio'}</b></span><input id="sname" class="in sm" value="${esc(prj.name)}" maxlength="40" aria-label="Project name"><a class="btn sm ghost studio-switch" href="#/${lite ? 'studio' : 'studio-lite'}/${prj.id}">Switch to ${lite ? 'Studio' : 'Studio Lite'}</a><span class="sp"></span><span class="saved" id="saved">Saved</span><button class="btn sm ghost" id="sundo">Undo</button><button class="btn sm" id="stest">${lite ? 'Play game' : 'Test play'}</button><button class="btn sm primary" id="spub">Publish</button></div>
  <div class="st-main"><aside class="st-left">${lite ? '<div class="lite-welcome"><b>Let’s build!</b><small>Made for ages 6–12</small><span>Choose a piece, then drag it into place in your world.</span></div>' : ''}<div class="pnl-h">${lite ? 'Add a piece' : 'Add part'}</div><div class="addgrid">${ADD_KINDS.map(([k, l]) => `<button class="btn sm" data-add="${k}">${lite ? ({ block: '🧱 Block', lava: '🌋 Lava', checkpoint: '⭐ Checkpoint', goal: '🏁 Goal', coin: '🪙 Coin', spawn: '🚩 Start', decor: '🎨 Decor' }[k]) : l}</button>`).join('')}</div>${lite ? '<div class="pnl-h">Choose a colour</div><div class="lite-colors" aria-label="Part colours">' + ['#ff8a3d', '#ef476f', '#06d6a0', '#ffd166', '#5fb8ff', '#a78bfa', '#ffffff', '#2b2b2b'].map(c => `<button type="button" class="lite-color" data-color="${c}" style="--swatch:${c}" aria-label="Choose ${c}" title="Choose colour"></button>`).join('') + '</div><p class="lite-tip">Tip: click a block to select it. Drag to move it. Use Undo if you want to try again!</p>' : '<div class="studio-import"><button class="btn sm" id="obj-import">Import OBJ model</button><input id="obj-file" type="file" accept=".obj,text/plain" hidden><small>Geometry and object groups import; materials are replaced. Physics uses each object’s bounds.</small></div>'}<div class="pnl-h">Explorer <small id="pcount"></small></div><input id="exq" class="in sm exq" placeholder="Filter parts..." aria-label="Filter parts"><div id="explorer" class="explorer"></div></aside>
  <section class="st-center"><div class="vp" id="vp"><div class="vp-hint">${lite ? 'Click a piece to select it · drag to move · right-drag to look · scroll to zoom' : 'Drag the arrows to move or resize &middot; right-drag to look, plus W A S D Q E to fly &middot; scroll to zoom &middot; 1 2 3 switch tools &middot; F focuses'}</div></div>
  <div class="st-code"><div class="tabs2"><button data-tab="script" class="on">Script</button><button data-tab="out">Output</button><button data-tab="api">API</button><select id="stpl" class="in sm"><option value="">Insert template&hellip;</option>${Object.keys(TEMPLATES).map(k => `<option>${esc(k)}</option>`).join('')}</select></div>
  <div class="tabp" id="tab-script"><div class="ed"><pre class="ed-hl" aria-hidden="true"></pre><textarea id="code" spellcheck="false" autocapitalize="off" aria-label="Game script"></textarea></div></div><div class="tabp hid" id="tab-out"><div id="outlog" class="outlog"><i>Run a test to see output here.</i></div></div><div class="tabp hid api" id="tab-api">${API}</div></div></section>
  <aside class="st-right"><div class="pnl-h">Properties</div><div id="props"></div><div class="pnl-h">World</div><label class="fl sm">Sky colour<input type="color" id="sky" value="${(prj.settings && prj.settings.sky) || '#9fd8ff'}"></label><label class="fl sm">Gravity<input type="number" id="grav" class="in sm" min="5" max="120" value="${(prj.settings && prj.settings.gravity) || 34}"></label></aside></div></div>`;

  let plus = null, lastT = performance.now(), sel = null, undo = [], redoStack = [], dead = false, raf = 0, T = null, renderer, scene, camera, meshes = new Map(), selBox = null, grid = null;
  const cam = { yaw: 0.6, pitch: 0.7, dist: 40, tx: 0, ty: 0, tz: -10 };
  const parts = () => prj.parts;
  const dirty = () => { prj.updated = Date.now(); save(); $('#saved').textContent = 'Saved'; };
  const snap = keep => { if (!keep) redoStack.length = 0; undo.push(JSON.stringify({ parts: prj.parts, script: prj.script })); if (undo.length > 60) undo.shift(); };
  const find = id => parts().find(p => p.id === id);

  // ---------- script editor ----------
  const code = $('#code'), hl = $('.ed-hl'); code.value = prj.script || '';
  const KW = /\b(const|let|var|function|return|if|else|for|while|of|in|new|true|false|null|undefined|break|continue|switch|case)\b/g;
  const highlight = s => esc(s).replace(/(\/\/[^\n]*)|(&#39;[^\n]*?&#39;|&quot;[^\n]*?&quot;|`[^`]*`)|(\b\d+(\.\d+)?\b)|(\b(?:game|player|world|ui|console)\b)/g, (m, c, st, n, _f, api) => c ? `<span class="c">${c}</span>` : st ? `<span class="s">${st}</span>` : n ? `<span class="n">${n}</span>` : `<span class="a">${api}</span>`).replace(KW, '<span class="k">$1</span>') + '\n';
  const paintCode = () => { hl.innerHTML = highlight(code.value); hl.scrollTop = code.scrollTop; hl.scrollLeft = code.scrollLeft; };
  let ct = 0; code.addEventListener('input', () => { paintCode(); $('#saved').textContent = 'Saving...'; clearTimeout(ct); ct = setTimeout(() => { prj.script = code.value; dirty(); }, 400); });
  code.addEventListener('focus', () => { if (!code._s) { code._s = 1; snap(); } }); code.addEventListener('blur', () => code._s = 0);
  code.addEventListener('scroll', () => { hl.scrollTop = code.scrollTop; hl.scrollLeft = code.scrollLeft; });
  code.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); const s = code.selectionStart; code.setRangeText('  ', s, code.selectionEnd, 'end'); code.dispatchEvent(new Event('input')); } });
  paintCode();
  $$('.tabs2 [data-tab]').forEach(b => b.onclick = () => { $$('.tabs2 [data-tab]').forEach(x => x.classList.toggle('on', x === b)); ['script', 'out', 'api'].forEach(t => $('#tab-' + t).classList.toggle('hid', t !== b.dataset.tab)); });
  $('#stpl').onchange = e => { const v = e.target.value; if (!v) return; snap(); code.value = (code.value.trim() ? code.value.trimEnd() + '\n\n' : '') + '// ---- ' + v + ' ----\n' + TEMPLATES[v] + '\n'; prj.script = code.value; paintCode(); dirty(); e.target.value = ''; toast('Template added to your script', 'good'); };

  // ---------- explorer & props ----------
  const LOCK = '<svg viewBox="0 0 24 24" width="13" height="13"><path d="M17 9h-1V7a4 4 0 00-8 0v2H7a2 2 0 00-2 2v8a2 2 0 002 2h10a2 2 0 002-2v-8a2 2 0 00-2-2zm-7-2a2 2 0 014 0v2h-4z" fill="currentColor"/></svg>';
  function explorer() {
    const q = (($('#exq') || {}).value || '').trim().toLowerCase(), list = parts().filter(p => !q || p.name.toLowerCase().includes(q) || p.kind.includes(q));
    $('#pcount').textContent = parts().length;
    $('#explorer').innerHTML = (parts().length ? `<div class="ex-ws"><svg viewBox="0 0 24 24" width="13" height="13"><path d="M12 2l9 5v10l-9 5-9-5V7z" fill="currentColor"/></svg>Workspace</div>` : '') + list.map(p => `<div class="ex ${p.id === sel ? 'on' : ''}" data-sel="${p.id}" role="button" tabindex="0"><i style="background:${esc(p.color)}"></i><span>${esc(p.name)}</span><small>${p.kind}</small><button class="lk ${p.locked ? 'on' : ''}" data-lock="${p.id}" title="${p.locked ? 'Unlock' : 'Lock'}" aria-label="${p.locked ? 'Unlock' : 'Lock'} ${esc(p.name)}">${LOCK}</button></div>`).join('') || '<p class="muted pad">' + (q ? 'No parts match.' : 'Add a part to begin.') + '</p>';
  }
  $('#exq').oninput = explorer;
  const fld = (k, l, v, st = 0.5) => `<label class="pf"><span>${l}</span><input class="in sm" type="number" step="${st}" data-p="${k}" value="${+(+v).toFixed(2)}"></label>`;
  function exportOBJ(p) {
    try {
      const blob = new Blob([serializeOBJ(p)], { type: 'text/plain' }), url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = (p.name || 'mesh').replace(/[^a-z0-9-_]+/gi, '-').replace(/^-|-$/g, '') + '.obj';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); toast('OBJ exported', 'good');
    } catch (err) {
      toast(err && err.message || 'Could not export this mesh.', 'bad');
    }
  }
  function props() {
    const p = find(sel), el = $('#props'); if (!p) { el.innerHTML = '<p class="muted pad">Select a part in the viewport or the Explorer.</p>'; return; }
    const mv = p.move; el.innerHTML = `<label class="pf wide"><span>Name</span><input class="in sm" data-p="name" value="${esc(p.name)}" maxlength="30"></label><label class="pf wide"><span>Kind</span><select class="in sm" data-p="kind">${KINDS.map(([k, l]) => `<option value="${k}" ${p.kind === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label><div class="pg">${fld('x', 'X', p.x)}${fld('y', 'Y', p.y)}${fld('z', 'Z', p.z)}${fld('w', 'Width', p.w)}${fld('h', 'Height', p.h)}${fld('d', 'Depth', p.d)}</div><label class="pf wide"><span>Colour</span><input type="color" data-p="color" value="${esc(p.color)}"></label><label class="pf wide chk"><input type="checkbox" data-p="collide" ${p.collide ? 'checked' : ''}><span>Solid (can stand on it)</span></label><label class="pf wide chk"><input type="checkbox" data-p="mover" ${mv ? 'checked' : ''}><span>Moves back and forth</span></label>${mv ? `<div class="pg"><label class="pf"><span>Axis</span><select class="in sm" data-m="axis">${['x', 'y', 'z'].map(a => `<option ${mv.axis === a ? 'selected' : ''}>${a}</option>`).join('')}</select></label>${['amp:Distance', 'speed:Speed'].map(s => { const [k, l] = s.split(':'); return `<label class="pf"><span>${l}</span><input class="in sm" type="number" step="0.1" data-m="${k}" value="${mv[k]}"></label>`; }).join('')}</div>` : ''}<div class="btns pad">${p.kind === 'mesh' && p.meshData ? '<button class="btn sm" id="pexport">Export OBJ</button>' : ''}<button class="btn sm" id="pdup">Duplicate</button><button class="btn sm ghost danger" id="pdel">Delete</button></div>`;
  }
  $('#props').addEventListener('change', e => {
    const p = find(sel); if (!p) return; const t = e.target; snap();
    if (t.dataset.p) { const k = t.dataset.p; if (k === 'name') p.name = t.value.slice(0, 30) || 'Part'; else if (k === 'kind') { p.kind = t.value; const D = KIND_DEFAULT[p.kind]; p.collide = D.collide; if (p.kind !== 'mesh') delete p.meshData; rebuild(); } else if (k === 'color') p.color = t.value; else if (k === 'collide') p.collide = t.checked; else if (k === 'mover') { p.move = t.checked ? { axis: 'x', amp: 3, speed: 1, phase: 0 } : undefined; if (!t.checked) delete p.move; } else p[k] = ['w', 'h', 'd'].includes(k) ? Math.max(0.1, +t.value || 1) : (+t.value || 0); }
    else if (t.dataset.m) { const k = t.dataset.m; p.move[k] = k === 'axis' ? t.value : +t.value || 1; }
    refreshMesh(p); explorer(); props(); dirty();
  });
  $('#props').addEventListener('click', e => { if (e.target.id === 'pdup') dup(); if (e.target.id === 'pdel') del(); if (e.target.id === 'pexport') exportOBJ(find(sel)); });
  $('#explorer').addEventListener('click', e => { const l = e.target.closest('[data-lock]'); if (l) { const p = find(l.dataset.lock); if (p) { snap(); p.locked = !p.locked; dirty(); explorer(); plus && plus.gizmoVis(); } return; } if (e.target.closest('input')) return; const b = e.target.closest('[data-sel]'); if (b) select(b.dataset.sel); });
  $('#explorer').addEventListener('dblclick', e => { const sp = e.target.closest('.ex span'); if (!sp) return; const row = sp.closest('[data-sel]'), p = find(row.dataset.sel); if (!p) return; const inp = document.createElement('input'); inp.className = 'in sm ex-ren'; inp.value = p.name; inp.maxLength = 30; sp.replaceWith(inp); inp.focus(); inp.select(); let done = false; const fin = ok => { if (done) return; done = true; if (ok && inp.value.trim() && inp.value !== p.name) { snap(); p.name = inp.value.trim().slice(0, 30); dirty(); } explorer(); props(); }; inp.onkeydown = ev => { ev.stopPropagation(); if (ev.key === 'Enter') fin(true); else if (ev.key === 'Escape') fin(false); }; inp.onblur = () => fin(true); });
  const addPart = kind => { snap(); const D = KIND_DEFAULT[kind]; const p = { id: uidGen('p'), kind, name: KINDS.find(k => k[0] === kind)[1], x: Math.round(cam.tx), y: Math.round(cam.ty + (kind === 'coin' ? 2 : 0)), z: Math.round(cam.tz), w: D.w, h: D.h, d: D.d, color: D.color, collide: D.collide }; parts().push(p); addMesh(p); select(p.id); dirty(); };
  $$('[data-add]').forEach(b => b.onclick = () => addPart(b.dataset.add));
  if (!lite) {
    const objInput = $('#obj-file');
    $('#obj-import').onclick = () => objInput.click();
    objInput.onchange = async () => {
      const file = objInput.files[0]; if (!file) return;
      try {
        const objects = parseOBJ(await file.text()), base = [Math.round(cam.tx), Math.round(cam.ty), Math.round(cam.tz)];
        snap(); let last;
        objects.forEach(object => {
          const [w, h, d] = object.size;
          const part = {
            id: uidGen('p'), kind: 'mesh', name: object.name.slice(0, 30) || file.name.replace(/\.obj$/i, '').slice(0, 30),
            x: base[0] + object.center[0], y: base[1] + object.center[1], z: base[2] + object.center[2],
            w: Math.max(w, 0.1), h: Math.max(h, 0.1), d: Math.max(d, 0.1), color: '#5fb8ff', collide: true,
            meshData: { vertices: object.vertices, indices: object.indices }
          };
          parts().push(part); addMesh(part); last = part;
        });
        select(last.id); dirty(); toast(`${objects.length} OBJ object${objects.length === 1 ? '' : 's'} imported`, 'good');
      } catch (err) {
        toast(err && err.message || 'Could not import this OBJ file.', 'bad');
      } finally {
        objInput.value = '';
      }
    };
  }
  function dup() { const p = find(sel); if (!p) return; snap(); const c = JSON.parse(JSON.stringify(p)); c.id = uidGen('p'); c.x += 2; c.z += 2; parts().push(c); addMesh(c); select(c.id); dirty(); }
  function del() { const p = find(sel); if (!p) return; snap(); prj.parts = parts().filter(x => x !== p); const m = meshes.get(p.id); if (m && scene) scene.remove(m); meshes.delete(p.id); select(null); dirty(); }
  function applyState(o) { prj.parts = o.parts; prj.script = o.script; code.value = o.script; paintCode(); rebuild(); sel = null; select(null); dirty(); }
  $('#sundo').onclick = doUndo; function doUndo() { const s = undo.pop(); if (!s) return toast('Nothing to undo'); redoStack.push(JSON.stringify({ parts: prj.parts, script: prj.script })); applyState(JSON.parse(s)); }
  $('#sname').oninput = e => { prj.name = e.target.value.slice(0, 40) || 'Untitled'; dirty(); };
  $('#sky').oninput = e => { prj.settings = { ...(prj.settings || {}), sky: e.target.value }; if (scene) scene.background.set(e.target.value); dirty(); };
  $('#grav').onchange = e => { prj.settings = { ...(prj.settings || {}), gravity: Math.max(5, Math.min(120, +e.target.value || 34)) }; dirty(); };

  // ---------- 3D viewport ----------
  const vp = $('#vp'); let drag = null;
  function select(id) { sel = id; explorer(); props(); updateSel(); plus && (plus.gizmoVis(), plus.stat()); }
  function addMesh(p) { if (!T) return; const m = makePartMesh(T, p); m.userData.id = p.id; scene.add(m); meshes.set(p.id, m); }
  function refreshMesh(p) { const m = meshes.get(p.id); if (!m) return; scene.remove(m); meshes.delete(p.id); addMesh(p); updateSel(); }
  function rebuild() { if (!T) return; meshes.forEach(m => scene.remove(m)); meshes.clear(); parts().forEach(addMesh); updateSel(); }
  function updateSel() { if (!T) return; if (selBox) { scene.remove(selBox); selBox = null; } const p = find(sel); if (!p) return; const g = new T.EdgesGeometry(new T.BoxGeometry(p.w + 0.12, p.h + 0.12, p.d + 0.12)); selBox = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xff7a2f })); selBox.position.set(p.x, p.y, p.z); scene.add(selBox); }
  function camPos() { const cp = Math.cos(cam.pitch); return [cam.tx + Math.sin(cam.yaw) * cp * cam.dist, cam.ty + Math.sin(cam.pitch) * cam.dist, cam.tz + Math.cos(cam.yaw) * cp * cam.dist]; }
  function rayDir(e) { const r = vp.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width * 2 - 1, ny = -((e.clientY - r.top) / r.height * 2 - 1); const o = camPos(); let f = [cam.tx - o[0], cam.ty - o[1], cam.tz - o[2]]; const fl = Math.hypot(...f); f = f.map(v => v / fl); let rt = [-f[2], 0, f[0]]; const rl = Math.hypot(...rt); rt = rt.map(v => v / rl); const up = [rt[1] * f[2] - rt[2] * f[1], rt[2] * f[0] - rt[0] * f[2], rt[0] * f[1] - rt[1] * f[0]]; const th = Math.tan(25 * Math.PI / 180), a = r.width / r.height; let d = [0, 1, 2].map(i => f[i] + rt[i] * nx * th * a + up[i] * ny * th); const dl = Math.hypot(...d); return { o, d: d.map(v => v / dl) }; }
  function hit(e) { const { o, d } = rayDir(e); let best = null, bt = 1e9; for (const p of parts()) { const mn = [p.x - p.w / 2, p.y - p.h / 2, p.z - p.d / 2], mx = [p.x + p.w / 2, p.y + p.h / 2, p.z + p.d / 2]; let t0 = 0, t1 = 1e9, ok = true; for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-9) { if (o[i] < mn[i] || o[i] > mx[i]) { ok = false; break; } } else { let a = (mn[i] - o[i]) / d[i], b = (mx[i] - o[i]) / d[i]; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) { ok = false; break; } } } if (ok && t0 < bt) { bt = t0; best = p; } } return best; }
  function planeHit(e, y) { const { o, d } = rayDir(e); if (Math.abs(d[1]) < 1e-6) return null; const t = (y - o[1]) / d[1]; return t > 0 ? [o[0] + d[0] * t, o[2] + d[2] * t] : null; }
  vp.addEventListener('pointerdown', e => { if (plus && plus.down(e)) return; vp.setPointerCapture(e.pointerId); const p = e.button === 0 ? hit(e) : null; if (p) { select(p.id); const h = planeHit(e, p.y); drag = { k: 'move', p, h, ox: p.x, oz: p.z, moved: false }; } else drag = { k: (e.button === 0 && !e.shiftKey) || e.button === 2 ? 'orbit' : 'pan', x: e.clientX, y: e.clientY }; if (!p && e.button === 0) { /* click empty deselects on release if no move */ drag.clear = true; } });
  vp.addEventListener('pointermove', e => { if (plus && plus.move(e)) return; if (!drag) return; if (drag.k === 'move') { const h = planeHit(e, drag.p.y); if (!h || !drag.h) return; if (!drag.moved) { snap(); } drag.moved = true; const roundMove = v => plus ? plus.sv(v) : Math.round(v * 2) / 2; drag.p.x = roundMove(drag.ox + h[0] - drag.h[0]); drag.p.z = roundMove(drag.oz + h[1] - drag.h[1]); refreshMesh(drag.p); props(); } else { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; if (Math.abs(dx) + Math.abs(dy) > 2) drag.clear = false; if (drag.k === 'orbit') { cam.yaw -= dx * 0.008; cam.pitch = Math.max(0.05, Math.min(1.5, cam.pitch + dy * 0.006)); } else { const s = cam.dist * 0.0016; cam.tx += (Math.cos(cam.yaw) * -dx) * s; cam.tz += (Math.sin(cam.yaw) * dx) * s; cam.tz += Math.cos(cam.yaw) * 0 + (-Math.cos(cam.yaw) * dy * s * 0) ; cam.ty += dy * s; } } });
  vp.addEventListener('pointerup', () => { if (plus && plus.up()) return; if (drag && drag.k === 'move' && drag.moved) { dirty(); } if (drag && drag.clear) select(null); drag = null; });
  vp.addEventListener('wheel', e => { e.preventDefault(); cam.dist = Math.max(6, Math.min(240, cam.dist * (1 + e.deltaY * 0.001))); }, { passive: false });
  vp.addEventListener('contextmenu', e => e.preventDefault());
  const keyh = e => { if (dead || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const p = find(sel); if (!p) return; const k = e.key, st = e.shiftKey ? 2 : 0.5; let ch = true; snap(true); if (k === 'ArrowLeft') p.x -= st; else if (k === 'ArrowRight') p.x += st; else if (k === 'ArrowUp') p.z -= st; else if (k === 'ArrowDown') p.z += st; else if (k === 'PageUp') p.y += st; else if (k === 'PageDown') p.y -= st; else if (k === 'Delete' || k === 'Backspace') { undo.pop(); del(); e.preventDefault(); return; } else if ((e.ctrlKey || e.metaKey) && k === 'd') { undo.pop(); dup(); e.preventDefault(); return; } else if ((e.ctrlKey || e.metaKey) && k === 'z') { undo.pop(); doUndo(); e.preventDefault(); return; } else ch = false; if (ch) { redoStack.length = 0; e.preventDefault(); refreshMesh(p); props(); dirty(); } else undo.pop(); };
  addEventListener('keydown', keyh);

  async function initGL() {
    try {
      T = await loadThree(); if (dead) return;
      renderer = new T.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); vp.prepend(renderer.domElement);
      scene = new T.Scene(); scene.background = new T.Color((prj.settings && prj.settings.sky) || '#9fd8ff'); camera = new T.PerspectiveCamera(50, 1, 0.1, 800);
      const sun = addLights(T, scene); sun.position.set(40, 80, 30); grid = new T.GridHelper(200, 100, 0x0f2d22, 0x7fa08f); grid.position.y = -0.01; scene.add(grid);
      rebuild(); const rs = () => { const w = vp.clientWidth || 600, h = vp.clientHeight || 400; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }; new ResizeObserver(rs).observe(vp); rs();
      const loop = () => { if (dead) return; raf = requestAnimationFrame(loop); const nw = performance.now(), dt = Math.min((nw - lastT) / 1000, 0.1); lastT = nw; plus && plus.frame(dt); const [x, y, z] = camPos(); camera.position.set(x, y, z); camera.lookAt(cam.tx, cam.ty, cam.tz); renderer.render(scene, camera); }; loop();
    } catch (err) { vp.insertAdjacentHTML('afterbegin', `<div class="rt-fail"><h3>The 3D viewport couldn't start</h3><p>Studio needs WebGL and hardware acceleration. You can still edit parts and scripts.</p><pre>${esc(err && err.message || err)}</pre></div>`); }
  }

  // ---------- test + publish ----------
  const gameData = () => ({ id: 'test', title: prj.name, parts: JSON.parse(JSON.stringify(prj.parts)), script: code.value, settings: prj.settings || {}, creator: 'me' });
  $('#stest').onclick = () => { prj.script = code.value; dirty(); $('#outlog').innerHTML = ''; $$('.tabs2 [data-tab]')[1].click(); launch(gameData(), { test: true, onLog: (l, t) => { const d = document.createElement('div'); d.className = 'll ' + l; d.textContent = (l === 'error' ? 'Error: ' : l === 'warn' ? 'Warning: ' : '') + t; $('#outlog').appendChild(d); } }); };
  $('#sx').onclick = () => { prj.script = code.value; dirty(); onExit(); };
  $('#spub').onclick = () => {
    prj.script = code.value; dirty(); if (!prj.parts.some(p => p.kind === 'spawn')) toast('Tip: add a Spawn part so players start where you want.');
    const pub = prj.publishedId && state.published.find(g => g.id === prj.publishedId); const myG = state.groups.filter(g => ['Owner', 'Admin'].includes((g.members.find(m => m.uid === 'me') || {}).role));
    modal({ title: pub ? 'Update your published game' : 'Publish your game', html: `<label class="fl">Title<input id="pt" class="in" maxlength="40" value="${esc(pub ? pub.title : prj.name)}"></label><label class="fl">Description<textarea id="pd" class="in" rows="3" maxlength="300">${esc(pub ? pub.desc : '')}</textarea></label><label class="fl">Genre<select id="pg" class="in">${GENRES.map(g => `<option ${pub && pub.genre === g ? 'selected' : ''}>${g}</option>`).join('')}</select></label><label class="fl">Publish under<select id="pgr" class="in"><option value="">Just me</option>${myG.map(g => `<option value="${g.id}" ${pub && pub.groupId === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select></label>`, actions: [{ label: 'Cancel', onClick() { } }, { label: pub ? 'Update' : 'Publish', primary: true, onClick(m) { const t = m.querySelector('#pt').value.trim(); if (!nameOk(t)) { toast('Give your game a friendly title.', 'bad'); return false; } const data = { title: t, desc: m.querySelector('#pd').value.trim(), genre: m.querySelector('#pg').value, groupId: m.querySelector('#pgr').value || null, parts: JSON.parse(JSON.stringify(prj.parts)), script: prj.script, settings: prj.settings || {}, updated: Date.now() }; if (pub) Object.assign(pub, data); else { const g = { id: uidGen('pg'), creator: 'me', likes: 0, dislikes: 0, visits: 0, created: Date.now(), updated: Date.now(), ...data }; state.published.push(g); prj.publishedId = g.id; } save(); toast(pub ? 'Published update saved!' : 'Published! Find it in Discover.', 'good'); location.hash = '#/game/' + prj.publishedId; } }] });
  };

  if (lite) {
    $('.lite-colors').addEventListener('click', e => {
      const b = e.target.closest('[data-color]'), p = find(sel); if (!b || !p) return;
      snap(); p.color = b.dataset.color; refreshMesh(p); explorer(); props(); dirty();
    });
  } else {
    plus = studioPlus({ vp, cam, prj, parts, find, snap, select, getSel: () => sel, addMesh, refreshMesh, props, dirty, dup, del, hit, rayDir, getT: () => T, getScene: () => scene, getGrid: () => grid, redoStack, undoStack: undo, applyState, undo: doUndo, KIND_DEFAULT, isDead: () => dead });
  }
  explorer(); props(); if (!parts().length) toast('Your project is empty. Add a part to begin.'); initGL();
  return () => { dead = true; plus && plus.dispose(); cancelAnimationFrame(raf); removeEventListener('keydown', keyh); try { renderer && renderer.dispose(); } catch (e) { } };
}
