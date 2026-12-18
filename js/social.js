// Roblox-style social layer for the in-game runtime: chat, emotes, other players, player list, nameplates.
import { USERS } from './store.js';

export const EMOTES = { wave: 'Wave', cheer: 'Cheer', dance: 'Dance', point: 'Point', sit: 'Sit' };
const EMOTE_KEYS = ['wave', 'cheer', 'dance', 'point', 'sit'];
const EMOTE_LEN = { wave: 2.4, cheer: 2.2, point: 2.2, dance: 1e9, sit: 1e9 };
export const emoteLen = n => EMOTE_LEN[n] || 2;

/** Poses an avatar rig for an emote. Returns {dy, spin} to add to the group. */
export function emotePose(av, name, t) {
  let dy = 0, spin = 0;
  av.armL.rotation.set(0, 0, 0); av.armR.rotation.set(0, 0, 0); av.legL.rotation.set(0, 0, 0); av.legR.rotation.set(0, 0, 0);
  if (name === 'wave') { av.armR.rotation.z = 2.5 + Math.sin(t * 12) * 0.35; }
  else if (name === 'cheer') { av.armR.rotation.z = 2.7; av.armL.rotation.z = -2.7; dy = Math.abs(Math.sin(t * 6)) * 0.45; }
  else if (name === 'dance') { const s = Math.sin(t * 8); av.armR.rotation.z = 1.9 + s * 0.6; av.armL.rotation.z = -1.9 + s * 0.6; av.legL.rotation.x = s * 0.6; av.legR.rotation.x = -s * 0.6; dy = Math.abs(s) * 0.25; spin = t * 3; }
  else if (name === 'point') { av.armR.rotation.x = -1.57; }
  else if (name === 'sit') { av.legL.rotation.x = av.legR.rotation.x = -1.5; av.armL.rotation.x = av.armR.rotation.x = -0.5; dy = -0.9; }
  return { dy, spin };
}

const BAD = /(fuck|shit|bitch|cunt|nigg|rape|nazi|porn|sex|dick|slut|whore)/gi;
const clean = s => s.replace(BAD, m => '#'.repeat(m.length));
const hue = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h} 70% 62%)`; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pick = a => a[Math.floor(Math.random() * a.length)];
const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

const IDLE = ['this one is tricky', 'anyone know where the checkpoint is?', 'lol', 'jump timing is everything', 'i keep falling at the same spot', 'nice map!', 'who wants to race', 'wheee', 'ok one more try', 'the coins are so shiny', 'try sprinting with shift', 'hello everyone', 'careful, lava', 'this is my favourite game', 'brb', 'use /e dance'];
const ON_EMOTE = { wave: ['hi!', 'hello :D', 'o/'], dance: ['nice moves', 'haha dance party', 'lets gooo'], cheer: ['woo!', 'yay!'], point: ['over there?', 'ooh what is that'], sit: ['good idea, rest up', 'chill time'] };
const ON_CHAT = ['haha', 'same', 'agreed', 'lol true', 'good luck!', 'you got this', 'what do you mean?', 'fair', 'nice'];
const ON_WIN = ['gg!', 'wow, fast!', 'gg well played', 'nice run'], ON_FALL = ['oof', 'ouch', 'so close'];

export function createSocial(o) {
  const { T, scene, box, camera, buildAvatar, myName } = o;
  const uis = [];
  // ---- bots (simulated players)
  const pool = USERS.slice().sort(() => Math.random() - .5).slice(0, 4);
  const goalCoins = () => Math.max(1, o.coinsTotal());
  const bots = pool.map((u, i) => {
    const av = buildAvatar(T, u.avatar); scene.add(av.group);
    const a = i / pool.length * Math.PI * 2 + 0.5;
    const b = { u, av, name: u.name, x: 0, y: 0, z: 0, hx: Math.cos(a) * 2.6, hz: Math.sin(a) * 2.6, tx: 0, tz: 0, face: a, wait: Math.random() * 3, emo: null, et: 0, coins: 0, falls: 0, col: hue(u.name), walk: 0, cd: 4 + Math.random() * 8 };
    b.tx = b.hx; b.tz = b.hz; b.tag = mk('div', 'rt-name', esc(u.name)); b.tag.style.setProperty('--c', b.col); box.appendChild(b.tag); return b;
  });
  const placeBots = () => { const s = o.spawn(); bots.forEach(b => { b.x = s.x + b.hx; b.z = s.z + b.hz; b.y = s.y; b.emo = null; }); };
  placeBots();

  // ---- UI: chat
  const chat = mk('div', 'rt-chat', `<div class="rt-chat-log" aria-live="polite"></div><form class="rt-chat-form"><input maxlength="120" placeholder="Press / to chat (try /e dance)" autocomplete="off" aria-label="Chat message"><button type="submit" class="rt-send" aria-label="Send">Send</button></form>`);
  const log = chat.querySelector('.rt-chat-log'), inp = chat.querySelector('input'), form = chat.querySelector('form');
  const line = (name, text, col, sys) => {
    const d = mk('div', 'rt-line' + (sys ? ' sys' : ''), sys ? esc(text) : `<b style="color:${col}">${esc(name)}</b> ${esc(text)}`);
    log.appendChild(d); while (log.children.length > 60) log.firstChild.remove(); log.scrollTop = 1e9;
    chat.classList.add('hot'); clearTimeout(line.t); line.t = setTimeout(() => chat.classList.remove('hot'), 7000);
  };
  const sys = t => line('', t, '', true);
  const botSay = (b, t) => { line(b.name, t, b.col); b.bubble = t; b.bt = 4; };
  const delayed = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); };
  const timers = [];

  // ---- UI: players list
  const list = mk('div', 'rt-plist', '');
  const listBtn = mk('button', 'rt-plbtn', 'Players <kbd>Tab</kbd>'); listBtn.type = 'button';
  let listOn = true; const setList = v => { listOn = v; list.style.display = v ? '' : 'none'; };
  listBtn.onclick = () => setList(!listOn);
  // ---- UI: emote menu
  const emo = mk('div', 'rt-emotes', EMOTE_KEYS.map((k, i) => `<button type="button" data-e="${k}"><kbd>${i + 1}</kbd>${EMOTES[k]}</button>`).join(''));
  emo.addEventListener('pointerdown', e => e.stopPropagation());
  emo.addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (b) doEmote(b.dataset.e); });
  // ---- nameplate for the player
  const myTag = mk('div', 'rt-name me', esc(myName)); myTag.style.setProperty('--c', '#fff');
  const bubble = mk('div', 'rt-bubble'); myTag.prepend(bubble); let myBub = 0;
  box.append(chat, list, listBtn, emo, myTag);
  [chat, list, listBtn, emo].forEach(el => el.addEventListener('pointerdown', e => e.stopPropagation()));

  function doEmote(name) { if (!EMOTES[name]) return false; o.playEmote(name); o.onEvent && o.onEvent('emote', name); reactEmote(name); return true; }
  function reactEmote(name) { if (Math.random() < .7) { const b = pick(bots); delayed(() => { botSay(b, pick(ON_EMOTE[name])); if (Math.random() < .5) { b.emo = name; b.et = 0; } }, 600 + Math.random() * 1200); } }
  function send(raw) {
    let t = raw.trim(); if (!t) return;
    const m = /^\/e(?:mote)?\s+(\w+)/i.exec(t);
    if (m) { if (!doEmote(m[1].toLowerCase())) sys('Unknown emote. Try: ' + Object.keys(EMOTES).join(', ')); return; }
    if (t === '/help' || t === '/?') { sys('Commands: /e wave, cheer, dance, point, sit. Tab toggles the player list. Shift sprints. R restarts.'); return; }
    if (t === '/clear') { log.innerHTML = ''; return; }
    t = clean(t); line(myName, t, '#ffffff'); bubble.textContent = t; myBub = 4.5; o.onEvent && o.onEvent('chat', t);
    if (Math.random() < .65) { const b = pick(bots); delayed(() => botSay(b, pick(ON_CHAT)), 900 + Math.random() * 1800); }
  }
  form.addEventListener('submit', e => { e.preventDefault(); send(inp.value); inp.value = ''; inp.blur(); });
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { inp.value = ''; inp.blur(); } });
  inp.addEventListener('focus', () => chat.classList.add('typing')); inp.addEventListener('blur', () => chat.classList.remove('typing'));
  const kd = e => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey) return;
    if (e.key === '/' || e.key === 'Enter') { e.preventDefault(); inp.focus(); if (e.key === '/') inp.value = ''; return; }
    if (e.code === 'Tab') { e.preventDefault(); setList(!listOn); return; }
    const i = '12345'.indexOf(e.key); if (i >= 0 && e.key.length === 1) doEmote(EMOTE_KEYS[i]);
  };
  addEventListener('keydown', kd);

  // ---- join messages
  sys('Welcome to ' + (o.game.title || 'the game') + '! Type /help for chat commands.');
  bots.forEach((b, i) => delayed(() => sys(b.name + ' joined the game.'), 700 + i * 900));

  const world = new T.Vector3(); let chatT = 6, scoreT = 0, listT = 0, tt = 0;
  const proj = (x, y, z, el, w, h, extra = 0) => {
    world.set(x, y, z).project(camera);
    if (world.z > 1 || world.z < -1 || Math.abs(world.x) > 1.2) { el.style.display = 'none'; return; }
    el.style.display = ''; el.style.transform = `translate(-50%,-100%) translate(${((world.x * .5 + .5) * w).toFixed(1)}px,${((-world.y * .5 + .5) * h - extra).toFixed(1)}px)`;
  };
  function drawList(me) {
    const rows = [{ n: myName, c: me.coins, f: me.falls, me: 1 }, ...bots.map(b => ({ n: b.name, c: b.coins, f: b.falls, col: b.col }))].sort((a, b) => b.c - a.c || a.f - b.f);
    const showCoins = o.coinsTotal() > 0;
    list.innerHTML = `<div class="rt-pl-h">Players <span>${rows.length}</span></div>` + rows.map(r => `<div class="rt-pl-r${r.me ? ' me' : ''}"><i style="background:${r.col || '#8be04e'}"></i><span class="n">${esc(r.n)}</span>${showCoins ? `<span class="c">${r.c}</span>` : ''}<span class="f">${r.f}</span></div>`).join('') + `<div class="rt-pl-k"><span>${showCoins ? 'Coins' : ''}</span><span>Falls</span></div>`;
  }
  return {
    placeBots, say: botSay, sys,
    onKill() { if (Math.random() < .35) { const b = pick(bots); delayed(() => botSay(b, pick(ON_FALL)), 700); } },
    onWin() { bots.slice(0, 2).forEach((b, i) => delayed(() => botSay(b, pick(ON_WIN)), 600 + i * 900)); },
    update(dt, me, sw, sh) {
      tt += dt; const ground = o.spawn();
      // bots wander
      bots.forEach(b => {
        if (b.emo) { b.et += dt; const r = emotePose(b.av, b.emo, b.et); b.av.group.position.set(b.x, b.y + r.dy, b.z); b.av.group.rotation.y = b.face + r.spin; if (b.et > Math.min(emoteLen(b.emo), 6)) b.emo = null; }
        else {
          b.wait -= dt; const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz);
          if (d > 0.15 && b.wait <= 0) { const s = Math.min(d, 2.6 * dt); b.x += dx / d * s; b.z += dz / d * s; b.face = Math.atan2(dx, dz); b.walk += dt * 9; const w = Math.sin(b.walk) * .7; b.av.legL.rotation.x = w; b.av.legR.rotation.x = -w; b.av.armL.rotation.x = -w * .8; b.av.armR.rotation.x = w * .8; }
          else { if (b.wait <= 0) { b.wait = 1.5 + Math.random() * 4; const a = Math.random() * 6.28, r = Math.random() * 3.2; b.tx = ground.x + Math.cos(a) * r; b.tz = ground.z + Math.sin(a) * r; if (Math.random() < .3) { b.emo = pick(['wave', 'dance', 'cheer']); b.et = 0; } } b.av.legL.rotation.set(0, 0, 0); b.av.legR.rotation.set(0, 0, 0); b.av.armL.rotation.set(0, 0, 0); b.av.armR.rotation.set(0, 0, 0); }
          b.av.group.position.set(b.x, b.y, b.z); b.av.group.rotation.y = b.face;
        }
        b.av.group.visible = true;
        if (b.bt > 0) b.bt -= dt; const bb = b.tag.firstChild && b.tag.querySelector('.rt-bubble');
        if (b.bubble && b.bt > 0) { if (!bb) { const e = mk('div', 'rt-bubble', esc(b.bubble)); b.tag.prepend(e); } } else if (bb) { bb.remove(); b.bubble = ''; }
        proj(b.x, b.y + 3.5, b.z, b.tag, sw, sh);
      });
      // bot stats creep up
      scoreT += dt; if (scoreT > 2.5) { scoreT = 0; const b = pick(bots), g = goalCoins(); if (Math.random() < .6 && b.coins < g) b.coins++; else if (Math.random() < .25) b.falls++; }
      // ambient chat
      chatT -= dt; if (chatT <= 0) { chatT = 7 + Math.random() * 10; botSay(pick(bots), pick(IDLE)); }
      // me
      proj(me.x, me.y + 3.6, me.z, myTag, sw, sh); if (myBub > 0) { myBub -= dt; if (myBub <= 0) bubble.textContent = ''; } bubble.style.display = bubble.textContent ? '' : 'none';
      listT -= dt; if (listT <= 0) { listT = .5; if (listOn) drawList(me); }
    },
    dispose() { removeEventListener('keydown', kd); timers.forEach(clearTimeout); bots.forEach(b => { scene.remove(b.av.group); b.tag.remove(); }); [chat, list, listBtn, emo, myTag].forEach(e => e.remove()); }
  };
}
