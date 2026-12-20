import { itemById, itemSize } from './store.js';
import { createSocial, emotePose, emoteLen } from './social.js';
const LOCAL = '../vendor/three.module.js';
let threeP;
export function loadThree() { if (!threeP) { const q = new URLSearchParams(location.search).get('three'); threeP = import(q || LOCAL); } return threeP; }

export const KIND_DEFAULT = {
  block: { color: '#5fb8ff', collide: true, w: 6, h: 1.2, d: 6 }, lava: { color: '#ff4d4d', collide: true, w: 6, h: 1.2, d: 6 },
  checkpoint: { color: '#fff3a3', collide: true, w: 6, h: 1.2, d: 6 }, goal: { color: '#ffb703', collide: true, w: 10, h: 1.2, d: 10 },
  coin: { color: '#ffd23f', collide: false, w: 1, h: 1, d: 1 }, spawn: { color: '#06d6a0', collide: true, w: 8, h: 1.2, d: 8 },
  mesh: { color: '#5fb8ff', collide: true, w: 1, h: 1, d: 1 },
  decor: { color: '#3fbf6a', collide: false, w: 3, h: 3, d: 3 }
};
const EMISSIVE = { lava: 0.4, goal: 0.25, coin: 0.45 };
const matCache = new WeakMap();
export function partMat(T, color, kind) {
  let m = matCache.get(T); if (!m) matCache.set(T, m = new Map()); const k = color + kind;
  if (!m.has(k)) m.set(k, new T.MeshLambertMaterial(EMISSIVE[kind] ? { color, emissive: color, emissiveIntensity: EMISSIVE[kind] } : { color }));
  return m.get(k);
}
let boxGeo, cylGeo;
export function makePartMesh(T, P) {
  boxGeo = boxGeo || new T.BoxGeometry(1, 1, 1); cylGeo = cylGeo || new T.CylinderGeometry(0.5, 0.5, 0.16, 24);
  let m;
  if (P.kind === 'mesh' && P.meshData) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(P.meshData.vertices, 3));
    geo.setIndex(P.meshData.indices);
    geo.computeVertexNormals();
    m = new T.Mesh(geo, partMat(T, P.color, 'mesh'));
    m.userData.ownedGeometry = true;
  }
  else if (P.kind === 'coin') { m = new T.Mesh(cylGeo, partMat(T, P.color, 'coin')); m.rotation.x = Math.PI / 2; }
  else { m = new T.Mesh(boxGeo, partMat(T, P.color, P.kind)); m.scale.set(P.w, P.h, P.d); }
  m.position.set(P.x, P.y, P.z); m.castShadow = true; m.receiveShadow = true; return m;
}
export function addLights(T, scene) {
  scene.add(new T.HemisphereLight(0xffffff, 0x6f93b8, 1.15));
  const sun = new T.DirectionalLight(0xffffff, 1.7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 260 }); sun.shadow.bias = -0.0008;
  scene.add(sun, sun.target); return sun;
}

export function buildAvatar(T, av) {
  const g = new T.Group(); const gb = boxGeo || (boxGeo = new T.BoxGeometry(1, 1, 1));
  const lam = c => partMat(T, c, 'av');
  const blk = (x, y, z, w, h, d, mat, par) => { const m = new T.Mesh(gb, mat); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = true; par.add(m); return m; };
  const limb = (x, y, w, h, d, c) => { const piv = new T.Group(); piv.position.set(x, y, 0); g.add(piv); blk(0, -h / 2, 0, w, h, d, lam(c), piv); return piv; };
  const legL = limb(-0.24, 0.9, 0.44, 0.9, 0.46, av.pants), legR = limb(0.24, 0.9, 0.44, 0.9, 0.46, av.pants);
  const armL = limb(-0.7, 1.95, 0.32, 0.9, 0.34, av.skin), armR = limb(0.7, 1.95, 0.32, 0.9, 0.34, av.skin);
  const shirtIt = av.shirtItem && itemById(av.shirtItem); const base = lam(av.shirt); let torsoMats = base;
  if (shirtIt) {
    const n = 12, cv = document.createElement('canvas'); cv.width = cv.height = n; const cx = cv.getContext('2d'); cx.fillStyle = av.shirt; cx.fillRect(0, 0, n, n);
    shirtIt.px.forEach((c, i) => { if (c) { cx.fillStyle = c; cx.fillRect(i % n, Math.floor(i / n), 1, 1); } });
    const tex = new T.CanvasTexture(cv); tex.magFilter = T.NearestFilter; tex.minFilter = T.NearestFilter;
    const front = new T.MeshLambertMaterial({ map: tex }); torsoMats = [base, base, base, base, front, base];
  }
  blk(0, 1.45, 0, 1.0, 1.1, 0.5, torsoMats, g);
  blk(0, 2.45, 0, 0.9, 0.9, 0.9, lam(av.skin), g); blk(0, 2.95, 0, 0.94, 0.2, 0.94, lam(av.hair), g);
  const dark = lam('#14201c'); const f = av.face || 'smile';
  if (f === 'cool') blk(0, 2.52, 0.46, 0.8, 0.16, 0.02, dark, g); else { blk(-0.2, 2.5, 0.46, 0.12, 0.16, 0.02, dark, g); blk(0.2, 2.5, 0.46, 0.12, 0.16, 0.02, dark, g); }
  if (f === 'wow') blk(0, 2.2, 0.46, 0.14, 0.16, 0.02, dark, g); else blk(0, 2.2, 0.46, 0.36, 0.06, 0.02, dark, g);
  blk(0, 0.92, 0, 1.0, 0.1, 0.5, lam(av.pants), g);
  const acc = av.accItem && itemById(av.accItem);
  if (acc) { const n = 8, s = 0.12; acc.px.forEach((c, i) => { if (c) blk(((i % n) - 3.5) * s, 3.07 + (7 - Math.floor(i / n)) * s, 0, s, s, 0.3, lam(c), g); }); }
  return { group: g, legL, legR, armL, armR };
}

const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const fmt = t => { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s.toFixed(2).padStart(5, '0')}`; };

/** o: {container, game, avatar, onLog, onWin, onStats} */
export async function createRuntime(o) {
  const T = await loadThree(); const box = o.container; box.innerHTML = ''; box.classList.add('rt');
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  box.appendChild(renderer.domElement);
  const hud = mk('div', 'rt-hud', `<div class="rt-col"><div class="rt-chip rt-cp">Checkpoint <b>0/0</b></div><div class="rt-chip rt-coins">Coins <b>0</b></div><div class="rt-chip rt-score">Score <b>0</b></div></div><div class="rt-col end"><div class="rt-chip">Time <b class="rt-time">0:00.00</b></div><div class="rt-chip">Falls <b class="rt-falls">0</b></div></div>`);
  const msg = mk('div', 'rt-msg'), big = mk('div', 'rt-big');
  const touch = mk('div', 'rt-touch', `<div class="dpad"><button data-k="up">&#9650;</button><button data-k="left">&#9664;</button><button data-k="down">&#9660;</button><button data-k="right">&#9654;</button></div><button class="sprintb" data-k="sprint">RUN</button><button class="jumpb" data-k="jump">JUMP</button>`);
  box.append(hud, msg, big, touch);
  const q = s => hud.querySelector(s);

  const scene = new T.Scene(); const camera = new T.PerspectiveCamera(60, 1, 0.1, 700);
  const sun = addLights(T, scene);
  let world = null, parts = [], coinsTotal = 0, cps = [];
  let started = performance.now(), t = 0, finished = false, finishTime = 0, deaths = 0, coinsGot = 0, scoreUsed = false, scoreV = 0;
  let tickFns = [], startFns = [], coinFns = [], timers = [], msgT = 0, logSeen = {};
  const settings = o.game.settings || {}; let gravity = settings.gravity || 34;
  const P0 = { speed: 9.5, jump: 12.6 };
  const pl = { x: 0, y: 5, z: 0, vx: 0, vy: 0, vz: 0, onGround: false, ground: null, facing: 0, speed: P0.speed, jump: P0.jump, spawn: { x: 0, y: 5, z: 0 }, spawnPart: null };
  const R = 0.38, H = 2.9;
  let voidY = -30, sea = null;
  const av = buildAvatar(T, o.avatar); scene.add(av.group);
  let emo = null, sprintAcc = 0;
  const soc = createSocial({ T, scene, box, camera, buildAvatar, game: o.game, myName: o.name || 'You', coinsTotal: () => coinsTotal, spawn: () => pl.spawn, playEmote: n => { emo = { name: n, t: 0 }; }, onEvent: (k, d) => o.onEvent && o.onEvent(k, d) });
  let actx = null; try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { }
  const beep = (f = 660, d = 0.12, ty = 'square', v = 0.04) => { if (!actx) return; try { const os = actx.createOscillator(), g = actx.createGain(); os.type = ty; os.frequency.value = f; g.gain.value = v; g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + d); os.connect(g).connect(actx.destination); os.start(); os.stop(actx.currentTime + d); } catch (e) { } };
  const log = (lvl, text) => { const k = lvl + text; if (logSeen[k] > 3) return; logSeen[k] = (logSeen[k] || 0) + 1; o.onLog && o.onLog(lvl, text); };
  const say = (text, secs = 2) => { msg.textContent = text; msg.style.opacity = 1; clearTimeout(msgT); msgT = setTimeout(() => msg.style.opacity = 0, secs * 1000); };
  const safe = (fn, ...a) => { try { return fn(...a); } catch (e) { log('error', String(e && e.message || e)); } };

  // ---------- parts ----------
  const aabb = P => ({ minx: P.x - P.w / 2, maxx: P.x + P.w / 2, miny: P.y - P.h / 2, maxy: P.y + P.h / 2, minz: P.z - P.d / 2, maxz: P.z + P.d / 2 });
  const sync = P => { if (!P.mesh) return; P.mesh.position.set(P.x, P.y, P.z); if (P.kind !== 'coin') P.mesh.scale.set(P.w, P.h, P.d); };
  function initPart(src) {
    const D = KIND_DEFAULT[src.kind] || KIND_DEFAULT.block;
    const P = { ...D, ...JSON.parse(JSON.stringify(src)), touch: [], dead: false, hidden: false, inside: false };
    P.bx = P.x; P.by = P.y; P.bz = P.z; P.px = P.x; P.py = P.y; P.pz = P.z; P.dx = P.dy = P.dz = 0;
    P.mesh = makePartMesh(T, P); world.add(P.mesh); return P;
  }
  function handle(P) {
    if (P._h) return P._h;
    const h = {
      get name() { return P.name; }, get kind() { return P.kind; },
      get x() { return P.x; }, set x(v) { P.x = +v || 0; P.bx = P.x; sync(P); }, get y() { return P.y; }, set y(v) { P.y = +v || 0; P.by = P.y; sync(P); }, get z() { return P.z; }, set z(v) { P.z = +v || 0; P.bz = P.z; sync(P); },
      get width() { return P.w; }, set width(v) { P.w = Math.max(.05, +v || 1); sync(P); }, get height() { return P.h; }, set height(v) { P.h = Math.max(.05, +v || 1); sync(P); }, get depth() { return P.d; }, set depth(v) { P.d = Math.max(.05, +v || 1); sync(P); },
      get color() { return P.color; }, set color(c) { P.color = String(c); P.mesh.material = partMat(T, P.color, P.kind); },
      get visible() { return !P.hidden; }, set visible(v) { P.hidden = !v; P.mesh.visible = !!v; }, get solid() { return P.collide; }, set solid(v) { P.collide = !!v; },
      moveTo(x, y, z) { h.x = x; h.y = y; h.z = z; return h; }, onTouch(fn) { if (typeof fn === 'function') P.touch.push(fn); return h; },
      destroy() { P.dead = true; P.mesh.visible = false; }
    };
    return P._h = h;
  }
  function recompute() {
    cps = parts.filter(p => p.kind === 'checkpoint'); coinsTotal = parts.filter(p => p.kind === 'coin').length;
    let lo = 1e9; parts.forEach(p => { if (p.kind !== 'decor') lo = Math.min(lo, p.y - p.h / 2); }); voidY = (lo === 1e9 ? 0 : lo) - 30;
  }

  // ---------- script API ----------
  const worldApi = {
    find: name => { const p = parts.find(p => !p.dead && p.name === name); return p ? handle(p) : null; },
    findAll: key => parts.filter(p => !p.dead && (p.name === key || p.kind === key || p.name.startsWith(key))).map(handle),
    spawn: (d = {}) => { const k = KIND_DEFAULT[d.kind] ? d.kind : 'block'; const P = initPart({ kind: k, name: d.name || 'Part', x: d.x || 0, y: d.y || 0, z: d.z || 0, w: d.width || d.w || KIND_DEFAULT[k].w, h: d.height || d.h || KIND_DEFAULT[k].h, d: d.depth || d.d || KIND_DEFAULT[k].d, color: d.color || KIND_DEFAULT[k].color, collide: d.solid !== undefined ? !!d.solid : KIND_DEFAULT[k].collide }); parts.push(P); recompute(); return handle(P); }
  };
  const playerApi = {
    get x() { return pl.x; }, get y() { return pl.y; }, get z() { return pl.z; }, get onGround() { return pl.onGround; }, get coins() { return coinsGot; }, get falls() { return deaths; },
    get speed() { return pl.speed; }, set speed(v) { pl.speed = clamp(+v || P0.speed, 0, 60); }, get jumpPower() { return pl.jump; }, set jumpPower(v) { pl.jump = clamp(+v || P0.jump, 0, 60); },
    get gravity() { return gravity; }, set gravity(v) { gravity = clamp(+v || 34, 1, 200); },
    teleport(x, y, z) { pl.x = +x || 0; pl.y = +y || 0; pl.z = +z || 0; pl.vy = 0; return playerApi; }, launch(v = 20) { pl.vy = +v; pl.onGround = false; pl.ground = null; beep(700, .12, 'triangle', .05); },
    respawn() { respawn(); }, kill(text) { kill(text || 'Oops!'); }
  };
  const gameApi = {
    onStart: f => { if (typeof f === 'function') startFns.push(f); }, onTick: f => { if (typeof f === 'function') tickFns.push(f); }, onCoin: f => { if (typeof f === 'function') coinFns.push(f); },
    every: (sec, f) => { if (typeof f === 'function') timers.push({ every: Math.max(0.05, +sec || 1), left: Math.max(0.05, +sec || 1), f }); },
    after: (sec, f) => { if (typeof f === 'function') timers.push({ once: true, left: +sec || 0, f }); },
    win: text => win(text || 'You win!'), setSky: c => { scene.background.set(c); scene.fog.color.set(c); },
    get score() { return scoreV; }, set score(v) { scoreUsed = true; scoreV = +v || 0; }, get time() { return t; }
  };
  const uiApi = { say: (text, secs) => say(String(text), secs || 2) };
  const con = { log: (...a) => log('log', a.map(String).join(' ')), warn: (...a) => log('warn', a.map(String).join(' ')), error: (...a) => log('error', a.map(String).join(' ')) };
  const colorFn = (r, g, b) => '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');

  function load() {
    if (world) scene.remove(world); world = new T.Group(); scene.add(world);
    parts = []; tickFns = []; startFns = []; coinFns = []; timers = []; logSeen = {};
    (o.game.parts || []).forEach(s => parts.push(initPart(s)));
    const sky = settings.sky || '#9fd8ff'; scene.background = new T.Color(sky); scene.fog = new T.Fog(sky, 120, 340);
    recompute();
    if (sea) scene.remove(sea); sea = new T.Mesh(new T.PlaneGeometry(1600, 1600), partMat(T, '#2d6aa8', 'sea')); sea.rotation.x = -Math.PI / 2; sea.position.y = voidY + 3; scene.add(sea);
    gravity = settings.gravity || 34; pl.speed = P0.speed; pl.jump = P0.jump; coinsGot = 0; deaths = 0; scoreV = 0; scoreUsed = false; finished = false; t = 0; started = performance.now();
    const sp = parts.find(p => p.kind === 'spawn') || parts.find(p => p.collide);
    pl.spawn = sp ? { x: sp.x, y: sp.y + sp.h / 2 + 0.02, z: sp.z } : { x: 0, y: 3, z: 0 }; pl.spawnPart = null;
    pl.x = pl.spawn.x; pl.y = pl.spawn.y; pl.z = pl.spawn.z; pl.vx = pl.vy = pl.vz = 0; pl.onGround = false; pl.ground = null; emo = null; soc.placeBots();
    const code = (o.game.script || '').trim();
    if (code) { try { new Function('game', 'player', 'world', 'ui', 'console', 'color', 'random', '"use strict";\n' + code)(gameApi, playerApi, worldApi, uiApi, con, colorFn, Math.random); } catch (e) { log('error', (e && e.name === 'EvalError') ? 'This browser blocked script running here (EvalError).' : String(e && e.message || e)); } }
    startFns.forEach(f => safe(f));
    q('.rt-cp').style.display = cps.length ? '' : 'none'; q('.rt-coins').style.display = coinsTotal ? '' : 'none';
  }
  function respawn() { pl.x = pl.spawn.x; pl.y = pl.spawn.y; pl.z = pl.spawn.z; pl.vx = pl.vy = pl.vz = 0; pl.onGround = false; pl.ground = null; }
  function kill(text) { deaths++; soc.onKill(); o.onEvent && o.onEvent('fall'); respawn(); beep(180, .3, 'sawtooth', .04); say(text, 1.3); }
  function win(text) {
    if (finished) return; finished = true; soc.onWin(); finishTime = t; big.textContent = text; big.style.opacity = 1; setTimeout(() => big.style.opacity = 0, 4500); [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, .2, 'triangle', .07), i * 140));
    o.onWin && o.onWin({ time: finishTime, coins: coinsGot, coinsTotal, score: scoreV, deaths, text });
  }
  function onEnter(P) {
    if (P.kind === 'checkpoint' && pl.spawnPart !== P) { pl.spawnPart = P; pl.spawn = { x: P.x, y: P.y + P.h / 2 + 0.02, z: P.z }; beep(988, .12, 'triangle', .06); say('Checkpoint saved!', 1.1); }
    else if (P.kind === 'goal') win(o.game.winText || 'You made it!');
    else if (P.kind === 'coin') { P.dead = true; P.mesh.visible = false; coinsGot++; o.onEvent && o.onEvent('coin'); beep(1320, .07, 'square', .04); coinFns.forEach(f => safe(f)); }
    P.touch.forEach(f => safe(f, playerApi, handle(P)));
  }

  // ---------- input ----------
  const keys = {}, tk = {}; let yaw = 0, pitch = 0.38, dist = 12, drag = false, lx = 0, ly = 0, prevJump = false;
  const kd = e => { if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; keys[e.code] = true; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.code === 'KeyR') { load(); say('Restarted', 1); } };
  const ku = e => { keys[e.code] = false; };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; ly = e.clientY; });
  const pu = () => drag = false, pm = e => { if (!drag) return; yaw -= (e.clientX - lx) * 0.006; pitch = clamp(pitch + (e.clientY - ly) * 0.004, 0.06, 1.3); lx = e.clientX; ly = e.clientY; };
  addEventListener('pointerup', pu); addEventListener('pointermove', pm);
  cv.addEventListener('wheel', e => { dist = clamp(dist + e.deltaY * 0.01, 4, 30); }, { passive: true });
  touch.querySelectorAll('button').forEach(b => { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); tk[k] = true; }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => tk[k] = false)); });
  if (window.matchMedia && matchMedia('(pointer: coarse)').matches) touch.style.display = 'flex';
  const resize = () => { const w = box.clientWidth || 800, h = box.clientHeight || 500; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(resize); ro.observe(box); resize();

  // ---------- physics ----------
  const pbox = () => ({ minx: pl.x - R, maxx: pl.x + R, miny: pl.y, maxy: pl.y + H, minz: pl.z - R, maxz: pl.z + R });
  const ov = (a, b) => a.minx < b.maxx && a.maxx > b.minx && a.miny < b.maxy && a.maxy > b.miny && a.minz < b.maxz && a.maxz > b.minz;
  function sweep(axis, d) {
    pl[axis] += d; let pb = pbox();
    for (const P of parts) {
      if (P.dead || !P.collide) continue; const b = aabb(P); if (!ov(pb, b)) continue;
      if (axis === 'y') { if (d < 0) { pl.y = b.maxy; pl.vy = 0; pl.onGround = true; pl.ground = P; } else { pl.y = b.miny - H; pl.vy = 0; } }
      else if (axis === 'x') pl.x = d > 0 ? b.minx - R - 0.001 : b.maxx + R + 0.001; else pl.z = d > 0 ? b.minz - R - 0.001 : b.maxz + R + 0.001;
      pb = pbox();
    }
  }
  const lerpA = (a, b, k) => a + (((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k;
  let cx = 0, cy = 8, cz = 14, last = performance.now(), raf = 0, swing = 0, hudT = 0, dead = false;

  function frame(now) {
    if (dead) return; raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 1 / 30); last = now; if (!finished) t = (now - started) / 1000;
    // The menu never pauses multiplayer gameplay. Only a finished run freezes
    // player movement and scripted timers.
    let sprint = false;
    if (!finished) {
      for (const P of parts) { if (P.dead || !P.move) continue; const m = P.move, off = Math.sin(t * (m.speed || 1) + (m.phase || 0)) * (m.amp || 2); if (m.axis === 'y') P.y = P.by + off; else if (m.axis === 'z') P.z = P.bz + off; else P.x = P.bx + off; sync(P); }
      for (let i = timers.length - 1; i >= 0; i--) { const tm = timers[i]; tm.left -= dt; if (tm.left <= 0) { safe(tm.f); if (tm.once) timers.splice(i, 1); else tm.left += tm.every; } }
      tickFns.forEach(f => safe(f, dt, t));
      for (const P of parts) { P.dx = P.x - P.px; P.dy = P.y - P.py; P.dz = P.z - P.pz; P.px = P.x; P.py = P.y; P.pz = P.z; }
    }
    // input
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx;
    const ix = ((keys.KeyD || keys.ArrowRight || tk.right) ? 1 : 0) - ((keys.KeyA || keys.ArrowLeft || tk.left) ? 1 : 0), iz = ((keys.KeyW || keys.ArrowUp || tk.up) ? 1 : 0) - ((keys.KeyS || keys.ArrowDown || tk.down) ? 1 : 0);
    let mx = rx * ix + fx * iz, mz = rz * ix + fz * iz; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
    const jn = keys.Space || tk.jump, wantJump = jn && !prevJump; prevJump = jn;
    if (!finished) {
      if (pl.onGround && pl.ground && !pl.ground.dead) { pl.x += pl.ground.dx; pl.y += pl.ground.dy; pl.z += pl.ground.dz; }
      if (wantJump && pl.onGround) { pl.vy = pl.jump; pl.onGround = false; pl.ground = null; beep(520, .08, 'square', .035); }
      if (ml > 0.01) pl.facing = lerpA(pl.facing, Math.atan2(mx, mz), 1 - Math.pow(0.0005, dt));
      sprint = (keys.ShiftLeft || keys.ShiftRight || tk.sprint) && ml > 0.01 && pl.onGround;
      const spd = pl.speed * (sprint ? 1.55 : 1);
      if (sprint) { sprintAcc += dt; if (sprintAcc >= 1) { sprintAcc -= 1; o.onEvent && o.onEvent('sprint'); } }
      if (ml > 0.01 || wantJump) emo = null;
      sweep('x', mx * spd * dt); sweep('z', mz * spd * dt);
      pl.vy = Math.max(pl.vy - gravity * dt, -55); pl.onGround = false; pl.ground = null; sweep('y', pl.vy * dt);
      if (pl.y < voidY + 2) kill('Fell into the void!');
      // touches
      const pb = pbox(), E = 0.08;
      for (const P of parts) {
        if (P.dead) continue; const b = aabb(P);
        const hit = pb.minx < b.maxx + E && pb.maxx > b.minx - E && pb.miny < b.maxy + E && pb.maxy > b.miny - E && pb.minz < b.maxz + E && pb.maxz > b.minz - E;
        if (hit) { if (!P.inside) { P.inside = true; onEnter(P); } if (P.kind === 'lava') kill('Ouch, lava!'); } else P.inside = false;
      }
    }
    // visuals
    av.group.position.set(pl.x, pl.y, pl.z); av.group.rotation.y = pl.facing;
    if (!pl.onGround) { av.legL.rotation.x = -0.5; av.legR.rotation.x = 0.4; av.armL.rotation.x = -2.6; av.armR.rotation.x = -2.6; }
    else { swing += dt * (6 + 8 * Math.min(1, ml)); const s = Math.sin(swing) * 0.75 * Math.min(1, ml); av.legL.rotation.x = s; av.legR.rotation.x = -s; av.armL.rotation.x = -s * 0.8; av.armR.rotation.x = s * 0.8; }
    av.armL.rotation.z = av.armR.rotation.z = 0; if (sprint && pl.onGround) { av.armL.rotation.x *= 1.3; av.armR.rotation.x *= 1.3; }
    if (emo) { emo.t += dt; if (emo.t > emoteLen(emo.name)) emo = null; else { const r = emotePose(av, emo.name, emo.t); av.group.position.y += r.dy; av.group.rotation.y += r.spin; } }
    for (const P of parts) if (P.kind === 'coin' && !P.dead) { P.mesh.rotation.z += dt * 3; }
    sun.position.set(pl.x + 30, pl.y + 55, pl.z + 20); sun.target.position.set(pl.x, pl.y, pl.z);
    const ty = pl.y + 1.6, dx = pl.x + Math.sin(yaw) * Math.cos(pitch) * dist, dy = ty + Math.sin(pitch) * dist, dz = pl.z + Math.cos(yaw) * Math.cos(pitch) * dist, k = 1 - Math.pow(0.0008, dt);
    cx += (dx - cx) * k; cy += (dy - cy) * k; cz += (dz - cz) * k; camera.position.set(cx, cy, cz); camera.lookAt(pl.x, ty, pl.z);
    hudT += dt; if (hudT > 0.08) {
      hudT = 0; q('.rt-time').textContent = fmt(t); q('.rt-falls').textContent = deaths;
      q('.rt-cp b').textContent = `${cps.indexOf(pl.spawnPart) + 1}/${cps.length}`; q('.rt-coins b').textContent = `${coinsGot}/${coinsTotal}`; q('.rt-score').style.display = scoreUsed ? '' : 'none'; q('.rt-score b').textContent = Math.round(scoreV * 100) / 100;
    }
    camera.updateMatrixWorld(); soc.update(dt, { x: pl.x, y: pl.y, z: pl.z, coins: coinsGot, falls: deaths }, box.clientWidth, box.clientHeight);
    renderer.render(scene, camera);
  }
  load(); cx = pl.x; cy = pl.y + 8; cz = pl.z + 14; last = performance.now(); raf = requestAnimationFrame(frame);
  return {
    restart() { load(); }, get stats() { return { time: t, coins: coinsGot, falls: deaths }; },
    dispose() { dead = true; soc.dispose(); cancelAnimationFrame(raf); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('pointerup', pu); removeEventListener('pointermove', pm); ro.disconnect(); try { renderer.dispose(); actx && actx.close(); } catch (e) { } box.innerHTML = ''; box.classList.remove('rt'); }
  };
}
