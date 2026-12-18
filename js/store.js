import { builtinGames, STARTER } from './games.js';
import { toast } from './ui.js';
const KEY = 'groblox.v1';
export const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const rngOf = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export const SKINS = ['#ffd6a5', '#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#5e3a1e', '#9ad7ff', '#b8f2a0'];
export const HAIRS = ['#3a2a1f', '#111111', '#8b5a2b', '#d9a441', '#c1440e', '#e8e8e8', '#2d6cdf', '#e83e8c'];
export const SHIRTC = ['#ff8a3d', '#ef476f', '#06d6a0', '#ffd166', '#5fb8ff', '#a78bfa', '#ffffff', '#2b2b2b'];
export const PANTSC = ['#2f5fb3', '#1b1b1b', '#6b4f2a', '#3b7a57', '#7a3b6e', '#d9d9d9', '#c1440e', '#33415c'];
export const FACES = ['smile', 'cool', 'wink', 'wow'];
export const GENRES = ['Obby', 'Collect', 'Survival', 'Creative', 'Other'];
export const PIXPAL = ['#14201c', '#ffffff', '#ff4d6d', '#ff8a3d', '#ffd23f', '#8be04e', '#06d6a0', '#5fb8ff', '#2d6cdf', '#a78bfa', '#e83e8c', '#8a5a3b', '#9aa5a0', '#ffd6a5'];

// ---------- pixel art helpers ----------
const A = (rows, pal) => rows.join('').split('').map(c => pal[c] || null);
const G = (n, f) => { const o = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) o.push(f(x, y) || null); return o; };
const R = '.'.repeat(12);

export const ITEMS = [
  { id: 's_heart', type: 'shirt', name: 'Heart Tee', price: 0, creator: 'official', px: A(['............', '..rr....rr..', '.rrrr..rrrr.', '.rrrrrrrrrr.', '.rrrrrrrrrr.', '..rrrrrrrr..', '...rrrrrr...', '....rrrr....', '.....rr.....', R, R, R], { r: '#ff4d6d' }) },
  { id: 's_bolt', type: 'shirt', name: 'Lightning Tee', price: 25, creator: 'official', px: A(['......yyyy..', '.....yyyy...', '....yyyy....', '...yyyyyyy..', '.....yyyy...', '....yyyy....', '...yyyy.....', '..yyyy......', '..yyy.......', '..yy........', R, R], { y: '#ffd23f' }) },
  { id: 's_race', type: 'shirt', name: 'Racing Stripes', price: 40, creator: 'official', px: G(12, (x) => (x === 3 || x === 4 || x === 7 || x === 8) ? '#ffffff' : '#ef476f') },
  { id: 's_check', type: 'shirt', name: 'Checker Tee', price: 30, creator: 'official', px: G(12, (x, y) => ((x >> 1) + (y >> 1)) % 2 ? '#14201c' : '#ffffff') },
  { id: 's_cosmos', type: 'shirt', name: 'Cosmos Tee', price: 60, creator: 'official', px: G(12, (x, y) => ((x * 7 + y * 13) % 11 === 0) ? '#ffffff' : ((x * 5 + y * 3) % 17 === 0 ? '#ffd23f' : '#1d2b64')) },
  { id: 'a_crown', type: 'accessory', name: 'Golden Crown', price: 120, creator: 'official', px: A(['........', '........', '........', 'y..yy..y', 'yy.yy.yy', 'yyyyyyyy', 'yryyyyry', 'yyyyyyyy'], { y: '#ffd23f', r: '#ef476f' }) },
  { id: 'a_cat', type: 'accessory', name: 'Cat Ears', price: 45, creator: 'official', px: A(['........', '........', '........', '........', 'k......k', 'kk....kk', 'kpk..kpk', 'kkkkkkkk'], { k: '#3a3a3a', p: '#ff9fb2' }) },
  { id: 'a_wiz', type: 'accessory', name: 'Wizard Hat', price: 80, creator: 'official', px: A(['........', '...vv...', '..vvvv..', '..vyvv..', '.vvvvvv.', '.vvvvvv.', 'vvvvvvvv', 'vvvvvvvv'], { v: '#4b3fb5', y: '#ffd23f' }) },
  { id: 'a_prop', type: 'accessory', name: 'Propeller Cap', price: 0, creator: 'official', px: A(['........', 'yyyyyyyy', '...kk...', '..rrrr..', '.rrrrrr.', 'rrrrrrrr', 'rrrrrrrr', 'rrrrrrrr'], { y: '#ffd23f', k: '#14201c', r: '#ef476f' }) },
  { id: 'a_halo', type: 'accessory', name: 'Halo', price: 35, creator: 'official', px: A(['........', '........', '........', '........', '..yyyy..', '.y....y.', '..yyyy..', '........'], { y: '#ffe680' }) },
  { id: 'a_pizza', type: 'accessory', name: 'Pizza Slice Hat', price: 55, creator: 'u3', ugc: true, px: A(['........', '........', '........', '...yy...', '..yryy..', '..yyyy..', '.yyyryy.', 'cccccccc'], { y: '#ffd23f', r: '#ef476f', c: '#d9a441' }) },
  { id: 'a_bunny', type: 'accessory', name: 'Bunny Ears', price: 50, creator: 'u1', ugc: true, px: A(['.ww..ww.', '.wp..pw.', '.wp..pw.', '.wp..pw.', '.ww..ww.', '.ww..ww.', '..wwww..', '........'], { w: '#ffffff', p: '#ff9fb2' }) },
  { id: 'a_sprout', type: 'accessory', name: 'Leaf Sprout', price: 20, creator: 'u9', ugc: true, px: A(['........', '..gg.gg.', '.gggggg.', '..gggg..', '...bb...', '...bb...', '........', '........'], { g: '#58d983', b: '#8a5a3b' }).map((c, i) => c) },
  { id: 's_rainbow', type: 'shirt', name: 'Rainbow Tee', price: 45, creator: 'u1', ugc: true, px: G(12, (x, y) => ['#ef476f', '#ff8a3d', '#ffd23f', '#06d6a0', '#5fb8ff', '#a78bfa'][Math.floor(y / 2)]) },
  { id: 's_ghost', type: 'shirt', name: 'Pixel Ghost Tee', price: 35, creator: 'u9', ugc: true, px: A(['............', '...wwwwww...', '..wwwwwwww..', '..wkwwwwkw..', '..wwwwwwww..', '..wwwkkwww..', '..wwwwwwww..', '..wwwwwwww..', '..ww.ww.ww..', R, R, R], { w: '#ffffff', k: '#14201c' }) }
];
export const itemSize = it => it.type === 'shirt' ? 12 : 8;

// ---------- people ----------
const NAMES = ['Pixelfox', 'MossyMango', 'BlockBard', 'TurboToast', 'NimbleNova', 'CrumbCake', 'GlitchGoat', 'SirJumpsALot', 'QuillQuokka', 'ZestyZed', 'HoloHedgehog', 'RustyRocket'];
const BIOS = ['Obby speedrunner. Cubeway in under two minutes.', 'I paint tiny hats.', 'Building worlds one block at a time.', 'Coin collector since day one.', 'Scripter. Ask me about onTick.', 'Here for the checkpoints.'];
function rndAvatar(seed) { const r = rngOf(seed * 7919 + 13), p = a => a[Math.floor(r() * a.length)]; return { skin: p(SKINS.slice(0, 6)), hair: p(HAIRS), shirt: p(SHIRTC), pants: p(PANTSC), face: p(FACES), shirtItem: r() < .4 ? p(ITEMS.filter(i => i.type === 'shirt')).id : null, accItem: r() < .5 ? p(ITEMS.filter(i => i.type === 'accessory')).id : null }; }
export const USERS = NAMES.map((n, i) => ({ id: 'u' + i, name: n, bio: BIOS[i % BIOS.length], avatar: rndAvatar(i + 3), status: ['online', 'offline', 'playing', 'online', 'offline', 'playing'][i % 6], playing: ['Cubeway Obby', 'Rising Tide', 'Coin Cove'][i % 3], joined: 1690000000000 + i * 9e9 }));
export const OFFICIAL = { id: 'official', name: 'Groblox', bio: 'The official Groblox account.', avatar: { skin: '#b8f2a0', hair: '#14201c', shirt: '#8be04e', pants: '#14201c', face: 'smile', shirtItem: null, accItem: 'a_crown' }, status: 'online', joined: 1680000000000 };

const SEED_GROUPS = () => [
  { id: 'grp1', name: 'Obby Olympians', desc: 'Speedrun leaderboards, weekly obby challenges and tips for clutch jumps.', color: '#ff8a3d', owner: 'u0', extra: 1840, shout: 'Weekly challenge: beat Cubeway Obby with under 5 falls!', members: [{ uid: 'u0', role: 'Owner' }, { uid: 'u2', role: 'Admin' }, { uid: 'u7', role: 'Member' }, { uid: 'u3', role: 'Member' }], posts: [{ id: 'w1', uid: 'u2', text: 'New personal best on Sky Hop. Moving platforms are evil.', t: 1766000000000 }, { id: 'w2', uid: 'u7', text: 'Anyone want to race Neon Steps tonight?', t: 1766050000000 }] },
  { id: 'grp2', name: 'Pixel Painters Guild', desc: 'A home for UGC creators. Share shirt and hat designs, get feedback, and trade palette tricks.', color: '#a78bfa', owner: 'u1', extra: 920, shout: 'Theme of the month: tiny animals.', members: [{ uid: 'u1', role: 'Owner' }, { uid: 'u3', role: 'Admin' }, { uid: 'u9', role: 'Member' }], posts: [{ id: 'w3', uid: 'u9', text: 'Pixel ghost tee is live in the catalog!', t: 1766010000000 }] },
  { id: 'grp3', name: 'Studio Scripters', desc: 'Learn to script in Groblox Studio. Share snippets, ask questions, show off your games.', color: '#06d6a0', owner: 'u4', extra: 640, shout: 'Tip: game.every(5, fn) is great for timed events.', members: [{ uid: 'u4', role: 'Owner' }, { uid: 'u6', role: 'Admin' }, { uid: 'u8', role: 'Member' }], posts: [{ id: 'w4', uid: 'u8', text: 'Made a disco floor with world.spawn and a timer. Share yours!', t: 1766020000000 }] },
  { id: 'grp4', name: 'Cozy Builders Club', desc: 'Calm builds, tiny islands and good vibes only.', color: '#5fb8ff', owner: 'u5', extra: 310, shout: '', members: [{ uid: 'u5', role: 'Owner' }, { uid: 'u10', role: 'Member' }], posts: [] }
];

// ---------- state ----------
const fresh = () => ({
  v: 1, grobits: 500, lastDaily: '', lastSim: Date.now(), earned: 0,
  me: { name: 'Guest' + (1000 + Math.floor(Math.random() * 9000)), bio: '', joined: Date.now(), avatar: { skin: '#ffd6a5', hair: '#3a2a1f', shirt: '#ff8a3d', pants: '#2f5fb3', face: 'smile', shirtItem: 's_heart', accItem: 'a_prop' } },
  owned: ['s_heart', 'a_prop'], ugc: [], projects: [], published: [], groups: SEED_GROUPS(),
  friends: ['u0', 'u3'], requests: ['u5', 'u7'], sent: [], likes: {}, visits: {}, best: {}, tutorial: false
});
export let state = (() => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return { ...fresh(), ...s }; } catch (e) { } return fresh(); })();
const base = fresh();
state = {
  ...base,
  ...state,
  me: { ...base.me, ...(state.me || {}), avatar: { ...base.me.avatar, ...((state.me && state.me.avatar) || {}) } },
  stats: {
    coins: (state.stats && state.stats.coins) || 0,
    chats: (state.stats && state.stats.chats) || 0,
    wins: (state.stats && state.stats.wins) || 0,
    clean: (state.stats && state.stats.clean) || 0,
    sprint: (state.stats && state.stats.sprint) || 0,
    emotes: { ...((state.stats && state.stats.emotes) || {}) }
  },
  badges: { ...(state.badges || {}) },
  likes: { ...(state.likes || {}) },
  visits: { ...(state.visits || {}) },
  best: { ...(state.best || {}) },
  groups: Array.isArray(state.groups) ? state.groups : base.groups,
  projects: Array.isArray(state.projects) ? state.projects : [],
  published: Array.isArray(state.published) ? state.published : [],
  ugc: Array.isArray(state.ugc) ? state.ugc : [],
  owned: Array.isArray(state.owned) ? state.owned : base.owned,
  friends: Array.isArray(state.friends) ? state.friends : base.friends,
  requests: Array.isArray(state.requests) ? state.requests : base.requests,
  sent: Array.isArray(state.sent) ? state.sent : []
};
delete state.avatar;
let tm = 0;
export function save() { clearTimeout(tm); tm = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { document.dispatchEvent(new CustomEvent('groblox:storage-error', { detail: String(e && e.message || e) })); } }, 150); }
export function resetAll() { try { localStorage.removeItem(KEY); } catch (e) { } location.hash = '#/home'; location.reload(); }

// ---------- lookups ----------
export const userById = id => id === 'me' ? { id: 'me', name: state.me.name, bio: state.me.bio, avatar: state.me.avatar, status: 'online', joined: state.me.joined } : id === 'official' ? OFFICIAL : USERS.find(u => u.id === id) || { id, name: 'Unknown', bio: '', avatar: rndAvatar(1), status: 'offline', joined: 0 };
export const allItems = () => [...ITEMS, ...state.ugc];
export const itemById = id => allItems().find(i => i.id === id);
export const allGames = () => [...builtinGames(), ...state.published];
export const gameById = id => allGames().find(g => g.id === id);
export const gameVisits = g => (g.visits || 0) + (state.visits[g.id] || 0);
export const gameLikePct = g => { const mine = state.likes[g.id] || 0, l = (g.likes || 0) + (mine > 0 ? 1 : 0), d = (g.dislikes || 0) + (mine < 0 ? 1 : 0); return l + d ? Math.round(l * 100 / (l + d)) : 0; };
export const group = id => state.groups.find(g => g.id === id);
export const myRole = g => (g.members.find(m => m.uid === 'me') || {}).role || null;
export const memberCount = g => g.members.length + (g.extra || 0);
export const nameOk = s => !/(fuck|shit|bitch|cunt|nigg|rape|nazi|porn|sex)/i.test(s) && s.trim().length >= 2;
export const uidGen = p => p + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);

// ---------- actions ----------
export function spend(n) { if (state.grobits < n) return false; state.grobits -= n; save(); return true; }
export function earn(n) { state.grobits += n; save(); }
export function buyItem(id) { const it = itemById(id); if (!it || state.owned.includes(id)) return 'owned'; if (!spend(it.price)) return 'poor'; state.owned.push(id); save(); return 'ok'; }
export function wear(id) { const it = itemById(id); if (!it || !state.owned.includes(id)) return; const a = state.me.avatar; if (it.type === 'shirt') a.shirtItem = a.shirtItem === id ? null : id; else a.accItem = a.accItem === id ? null : id; save(); }
// ---------- badges & stats ----------
export const BADGES = [
  { id: 'first', name: 'First Steps', desc: 'Play your first game', color: '#5fb8ff', ok: s => Object.keys(s.visits).length >= 1 },
  { id: 'explorer', name: 'Explorer', desc: 'Play 3 different games', color: '#06d6a0', ok: s => Object.keys(s.visits).length >= 3 },
  { id: 'winner', name: 'Finisher', desc: 'Reach the goal of a game', color: '#ffc83d', ok: s => s.stats.wins >= 1 },
  { id: 'champ', name: 'Champion', desc: 'Win 5 games', color: '#ff7a2f', ok: s => s.stats.wins >= 5 },
  { id: 'clean', name: 'Flawless', desc: 'Win a game without falling', color: '#a78bfa', ok: s => s.stats.clean >= 1 },
  { id: 'coin10', name: 'Pocket Change', desc: 'Collect 10 coins', color: '#ffd23f', ok: s => s.stats.coins >= 10 },
  { id: 'coin100', name: 'Coin Hoarder', desc: 'Collect 100 coins', color: '#e5a600', ok: s => s.stats.coins >= 100 },
  { id: 'chatty', name: 'Chatterbox', desc: 'Send 5 chat messages in games', color: '#ef476f', ok: s => s.stats.chats >= 5 },
  { id: 'wave', name: 'Friendly', desc: 'Wave at other players', color: '#8be04e', ok: s => s.stats.emotes.wave },
  { id: 'dance', name: 'Dance Machine', desc: 'Bust out a dance', color: '#e83e8c', ok: s => s.stats.emotes.dance },
  { id: 'sprint', name: 'Speedster', desc: 'Sprint for 30 seconds in total', color: '#2d6cdf', ok: s => s.stats.sprint >= 30 },
  { id: 'creator', name: 'Creator', desc: 'Publish a game you made', color: '#3fbf6a', ok: s => s.published.length >= 1 },
  { id: 'saver', name: 'Saver', desc: 'Hold 1,000 Grobits', color: '#8d5524', ok: s => s.grobits >= 1000 }
];
const stats0 = () => ({ coins: 0, chats: 0, wins: 0, clean: 0, sprint: 0, emotes: {} });
export function checkBadges() {
  state.stats = { ...stats0(), ...(state.stats || {}) }; state.badges = state.badges || {}; const got = [];
  BADGES.forEach(b => { if (!state.badges[b.id] && b.ok(state)) { state.badges[b.id] = Date.now(); state.grobits += 25; got.push(b); } });
  if (got.length) { save(); got.forEach(b => toast(`Badge unlocked: ${b.name} (+25 G$)`, 'good')); document.dispatchEvent(new CustomEvent('groblox:balance')); }
  return got;
}
export function track(type, d) {
  state.stats = { ...stats0(), ...(state.stats || {}) }; const s = state.stats;
  if (type === 'coin') s.coins++; else if (type === 'chat') s.chats++; else if (type === 'sprint') s.sprint++;
  else if (type === 'emote') s.emotes[d] = (s.emotes[d] || 0) + 1; else if (type === 'win') { s.wins++; if (!d.falls) s.clean++; }
  save(); return checkBadges();
}
export function daily() { const d = new Date().toDateString(); if (state.lastDaily === d) return false; state.lastDaily = d; earn(50); return true; }
export function joinGroup(id) { const g = group(id); if (g && !myRole(g)) { g.members.push({ uid: 'me', role: 'Member' }); save(); } }
export function leaveGroup(id) { const g = group(id); if (g && myRole(g) && myRole(g) !== 'Owner') { g.members = g.members.filter(m => m.uid !== 'me'); save(); } }
export function createGroup(name, desc, color) { if (!spend(100)) return null; const g = { id: uidGen('grp'), name, desc, color, owner: 'me', extra: 0, shout: '', members: [{ uid: 'me', role: 'Owner' }], posts: [] }; state.groups.push(g); save(); return g; }
export function simulateSales() {
  const now = Date.now(), mins = (now - state.lastSim) / 60000; state.lastSim = now; let total = 0, sales = 0;
  for (const it of state.ugc) { it.acc = (it.acc || 0) + Math.min(mins, 600) / 5 * (0.25 + (hash(it.id) % 100) / 110); const n = Math.floor(it.acc); if (n > 0) { it.acc -= n; it.sold = (it.sold || 0) + n; const e = n * Math.floor(it.price * 0.7); total += e; sales += n; } }
  if (total) { state.grobits += total; state.earned += total; } save(); return { total, sales };
}
export function newProject(name) { const t = STARTER(); const p = { id: uidGen('prj'), name: name || 'My First Game', parts: t.parts, script: t.script, settings: t.settings, updated: Date.now(), publishedId: null }; state.projects.unshift(p); save(); return p; }
export function projectById(id) { return state.projects.find(p => p.id === id); }
