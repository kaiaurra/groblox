import * as S from './store.js';
import { state, userById, itemById, allItems, allGames, gameById, gameVisits, gameLikePct, group, myRole, memberCount, USERS, SKINS, HAIRS, SHIRTC, PANTSC, FACES, GENRES } from './store.js';
import { esc, num, ago, toast, modal, confirmBox, $, $$ } from './ui.js';
import { launch } from './play.js';
import { drawAvatar, drawItem, LOGO_MARK } from './art.js';

export const IC = {
  up: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M2 10h4v12H2zM8 22V10l4-8c1.7 0 3 1.3 3 3v4h5.3c1.2 0 2.1 1.1 1.9 2.3l-1.5 8.5c-.2 1-1 1.7-2 1.7z"/></svg>',
  down: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M22 14h-4V2h4zM16 2v12l-4 8c-1.7 0-3-1.3-3-3v-4H3.7c-1.2 0-2.1-1.1-1.9-2.3l1.5-8.5c.2-1 1-1.7 2-1.7z"/></svg>',
  user: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-5 0-9 2.5-9 6v2h18v-2c0-3.5-4-6-9-6z"/></svg>',
  star: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 2l3 6.9 7.5.7-5.7 5 1.7 7.4L12 18.1 5.5 22l1.7-7.4-5.7-5 7.5-.7z"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="currentColor" d="M6 3l15 9-15 9z"/></svg>'
};
// Roblox-style live "playing now" count: drifts slowly through the day, never random on re-render.
export const playing = g => { const base = Math.max(2, Math.round(gameVisits(g) / 380)), t = Date.now() / 3.6e6, w = 0.78 + 0.22 * Math.sin(t * 2 + S.hash(g.id) % 7) + 0.08 * Math.sin(t * 11 + S.hash(g.id) % 5); return Math.max(1, Math.round(base * w)); };
export const creatorName = c => c === 'me' ? state.me.name : userById(c).name;
const gcard = g => `<a class="gcard" href="#/game/${g.id}"><canvas data-thumb="${g.id}" width="320" height="200"></canvas><div class="gc-b"><b>${esc(g.title)}</b><span class="gm"><i class="up">${IC.up}${gameLikePct(g)}%</i><i class="pl">${IC.user}${num(playing(g))}</i></span><small>by ${esc(creatorName(g.creator))}${g.official ? ' <em class="tag">Official</em>' : ''}</small></div></a>`;
const icard = it => { const own = state.owned.includes(it.id), a = state.me.avatar, on = a.shirtItem === it.id || a.accItem === it.id; return `<div class="icard"><a class="ic-art" href="#/item/${it.id}"><canvas data-item="${it.id}" width="200" height="170"></canvas></a><div class="ic-b"><b>${esc(it.name)}</b><small>by ${esc(creatorName(it.creator))}${it.ugc || it.creator === 'me' ? ' <em class="tag ugc">UGC</em>' : ''}</small><div class="ic-r"><span class="price">${it.price ? it.price + ' G$' : 'Free'}</span>${own ? `<button class="btn sm ${on ? 'ghost' : 'primary'}" data-act="wear" data-id="${it.id}">${on ? 'Remove' : 'Wear'}</button>` : `<button class="btn sm primary" data-act="buy" data-id="${it.id}">Get</button>`}</div></div></div>`; };
const head = (t, sub, right = '') => `<div class="ph"><div><h1>${t}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}</div>${right}</div>`;
const row = (title, inner, more = '') => `<section class="rowx"><div class="rowx-h"><h2>${title}</h2>${more}</div><div class="hscroll">${inner}</div></section>`;
const userChip = (id, extra = '') => { const u = userById(id); return `<a class="uchip" href="#/profile/${id}"><canvas data-av="${id}" width="40" height="80"></canvas><span><b>${esc(u.name)}</b><small>${extra || (u.status === 'playing' ? 'Playing ' + esc(u.playing || '') : u.status)}</small></span></a>`; };

// ---------- HOME ----------
export function home() {
  const gs = allGames().sort((a, b) => gameVisits(b) - gameVisits(a));
  const played = gs.filter(g => state.visits[g.id]).sort((a, b) => state.visits[b.id] - state.visits[a.id]);
  const fr = state.friends.map(id => userById(id));
  const newest = [...state.ugc.slice().reverse(), ...allItems().filter(i => i.ugc)].slice(0, 8);
  const dailyDone = state.lastDaily === new Date().toDateString();
  const rec = gs.slice().sort((a, b) => (S.hash(b.id + state.me.name) % 100) - (S.hash(a.id + state.me.name) % 100));
  const bub = u => `<a class="fbub" href="#/profile/${u.id}"><span class="av"><canvas data-av="${u.id}" width="40" height="80"></canvas><em class="dot ${u.status === 'playing' ? 'play' : u.status === 'online' ? 'on' : ''}"></em></span><b>${esc(u.name)}</b><small>${u.status === 'playing' ? esc(u.playing || 'Playing') : u.status === 'online' ? 'Online' : 'Offline'}</small></a>`;
  return `<div class="hello"><span class="av big"><canvas data-av="me" width="100" height="200"></canvas></span><div class="hello-copy"><h1>Hello, ${esc(state.me.name)}</h1><p>Pick up where you left off.</p></div><button class="btn ${dailyDone ? 'ghost' : 'gold'}" data-act="daily" ${dailyDone ? 'disabled' : ''}>${dailyDone ? 'Daily reward claimed' : 'Claim 50 G$ daily reward'}</button></div>
  <section class="studio-launch"><div><span class="eyebrow">Create something new</span><h2>Make your own game</h2><p>Build with colorful blocks in Studio Lite, or open Studio for code, advanced tools, and OBJ models.</p></div><div class="btns"><button class="btn primary" data-act="newproj-lite">Start in Studio Lite</button><button class="btn" data-act="newproj">Open Studio</button><a class="btn ghost" href="#/create">Your projects</a></div></section>
  <section class="rowx"><div class="rowx-h"><h2>Friends (${fr.length})</h2><a href="#/friends">See all</a></div><div class="hscroll fbubs"><a class="fbub add" href="#/friends"><span class="av plus">+</span><b>Add friends</b></a>${fr.map(bub).join('')}</div></section>
  ${played.length ? row('Continue', played.slice(0, 8).map(gcard).join('')) : ''}
  ${row('Recommended for you', rec.slice(0, 8).map(gcard).join(''), '<a href="#/discover">See all</a>')}
  ${row('Popular right now', gs.slice(0, 8).map(gcard).join(''), '<a href="#/discover">See all</a>')}
  ${row('Made by players', allGames().filter(g => !g.official).slice(0, 8).map(gcard).join(''))}
  ${row('Fresh UGC in the catalog', newest.map(icard).join(''), '<a href="#/catalog">Browse catalog</a>')}`;
}

// ---------- DISCOVER ----------
export const disc = { q: '', genre: 'All', sort: 'pop' };
export function discList() {
  let gs = allGames().filter(g => (disc.genre === 'All' || g.genre === disc.genre) && (!disc.q || (g.title + ' ' + creatorName(g.creator) + ' ' + (g.desc || '')).toLowerCase().includes(disc.q.toLowerCase())));
  gs.sort((a, b) => disc.sort === 'new' ? b.created - a.created : disc.sort === 'top' ? gameLikePct(b) - gameLikePct(a) : gameVisits(b) - gameVisits(a));
  return gs.length ? gs.map(gcard).join('') : '<p class="empty">No games match. Try another search or genre.</p>';
}
export function discover() {
  return head('Discover', 'Games made by Groblox and by players like you.') + `<div class="filters"><input id="dq" class="in" placeholder="Search games or creators" value="${esc(disc.q)}"><div class="chips">${['All', ...GENRES].map(g => `<button class="chip ${disc.genre === g ? 'on' : ''}" data-act="genre" data-id="${g}">${g}</button>`).join('')}</div><select id="dsort" class="in"><option value="pop" ${disc.sort === 'pop' ? 'selected' : ''}>Most played</option><option value="top" ${disc.sort === 'top' ? 'selected' : ''}>Top rated</option><option value="new" ${disc.sort === 'new' ? 'selected' : ''}>Newest</option></select></div><div class="grid g-games" id="dlist">${discList()}</div>`;
}

// ---------- GAME ----------
export const gptab = { t: 'about', id: '' };
const servers = g => { const max = 12, r = S.rngOf(S.hash(g.id + Math.floor(Date.now() / 6e5))); return Array.from({ length: 6 }, (_, i) => { const n = Math.max(1, Math.round(max * (0.25 + r() * 0.75))); return { n, max, ping: 28 + Math.floor(r() * 90), id: S.hash(g.id + i).toString(16).slice(0, 6) }; }); };
export function gamePage(id) {
  const g = gameById(id); if (!g) return head('Game not found', '') + '<a class="btn" href="#/discover">Back to Discover</a>';
  if (gptab.id !== id) { gptab.id = id; gptab.t = 'about'; }
  const mine = g.creator === 'me', lk = state.likes[g.id] || 0, grp = g.groupId && group(g.groupId);
  state.favs = state.favs || {}; const fav = !!state.favs[g.id];
  const up = Math.round((g.likes || 0) + (lk > 0 ? 1 : 0) + gameVisits(g) * 0.02), dn = Math.round((g.dislikes || 0) + (lk < 0 ? 1 : 0) + gameVisits(g) * 0.002);
  const tab = (k, l) => `<button class="gtab ${gptab.t === k ? 'on' : ''}" data-act="gptab" data-id="${k}">${l}</button>`;
  let body = '';
  if (gptab.t === 'about') body = `<h3>Description</h3><p>${esc(g.desc || 'No description yet.')}</p><h3>Game stats</h3><div class="sgrid"><div><small>Active</small><b>${num(playing(g))}</b></div><div><small>Favorites</small><b>${num(Math.round(gameVisits(g) * 0.011) + (fav ? 1 : 0))}</b></div><div><small>Visits</small><b>${num(gameVisits(g))}</b></div><div><small>Created</small><b>${new Date(g.created).toLocaleDateString()}</b></div><div><small>Updated</small><b>${ago(g.created)}</b></div><div><small>Max players</small><b>12</b></div><div><small>Genre</small><b>${esc(g.genre)}</b></div><div><small>Your best</small><b>${state.best[g.id] != null ? state.best[g.id].toFixed(2) + 's' : '--'}</b></div></div><p class="muted">${g.parts.length} parts${g.script && g.script.trim() ? ' &middot; scripted in Groblox Studio' : ''}</p>`;
  if (gptab.t === 'store') { let its = allItems().filter(i => i.creator === g.creator).slice(0, 6); const own = its.length; if (!own) its = allItems().slice(0, 6); body = `<h3>${own ? 'Gear from this creator' : 'Popular gear'}</h3>` + (its.length ? `<div class="grid g-items">${its.map(icard).join('')}</div>` : '<p class="empty">This creator has no items yet.</p>'); }
  if (gptab.t === 'servers') body = `<h3>Servers</h3><p class="muted">Servers are simulated. Joining any of them starts the game.</p><div class="list">${servers(g).map((s, i) => `<div class="srv"><div><b>Server ${i + 1}</b><small>${s.n} of ${s.max} people max &middot; ${s.ping} ms &middot; id ${s.id}</small><div class="bar"><i style="width:${s.n / s.max * 100}%"></i></div></div><button class="btn sm primary" data-act="play" data-id="${g.id}">Join</button></div>`).join('')}</div>`;
  return `<div class="gp"><canvas class="gp-thumb" data-thumb="${g.id}" width="640" height="400"></canvas><div class="gp-i"><h1>${esc(g.title)}</h1><p class="by">By <a href="#/profile/${g.creator}">${esc(creatorName(g.creator))}</a>${grp ? ` in <a href="#/group/${grp.id}">${esc(grp.name)}</a>` : ''}${g.official ? ' <em class="tag">Official</em>' : ''}</p><p class="age">Maturity: <b>All ages</b> &middot; ${esc(g.genre)}</p>
  <div class="playrow"><button class="btn playbig" data-act="play" data-id="${g.id}">${IC.play}</button><button class="btn sq ${fav ? 'on' : ''}" data-act="fav" data-id="${g.id}" title="Favorite" aria-label="Favorite">${IC.star}</button></div>
  <div class="votes"><button class="vote ${lk > 0 ? 'on' : ''}" data-act="like" data-id="${g.id}" data-v="1" aria-label="Like">${IC.up}<b>${num(up)}</b></button><div class="vbar"><i style="width:${gameLikePct(g)}%"></i></div><button class="vote dn ${lk < 0 ? 'on' : ''}" data-act="like" data-id="${g.id}" data-v="-1" aria-label="Dislike">${IC.down}<b>${num(dn)}</b></button></div>
  <div class="btns"><button class="btn ghost sm" data-act="remix" data-id="${g.id}">Remix in Studio</button>${mine ? `<button class="btn ghost sm danger" data-act="unpublish" data-id="${g.id}">Unpublish</button>` : ''}</div></div></div>
  <div class="gtabs">${tab('about', 'About')}${tab('store', 'Store')}${tab('servers', 'Servers')}</div><div class="gbody">${body}</div>`;
}

// ---------- AVATAR ----------
const sw = (list, cur, key) => list.map(c => `<button class="sw ${c === cur ? 'on' : ''}" style="background:${c}" data-act="av" data-k="${key}" data-v="${c}" aria-label="${key} ${c}"></button>`).join('') + `<label class="sw custom" title="Custom colour"><input type="color" data-act="avc" data-k="${key}" value="${cur}"></label>`;
export function avatar() {
  const a = state.me.avatar, owned = allItems().filter(i => state.owned.includes(i.id));
  const sec = (t, inner) => `<div class="asec"><h3>${t}</h3><div class="sws">${inner}</div></div>`;
  return head('Avatar', 'Mix colours, pick a face and wear anything you own.', '<button class="btn" data-act="randav">Randomise</button>') + `<div class="av-wrap"><div class="av-stage"><canvas data-av="me" width="220" height="440"></canvas></div><div class="av-ctl">${sec('Skin', sw(SKINS, a.skin, 'skin'))}${sec('Hair', sw(HAIRS, a.hair, 'hair'))}${sec('Shirt colour', sw(SHIRTC, a.shirt, 'shirt'))}${sec('Pants', sw(PANTSC, a.pants, 'pants'))}${sec('Face', FACES.map(f => `<button class="chip ${a.face === f ? 'on' : ''}" data-act="av" data-k="face" data-v="${f}">${f}</button>`).join(''))}
  <h3>Wearing</h3><div class="grid g-items">${owned.length ? owned.map(icard).join('') : ''}</div><p class="muted">Want more? <a href="#/catalog">Visit the catalog</a> or <a href="#/create">make your own UGC</a>.</p></div></div>`;
}

// ---------- CATALOG ----------
export const cat = { q: '', type: 'all', sort: 'pop' };
export function catList() {
  let it = allItems().filter(i => (cat.type === 'all' || (cat.type === 'ugc' ? (i.ugc || i.creator === 'me') : i.type === cat.type)) && (!cat.q || (i.name + creatorName(i.creator)).toLowerCase().includes(cat.q.toLowerCase())));
  it.sort((a, b) => cat.sort === 'low' ? a.price - b.price : cat.sort === 'high' ? b.price - a.price : S.hash(b.id) % 97 - S.hash(a.id) % 97);
  return it.length ? it.map(icard).join('') : '<p class="empty">Nothing found.</p>';
}
export function catalog() {
  const tabs = [['all', 'All'], ['shirt', 'Shirts'], ['accessory', 'Accessories'], ['ugc', 'UGC only']];
  return head('Catalog', 'Official gear plus <b>UGC</b> (user-generated content): items designed and sold by players.', '<a class="btn primary" href="#/create/items">Make your own</a>') + `<div class="filters"><input id="cq" class="in" placeholder="Search items" value="${esc(cat.q)}"><div class="chips">${tabs.map(([k, l]) => `<button class="chip ${cat.type === k ? 'on' : ''}" data-act="cattype" data-id="${k}">${l}</button>`).join('')}</div><select id="csort" class="in"><option value="pop" ${cat.sort === 'pop' ? 'selected' : ''}>Relevance</option><option value="low" ${cat.sort === 'low' ? 'selected' : ''}>Price: low to high</option><option value="high" ${cat.sort === 'high' ? 'selected' : ''}>Price: high to low</option></select></div><div class="grid g-items" id="clist">${catList()}</div>`;
}
export function itemPage(id) {
  const it = itemById(id); if (!it) return head('Item not found', '');
  const own = state.owned.includes(it.id), tryAv = { ...state.me.avatar, [it.type === 'shirt' ? 'shirtObj' : 'accObj']: it };
  window.__try = tryAv;
  return `<div class="gp"><div class="gp-thumb tryon"><canvas data-try width="220" height="440"></canvas></div><div class="gp-i"><h1>${esc(it.name)}</h1><p class="by">by <a href="#/profile/${it.creator}">${esc(creatorName(it.creator))}</a> &middot; <span class="tag">${it.type}</span>${it.ugc || it.creator === 'me' ? ' <em class="tag ugc">UGC</em>' : ''}</p><p class="bigp">${it.price ? it.price + ' G$' : 'Free'}</p><div class="btns">${own ? `<button class="btn primary big" data-act="wear" data-id="${it.id}">Wear / remove</button>` : `<button class="btn primary big" data-act="buy" data-id="${it.id}">Get for ${it.price ? it.price + ' G$' : 'free'}</button>`}<a class="btn ghost" href="#/catalog">Back</a></div><p class="muted">This is a live preview on your avatar.${it.creator === 'me' ? ` Sold ${it.sold || 0} times.` : ''}</p></div></div>`;
}

// ---------- FRIENDS & PROFILE ----------
export function friends() {
  const rq = state.requests.map(id => `<div class="frow">${userChip(id, 'wants to be friends')}<div class="btns"><button class="btn sm primary" data-act="accept" data-id="${id}">Accept</button><button class="btn sm ghost" data-act="decline" data-id="${id}">Decline</button></div></div>`).join('');
  const others = USERS.filter(u => !state.friends.includes(u.id) && !state.requests.includes(u.id));
  return head('Friends', 'See who is online and what they are playing.') + (rq ? `<h2>Requests</h2><div class="list">${rq}</div>` : '') + `<h2>Your friends (${state.friends.length})</h2><div class="list">${state.friends.map(id => `<div class="frow">${userChip(id)}<button class="btn sm ghost" data-act="unfriend" data-id="${id}">Unfriend</button></div>`).join('') || '<p class="empty">No friends yet.</p>'}</div><h2>Find people</h2><div class="list">${others.map(u => `<div class="frow">${userChip(u.id)}${state.sent.includes(u.id) ? '<span class="muted">Request sent</span>' : `<button class="btn sm" data-act="addfriend" data-id="${u.id}">Add friend</button>`}</div>`).join('')}</div>`;
}
const badgeSection = () => { S.checkBadges(); const b = state.badges || {}, n = S.BADGES.filter(x => b[x.id]).length; return `<section class="rowx"><div class="rowx-h"><h2>Badges</h2><span class="muted">${n} of ${S.BADGES.length} earned &middot; 25 G$ each</span></div><div class="badges">${S.BADGES.map(x => `<div class="badge${b[x.id] ? ' on' : ''}" title="${esc(x.desc)}"><svg viewBox="0 0 48 52" width="52" height="56" aria-hidden="true"><path d="M24 2l20 11v26L24 50 4 39V13z" fill="${b[x.id] ? x.color : '#d3e2d7'}" stroke="#0f2d22" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 14l3.4 7 7.6 1.1-5.5 5.4 1.3 7.6L24 31.4l-6.8 3.7 1.3-7.6-5.5-5.4 7.6-1.1z" fill="${b[x.id] ? '#fff' : '#b6c9bc'}"/></svg><b>${esc(x.name)}</b><small>${b[x.id] ? 'Earned ' + ago(b[x.id]) : esc(x.desc)}</small></div>`).join('')}</div></section>`; };
export function profile(id) {
  const u = userById(id), me = id === 'me', fr = me ? state.friends : USERS.filter(x => (S.hash(x.id + id) % 3) === 0 && x.id !== id).map(x => x.id).slice(0, 5);
  const gr = state.groups.filter(g => g.members.some(m => m.uid === id)), gs = allGames().filter(g => g.creator === id), its = allItems().filter(i => i.creator === id);
  const isF = state.friends.includes(id);
  return `<div class="prof"><div class="prof-av"><canvas data-av="${id}" width="180" height="360"></canvas></div><div class="prof-i"><div class="ph"><div><h1>${esc(u.name)}</h1><p class="sub">${u.status === 'playing' ? 'Playing ' + esc(u.playing) : u.status} &middot; joined ${ago(u.joined)}</p></div>${me ? '' : isF ? '<span class="tag">Friends</span>' : state.sent.includes(id) ? '<span class="muted">Request sent</span>' : `<button class="btn primary" data-act="addfriend" data-id="${id}">Add friend</button>`}</div>
  ${me ? `<label class="fl">Your name<input id="pname" class="in" maxlength="20" value="${esc(state.me.name)}"></label><label class="fl">About you<textarea id="pbio" class="in" rows="3" maxlength="200" placeholder="Tell people what you build or play">${esc(state.me.bio)}</textarea></label><div class="btns"><button class="btn primary" data-act="saveprof">Save profile</button><a class="btn" href="#/avatar">Edit avatar</a><button class="btn ghost danger" data-act="reset">Reset all data</button></div>` : `<p>${esc(u.bio || '')}</p>`}
  <div class="stats"><div><b>${fr.length}</b><small>Friends</small></div><div><b>${gr.length}</b><small>Groups</small></div><div><b>${gs.length}</b><small>Games</small></div><div><b>${its.length}</b><small>Items</small></div></div></div></div>
  ${me ? badgeSection() : ''}
  ${gr.length ? row('Groups', gr.map(grpCard).join('')) : ''}${gs.length ? row('Games', gs.map(gcard).join('')) : ''}${its.length ? row('Items', its.map(icard).join('')) : ''}`;
}

// ---------- GROUPS ----------
const grpCard = g => `<a class="grcard" href="#/group/${g.id}"><canvas data-emblem="${g.id}" width="96" height="96"></canvas><div><b>${esc(g.name)}</b><small>${num(memberCount(g))} members${myRole(g) ? ' &middot; ' + myRole(g) : ''}</small></div></a>`;
export const gtab = { list: 'mine', page: 'about' };
export function groups() {
  const mine = state.groups.filter(g => myRole(g)), other = state.groups.filter(g => !myRole(g));
  return head('Groups', 'Communities with roles, a wall and their own games.', '<button class="btn primary" data-act="newgroup">Create group (100 G$)</button>') + `<h2>Your groups</h2><div class="grid g-groups">${mine.map(grpCard).join('') || '<p class="empty">You have not joined any groups yet.</p>'}</div><h2>Discover groups</h2><div class="grid g-groups">${other.map(grpCard).join('') || '<p class="empty">You are in every group!</p>'}</div>`;
}
const canMod = g => ['Owner', 'Admin'].includes(myRole(g));
export function groupPage(id) {
  const g = group(id); if (!g) return head('Group not found', ''); const role = myRole(g);
  const tabs = ['about', 'wall', 'members', 'games'];
  let body = '';
  if (gtab.page === 'about') body = `<h3>Description</h3><p>${esc(g.desc)}</p>${g.shout ? `<div class="shout"><b>Group shout</b>${esc(g.shout)}</div>` : ''}${canMod(g) ? `<label class="fl">Update the shout<input id="shout" class="in" maxlength="140" value="${esc(g.shout)}"></label><button class="btn sm" data-act="shout" data-id="${g.id}">Save shout</button>` : ''}`;
  if (gtab.page === 'wall') body = (role ? `<div class="post-new"><textarea id="wtext" class="in" rows="2" maxlength="240" placeholder="Write on the wall"></textarea><button class="btn primary" data-act="post" data-id="${g.id}">Post</button></div>` : '<p class="muted">Join the group to post.</p>') + g.posts.slice().reverse().map(p => `<div class="post"><canvas data-av="${p.uid}" width="36" height="72"></canvas><div><b>${esc(userById(p.uid).name)}</b> <small>${ago(p.t)}</small><p>${esc(p.text)}</p></div>${canMod(g) || p.uid === 'me' ? `<button class="x" data-act="delpost" data-id="${g.id}" data-p="${p.id}" aria-label="Delete post">&times;</button>` : ''}</div>`).join('') || '<p class="empty">No posts yet.</p>';
  if (gtab.page === 'members') body = `<p class="muted">${num(memberCount(g))} members. Showing the most recent ${g.members.length}.</p><div class="list">${g.members.map(m => `<div class="frow">${userChip(m.uid, m.role)}${myRole(g) === 'Owner' && m.uid !== 'me' ? `<div class="btns"><select class="in sm" data-act="role" data-id="${g.id}" data-u="${m.uid}">${['Admin', 'Member'].map(r => `<option ${r === m.role ? 'selected' : ''}>${r}</option>`).join('')}</select><button class="btn sm ghost danger" data-act="kick" data-id="${g.id}" data-u="${m.uid}">Kick</button></div>` : `<span class="tag">${m.role}</span>`}</div>`).join('')}</div>`;
  if (gtab.page === 'games') { const gs = allGames().filter(x => x.groupId === g.id); body = gs.length ? `<div class="grid g-games">${gs.map(gcard).join('')}</div>` : '<p class="empty">No group games yet. Publish a Studio game and choose this group.</p>'; }
  return `<div class="grhead"><canvas data-emblem="${g.id}" width="120" height="120"></canvas><div class="grow"><h1>${esc(g.name)}</h1><p class="sub">${num(memberCount(g))} members &middot; owned by ${esc(creatorName(g.owner))}${role ? ' &middot; you are ' + role : ''}</p></div>${role ? (role === 'Owner' ? `<button class="btn ghost danger" data-act="delgroup" data-id="${g.id}">Delete group</button>` : `<button class="btn ghost" data-act="leave" data-id="${g.id}">Leave</button>`) : `<button class="btn primary" data-act="join" data-id="${g.id}">Join group</button>`}</div><div class="chips tabs">${tabs.map(t => `<button class="chip ${gtab.page === t ? 'on' : ''}" data-act="gtab" data-id="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div><div class="gbody">${body}</div>`;
}

// ---------- CREATE (hub) ----------
export const ctab = { t: 'games' };
export function create() {
  const ps = state.projects, its = state.ugc;
  const games = `<div class="btns"><button class="btn primary" data-act="newproj-lite">Start in Studio Lite</button><button class="btn" data-act="newproj">Start in Studio</button><button class="btn ghost" data-act="importproj">Import project</button></div><div class="note"><b>Pick your workshop.</b> Studio Lite is a visual builder for ages 6–12. Studio is the full editor with scripting, move/scale tools, Explorer, properties, Toolbox models and OBJ import. Both edit the same saved project.</div><div class="list">${ps.map(p => { const pub = p.publishedId && state.published.find(x => x.id === p.publishedId); return `<div class="frow proj"><canvas data-pthumb="${p.id}" width="160" height="100"></canvas><div class="grow"><b>${esc(p.name)}</b><small>${p.parts.length} parts &middot; edited ${ago(p.updated)} &middot; ${pub ? 'Published' : 'Draft'}</small></div><div class="btns"><a class="btn sm primary" href="#/studio-lite/${p.id}">Lite</a><a class="btn sm" href="#/studio/${p.id}">Studio</a>${pub ? `<a class="btn sm" href="#/game/${pub.id}">View page</a>` : ''}<button class="btn sm" data-act="exportproj" data-id="${p.id}">Export</button><button class="btn sm ghost danger" data-act="delproj" data-id="${p.id}">Delete</button></div></div>`; }).join('') || '<p class="empty">No games yet. Start with Studio Lite to build with colorful blocks, or open Studio for scripting and advanced tools.</p>'}</div>`;
  const items = `<div class="note"><b>What is UGC?</b> User-generated content is stuff players design and sell, like shirts and hats. Paint yours below, publish it for 10 G$, and you earn 70% of each sale. Shoppers here are simulated, so earnings accrue while you are away.</div><div class="btns"><button class="btn primary" data-act="newitem" data-t="shirt">Design a shirt</button><button class="btn primary" data-act="newitem" data-t="accessory">Design a hat or accessory</button></div><div class="grid g-items">${its.map(i => `<div class="icard"><a class="ic-art" href="#/item/${i.id}"><canvas data-item="${i.id}" width="200" height="170"></canvas></a><div class="ic-b"><b>${esc(i.name)}</b><small>${i.price} G$ &middot; sold ${i.sold || 0}</small><div class="ic-r"><span class="price">+${(i.sold || 0) * Math.floor(i.price * .7)} G$</span><button class="btn sm ghost danger" data-act="delitem" data-id="${i.id}">Remove</button></div></div></div>`).join('') || '<p class="empty">You have not made any items yet.</p>'}</div>${state.earned ? `<p class="muted">Lifetime UGC earnings: ${state.earned} G$</p>` : ''}`;
  return head('Create', 'Choose Studio Lite for visual building or Studio for scripting and advanced tools.') + `<div class="chips tabs"><button class="chip ${ctab.t === 'games' ? 'on' : ''}" data-act="ctab" data-id="games">Games (Groblox Studio)</button><button class="chip ${ctab.t === 'items' ? 'on' : ''}" data-act="ctab" data-id="items">UGC items</button></div>${ctab.t === 'games' ? games : items}`;
}

// ---------- ACTIONS ----------
let rerender = () => { };
export const setRerender = f => rerender = f;
const bal = () => document.dispatchEvent(new CustomEvent('groblox:balance'));
export const acts = {
  daily() { if (S.daily()) toast('+50 Grobits. Come back tomorrow!', 'good'); bal(); rerender(); },
  gptab(el) { gptab.t = el.dataset.id; rerender(); },
  fav(el) { state.favs = state.favs || {}; const id = el.dataset.id; state.favs[id] = !state.favs[id]; S.save(); toast(state.favs[id] ? 'Added to favorites' : 'Removed from favorites', 'good'); rerender(); },
  genre(el) { disc.genre = el.dataset.id; rerender(); }, cattype(el) { cat.type = el.dataset.id; rerender(); },
  play(el) { const g = gameById(el.dataset.id); if (g) launch(g, { onClose: rerender }); },
  like(el) { const id = el.dataset.id, v = +el.dataset.v; state.likes[id] = state.likes[id] === v ? 0 : v; S.save(); rerender(); },
  remix(el) { const g = gameById(el.dataset.id); const p = S.newProject(g.title + ' (remix)'); p.parts = JSON.parse(JSON.stringify(g.parts)); p.script = g.script || ''; p.settings = { ...(g.settings || {}) }; S.save(); toast('Copied to your Studio. Edit away!', 'good'); location.hash = '#/studio/' + p.id; },
  unpublish(el) { confirmBox('Unpublish game', 'It will disappear from Discover. Your Studio project stays.', 'Unpublish', () => { state.published = state.published.filter(g => g.id !== el.dataset.id); state.projects.forEach(p => { if (p.publishedId === el.dataset.id) p.publishedId = null; }); S.save(); location.hash = '#/create'; }); },
  av(el) { state.me.avatar[el.dataset.k] = el.dataset.v; S.save(); rerender(); },
  avc(el) { state.me.avatar[el.dataset.k] = el.value; S.save(); $$('canvas[data-av="me"]').forEach(c => drawAvatar(c, state.me.avatar)); },
  randav() { const r = a => a[Math.floor(Math.random() * a.length)], a = state.me.avatar; Object.assign(a, { skin: r(SKINS.slice(0, 6)), hair: r(HAIRS), shirt: r(SHIRTC), pants: r(PANTSC), face: r(FACES) }); S.save(); rerender(); },
  wear(el) { S.wear(el.dataset.id); rerender(); },
  buy(el) { const it = itemById(el.dataset.id), r = S.buyItem(el.dataset.id); if (r === 'ok') { toast(`Got ${it.name}!`, 'good'); S.wear(it.id); } else if (r === 'poor') toast('Not enough Grobits. Claim your daily reward or play a game.', 'bad'); bal(); rerender(); },
  accept(el) { const id = el.dataset.id; state.requests = state.requests.filter(x => x !== id); state.friends.push(id); S.save(); rerender(); },
  decline(el) { state.requests = state.requests.filter(x => x !== el.dataset.id); S.save(); rerender(); },
  unfriend(el) { state.friends = state.friends.filter(x => x !== el.dataset.id); S.save(); rerender(); },
  addfriend(el) { const id = el.dataset.id; state.sent.push(id); S.save(); rerender(); setTimeout(() => { if (state.sent.includes(id)) { state.sent = state.sent.filter(x => x !== id); if (!state.friends.includes(id)) state.friends.push(id); S.save(); toast(userById(id).name + ' accepted your friend request!', 'good'); rerender(); } }, 2500); },
  saveprof() { const n = $('#pname').value.trim(); if (!S.nameOk(n)) return toast('Pick a different name (2+ characters, keep it friendly).', 'bad'); state.me.name = n; state.me.bio = $('#pbio').value.trim(); S.save(); toast('Profile saved', 'good'); rerender(); },
  reset() { confirmBox('Reset everything', 'This deletes your avatar, items, games and groups on this device.', 'Reset', S.resetAll); },
  gtab(el) { gtab.page = el.dataset.id; rerender(); },
  join(el) { S.joinGroup(el.dataset.id); toast('Joined!', 'good'); rerender(); },
  leave(el) { S.leaveGroup(el.dataset.id); rerender(); },
  delgroup(el) { confirmBox('Delete group', 'This removes the group for everyone.', 'Delete', () => { state.groups = state.groups.filter(g => g.id !== el.dataset.id); state.published.forEach(g => { if (g.groupId === el.dataset.id) g.groupId = null; }); S.save(); location.hash = '#/groups'; }); },
  shout(el) { const g = group(el.dataset.id); g.shout = $('#shout').value.trim(); S.save(); toast('Shout updated', 'good'); rerender(); },
  post(el) { const g = group(el.dataset.id), t = $('#wtext').value.trim(); if (!t) return; if (!S.nameOk(t.slice(0, 20) + 'ok')) return toast('Please keep the wall friendly.', 'bad'); g.posts.push({ id: S.uidGen('w'), uid: 'me', text: t, t: Date.now() }); S.save(); rerender(); },
  delpost(el) { const g = group(el.dataset.id); g.posts = g.posts.filter(p => p.id !== el.dataset.p); S.save(); rerender(); },
  role(el) { const g = group(el.dataset.id), m = g.members.find(m => m.uid === el.dataset.u); m.role = el.value; S.save(); toast(userById(m.uid).name + ' is now ' + m.role, 'good'); },
  kick(el) { const g = group(el.dataset.id); g.members = g.members.filter(m => m.uid !== el.dataset.u); S.save(); rerender(); },
  newgroup() {
    const cols = ['#ff8a3d', '#a78bfa', '#06d6a0', '#5fb8ff', '#ef476f', '#ffd166']; let col = cols[0];
    modal({ title: 'Create a group', html: `<label class="fl">Name<input id="gn" class="in" maxlength="28"></label><label class="fl">Description<textarea id="gd" class="in" rows="3" maxlength="200"></textarea></label><div class="fl">Colour<div class="sws" id="gcols">${cols.map((c, i) => `<button class="sw ${i ? '' : 'on'}" data-c="${c}" style="background:${c}"></button>`).join('')}</div></div><p class="muted">Costs 100 G$. You have ${state.grobits} G$.</p>`,
      onMount: m => m.querySelector('#gcols').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; col = b.dataset.c; m.querySelectorAll('#gcols .sw').forEach(x => x.classList.toggle('on', x === b)); },
      actions: [{ label: 'Cancel', onClick() { } }, { label: 'Create for 100 G$', primary: true, onClick(m) { const n = m.querySelector('#gn').value.trim(); if (!S.nameOk(n)) { toast('Give your group a friendly name.', 'bad'); return false; } if (state.grobits < 100) { toast('You need 100 G$.', 'bad'); return false; } const g = S.createGroup(n, m.querySelector('#gd').value.trim(), col); bal(); location.hash = '#/group/' + g.id; } }] });
  },
  ctab(el) { ctab.t = el.dataset.id; rerender(); },
  newproj() { const p = S.newProject('Game ' + (state.projects.length + 1)); location.hash = '#/studio/' + p.id; },
  'newproj-lite'() { const p = S.newProject('My First Game'); location.hash = '#/studio-lite/' + p.id; },
  exportproj(el) {
    const p = S.projectById(el.dataset.id); if (!p) return;
    const blob = new Blob([JSON.stringify({ format: 'groblox-project', version: 1, project: p }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = (p.name || 'groblox-project').replace(/[^a-z0-9-_]+/gi, '-').replace(/^-|-$/g, '') + '.groblox.json';
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    toast('Project exported', 'good');
  },
  importproj() {
    modal({
      title: 'Import a Groblox project',
      html: '<label class="fl">Project JSON<textarea id="import-json" class="in" rows="12" placeholder="{ &quot;format&quot;: &quot;groblox-project&quot;, ... }"></textarea></label>',
      actions: [{ label: 'Cancel', onClick() { } }, { label: 'Import', primary: true, onClick(m) {
        try {
          const data = JSON.parse(m.querySelector('#import-json').value);
          const p = data.project || data;
          if (!p || p.format === 'groblox-project' && data.project == null) throw new Error('Invalid project');
          if (!Array.isArray(p.parts)) throw new Error('The project must contain a parts array.');
          const copy = S.newProject(p.name || 'Imported game');
          copy.parts = p.parts.map(part => ({ ...part, id: part.id || S.uidGen('p') }));
          copy.script = typeof p.script === 'string' ? p.script : '';
          copy.settings = p.settings && typeof p.settings === 'object' ? p.settings : {};
          S.save(); toast('Project imported', 'good'); location.hash = '#/studio/' + copy.id;
        } catch (err) { toast(err.message || 'Could not import project.', 'bad'); return false; }
      } }]
    });
  },
  delproj(el) { confirmBox('Delete project', 'This deletes the Studio project. A published copy stays live until you unpublish it.', 'Delete', () => { state.projects = state.projects.filter(p => p.id !== el.dataset.id); S.save(); rerender(); }); },
  delitem(el) { confirmBox('Remove item', 'It leaves the catalog. People who own it keep it.', 'Remove', () => { state.ugc = state.ugc.filter(i => i.id !== el.dataset.id); S.save(); rerender(); }); },
  newitem(el) { openMaker(el.dataset.t); }
};

// ---------- UGC maker ----------
export function openMaker(type) {
  const n = type === 'shirt' ? 12 : 8; const px = Array(n * n).fill(null); let color = '#ff4d6d', tool = 'pen', mirror = false, mouse = false;
  const draft = () => ({ id: 'draft', type, name: 'Draft', px, price: 0, creator: 'me' });
  const body = `<div class="maker"><div><canvas id="mk" width="${n * 28}" height="${n * 28}"></canvas><div class="sws pal" id="mpal">${S.PIXPAL.map((c, i) => `<button class="sw ${i === 2 ? 'on' : ''}" data-c="${c}" style="background:${c}"></button>`).join('')}<label class="sw custom"><input type="color" id="mcol" value="#ff4d6d"></label></div><div class="chips"><button class="chip on" data-t="pen">Pen</button><button class="chip" data-t="eraser">Eraser</button><button class="chip" data-t="fill">Fill</button><button class="chip" data-t="mirror">Mirror: off</button><button class="chip" data-t="clear">Clear</button></div></div><div class="mk-side"><canvas id="mkp" width="120" height="240"></canvas><label class="fl">Name<input id="mn" class="in" maxlength="28" placeholder="${type === 'shirt' ? 'My cool tee' : 'My cool hat'}"></label><label class="fl">Price (G$)<input id="mpr" class="in" type="number" min="0" max="1000" value="25"></label><p class="muted">Upload fee 10 G$. You earn 70% of each sale.${type === 'shirt' ? ' Empty pixels show your shirt colour.' : ' The bottom row sits on the head.'}</p></div></div>`;
  modal({
    title: type === 'shirt' ? 'Design a shirt' : 'Design an accessory', html: body, wide: true,
    onMount: m => {
      const cv = m.querySelector('#mk'), cx = cv.getContext('2d'), pv = m.querySelector('#mkp'), cell = cv.width / n;
      const paint = () => { cx.clearRect(0, 0, cv.width, cv.height); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { cx.fillStyle = (x + y) % 2 ? '#e7efe9' : '#f6faf7'; cx.fillRect(x * cell, y * cell, cell, cell); const c = px[y * n + x]; if (c) { cx.fillStyle = c; cx.fillRect(x * cell, y * cell, cell, cell); } } cx.strokeStyle = 'rgba(15,45,34,.12)'; for (let i = 0; i <= n; i++) { cx.beginPath(); cx.moveTo(i * cell, 0); cx.lineTo(i * cell, cv.height); cx.moveTo(0, i * cell); cx.lineTo(cv.width, i * cell); cx.stroke(); } drawAvatar(pv, { ...state.me.avatar, [type === 'shirt' ? 'shirtObj' : 'accObj']: draft(), [type === 'shirt' ? 'shirtItem' : 'accItem']: null }); };
      const setp = (x, y, c) => { if (x >= 0 && y >= 0 && x < n && y < n) px[y * n + x] = c; };
      const fill = (x, y, to) => { const from = px[y * n + x]; if (from === to) return; const st = [[x, y]]; while (st.length) { const [a, b] = st.pop(); if (a < 0 || b < 0 || a >= n || b >= n || px[b * n + a] !== from) continue; px[b * n + a] = to; st.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } };
      const at = e => { const r = cv.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * n), Math.floor((e.clientY - r.top) / r.height * n)]; };
      const act = e => { const [x, y] = at(e); if (x < 0 || y < 0 || x >= n || y >= n) return; if (tool === 'fill') { fill(x, y, color); } else { const c = tool === 'eraser' ? null : color; setp(x, y, c); if (mirror) setp(n - 1 - x, y, c); } paint(); };
      cv.addEventListener('pointerdown', e => { mouse = true; cv.setPointerCapture(e.pointerId); act(e); }); cv.addEventListener('pointermove', e => { if (mouse && tool !== 'fill') act(e); }); cv.addEventListener('pointerup', () => mouse = false);
      m.querySelector('#mpal').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; color = b.dataset.c; tool = tool === 'eraser' ? 'pen' : tool; m.querySelectorAll('#mpal .sw').forEach(x => x.classList.toggle('on', x === b)); });
      m.querySelector('#mcol').oninput = e => { color = e.target.value; };
      m.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const t = b.dataset.t; if (t === 'clear') { px.fill(null); paint(); return; } if (t === 'mirror') { mirror = !mirror; b.textContent = 'Mirror: ' + (mirror ? 'on' : 'off'); b.classList.toggle('on', mirror); return; } tool = t; m.querySelectorAll('[data-t="pen"],[data-t="eraser"],[data-t="fill"]').forEach(x => x.classList.toggle('on', x === b)); });
      paint();
    },
    actions: [{ label: 'Cancel', onClick() { } }, {
      label: 'Publish for 10 G$', primary: true, onClick(m) {
        const name = m.querySelector('#mn').value.trim(), price = Math.max(0, Math.min(1000, +m.querySelector('#mpr').value || 0));
        if (!S.nameOk(name)) { toast('Give it a friendly name.', 'bad'); return false; } if (!px.some(Boolean)) { toast('Paint at least one pixel first.', 'bad'); return false; }
        if (!S.spend(10)) { toast('You need 10 G$ for the upload fee.', 'bad'); return false; }
        const it = { id: S.uidGen('ugc'), type, name, price, creator: 'me', ugc: true, px: [...px], sold: 0, acc: 0, created: Date.now() }; state.ugc.push(it); state.owned.push(it.id); S.save(); bal(); toast(`"${name}" is live in the catalog!`, 'good'); ctab.t = 'items'; location.hash = '#/create'; rerender();
      }
    }]
  });
}

export const getters = { avatar: id => id === 'me' ? state.me.avatar : userById(id).avatar, game: id => gameById(id), group: id => group(id) };
