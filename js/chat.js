import { state, save, userById } from './store.js';
import { esc, $, $$ } from './ui.js';
import { hydrateCanvases } from './art.js';

// Roblox-style chat dock: a friends list that opens small conversations. Replies are simulated.
const REPLIES = ['haha nice', 'want to join my server?', 'brb', 'gg!', 'did you see the new obby?', 'lol yes', 'omg same', 'just beat my best time', 'send me your shirt!', 'one sec, loading in', 'add me back later', 'that was close'];
let getters = null, open = false, with_ = null, dock = null;
const log = id => ((state.chats = state.chats || {})[id] = state.chats[id] || []);

function row(id) { const u = userById(id), m = log(id).slice(-1)[0]; return `<button class="crow" data-u="${id}"><span class="av"><canvas data-av="${id}" width="40" height="80"></canvas><em class="dot ${u.status === 'playing' ? 'play' : u.status === 'online' ? 'on' : ''}"></em></span><span><b>${esc(u.name)}</b><small>${m ? esc(m.text) : u.status === 'playing' ? 'Playing ' + esc(u.playing || '') : u.status}</small></span></button>`; }
function draw() {
  if (!dock) return;
  const fr = state.friends, online = fr.filter(id => userById(id).status !== 'offline').length;
  let h = `<button class="chat-h" data-toggle><b>Chat</b><span>${online} online</span></button>`;
  if (open) {
    if (with_) { const u = userById(with_); h += `<div class="chat-b conv"><div class="conv-h"><button data-back aria-label="Back">&larr;</button><b>${esc(u.name)}</b></div><div class="msgs" id="msgs">${log(with_).map(m => `<div class="msg ${m.me ? 'me' : ''}">${esc(m.text)}</div>`).join('') || '<p class="empty">Say hi to ' + esc(u.name) + '.</p>'}</div><form class="send" data-send><input class="in" maxlength="120" placeholder="Send a message" autocomplete="off"><button class="btn primary sm">Send</button></form></div>`; }
    else h += `<div class="chat-b">${fr.map(row).join('') || '<p class="empty">Add friends to chat with them.</p>'}</div>`;
  }
  dock.className = 'chat' + (open ? ' open' : ''); dock.innerHTML = h; hydrateCanvases(dock, getters);
  const m = $('#msgs', dock); if (m) m.scrollTop = 1e9;
}
function reply(id) {
  setTimeout(() => { if (!state.friends.includes(id)) return; log(id).push({ me: false, text: REPLIES[Math.floor(Math.random() * REPLIES.length)], t: Date.now() }); save(); draw(); }, 1100 + Math.random() * 1200);
}
export function initChat(g) {
  getters = g; dock = document.createElement('aside'); dock.id = 'chat'; document.body.appendChild(dock); draw();
  dock.addEventListener('click', e => {
    if (e.target.closest('[data-toggle]')) { open = !open; with_ = null; draw(); return; }
    if (e.target.closest('[data-back]')) { with_ = null; draw(); return; }
    const r = e.target.closest('[data-u]'); if (r) { with_ = r.dataset.u; draw(); const i = $('.send input', dock); i && i.focus(); }
  });
  dock.addEventListener('submit', e => { e.preventDefault(); const i = $('.send input', dock), t = i.value.trim(); if (!t) return; log(with_).push({ me: true, text: t, t: Date.now() }); save(); const id = with_; draw(); $('.send input', dock).focus(); reply(id); });
}
export const refreshChat = draw;
