import * as P from './pages.js';
import { state, save, simulateSales, gameById } from './store.js';
import { hydrateCanvases, drawAvatar, drawThumb, LOGO } from './art.js';
import { esc, $, $$, toast, num, modal } from './ui.js';
import { openStudio } from './studio.js';
import { initChat, refreshChat } from './chat.js';
import { launch } from './play.js';

const view = $('#view'), top = $('#top'), side = $('#side');
const NAV = [['home', 'Home'], ['discover', 'Discover'], ['avatar', 'Avatar'], ['catalog', 'Catalog'], ['groups', 'Groups'], ['create', 'Studio'], ['friends', 'Friends']];
const ICO = {
  home: '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>', discover: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.5 5.5l-2 6.5-6.5 2 2-6.5z"/>',
  avatar: '<path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-5 0-9 2.5-9 6v2h18v-2c0-3.5-4-6-9-6z"/>', catalog: '<path d="M4 7l2-4h12l2 4v2a3 3 0 0 1-3 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-1 0zM5 12h14v9H5z"/>',
  groups: '<path d="M8 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8 13c-3.5 0-6 1.8-6 4.5V20h12v-2.5C14 14.800 11.500 13 8 13zm8 1c3 0 6 1.500 6 4v2h-6v-2.500c0-1.300-.5-2.500-1.400-3.500z"/>',
  create: '<path d="M3 17.500V21h3.500L18 9.500 14.500 6zM20.700 7a1 1 0 0 0 0-1.400l-2.300-2.300a1 1 0 0 0-1.400 0L15.200 5l3.700 3.700z"/>', friends: '<path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-4 0-7 2-7 5v2h14v-2c0-3-3-5-7-5zm9-2v-2h-2V7h2V5h2v2h2v2h-2v2z"/>'
};
let closeStudio = null;
// The route is remembered here (and in sessionStorage) so a cleared or rewritten URL hash can never bounce you to Home.
let cur = '';
const remember = h => { cur = h; try { sessionStorage.setItem('groblox.route', h); } catch (e) { } };
const H = () => cur || '#/home';

function topbar(route) {
  const link = ([k, l]) => `<a href="#/${k}" class="${route === k || (k === 'groups' && route === 'group') || (k === 'discover' && route === 'game') ? 'on' : ''}"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">${ICO[k]}</svg><span>${l}</span></a>`;
  side.innerHTML = NAV.map(link).join('') + `<div class="side-f"><a href="#/profile/me"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm9 5v-2l-2.100-.5a7 7 0 0 0-.7-1.700l1.100-1.900-1.400-1.400-1.900 1.100a7 7 0 0 0-1.700-.7L14 3h-2l-.5 2.100a7 7 0 0 0-1.700.7L7.900 4.700 6.500 6.100l1.100 1.900a7 7 0 0 0-.7 1.700L5 10.200v2l2.100.5c.2.600.4 1.200.7 1.700l-1.100 1.900 1.400 1.400 1.900-1.100c.5.300 1.100.5 1.700.7L12 19h2l.5-2.100c.6-.2 1.200-.4 1.700-.7l1.900 1.100 1.400-1.400-1.100-1.900c.3-.5.5-1.100.7-1.700z"/></svg><span>Profile</span></a></div>`;
  top.innerHTML = `<a class="brand" href="#/home" aria-label="Groblox home">${LOGO}</a><form class="search" id="gsearch" role="search"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M10 2a8 8 0 1 0 4.900 14.300l5.400 5.400 1.400-1.400-5.400-5.400A8 8 0 0 0 10 2zm0 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12z"/></svg><input type="search" placeholder="Search games" aria-label="Search games" value="${esc(P.disc.q)}"></form><div class="tr"><a class="bal" href="#/home" title="Your Grobits balance"><i></i><b id="balv">${num(state.grobits)}</b></a><a class="me" href="#/profile/me" aria-label="Your profile"><canvas data-av="me" width="28" height="56"></canvas></a></div>`;
  hydrateCanvases(top, P.getters);
  $('#gsearch').onsubmit = e => { e.preventDefault(); P.disc.q = $('#gsearch input').value.trim(); P.disc.genre = 'All'; const h = '#/discover'; remember(h); try { history.pushState(null, '', h); } catch (er) { } render(); };
}
function setBal() { const b = $('#balv'); if (b) b.textContent = num(state.grobits); }
document.addEventListener('groblox:balance', setBal);
document.addEventListener('groblox:storage-error', e => toast('Could not save progress on this device: ' + (e.detail || 'storage unavailable'), 'bad'));

function render() {
  const [, r = 'home', a = '', b = ''] = H().split('/'); const route = r || 'home';
  if (closeStudio) { closeStudio(); closeStudio = null; }
  const inStudio = route === 'studio' || route === 'studio-lite';
  document.body.classList.toggle('in-studio', inStudio);
  if (inStudio) { top.innerHTML = ''; side.innerHTML = ''; view.className = 'view studio-view'; closeStudio = null; openStudio(view, a, () => { location.hash = '#/create'; }, route === 'studio-lite').then(c => { closeStudio = c; }); return; }
  view.className = 'view';
  topbar(route === 'item' ? 'catalog' : route);
  const pages = { home: P.home, discover: P.discover, game: () => P.gamePage(a), avatar: P.avatar, catalog: P.catalog, item: () => P.itemPage(a), groups: P.groups, group: () => P.groupPage(a), create: () => { if (a === 'items') P.ctab.t = 'items'; return P.create(); }, friends: P.friends, profile: () => P.profile(a || 'me') };
  const fn = pages[route] || P.home; view.innerHTML = '<div class="page">' + fn() + '</div>'; window.scrollTo(0, 0); after();
}
function after() {
  hydrateCanvases(view, P.getters);
  $$('canvas[data-pthumb]', view).forEach(c => { const p = state.projects.find(x => x.id === c.dataset.pthumb); if (p) drawThumb(c, { parts: p.parts, settings: p.settings }); });
  $$('canvas[data-try]', view).forEach(c => drawAvatar(c, window.__try));
  const dq = $('#dq'); if (dq) { dq.oninput = () => { P.disc.q = dq.value; $('#dlist').innerHTML = P.discList(); hydrateCanvases($('#dlist'), P.getters); }; $('#dsort').onchange = e => { P.disc.sort = e.target.value; $('#dlist').innerHTML = P.discList(); hydrateCanvases($('#dlist'), P.getters); }; }
  const cq = $('#cq'); if (cq) { cq.oninput = () => { P.cat.q = cq.value; $('#clist').innerHTML = P.catList(); hydrateCanvases($('#clist'), P.getters); }; $('#csort').onchange = e => { P.cat.sort = e.target.value; $('#clist').innerHTML = P.catList(); hydrateCanvases($('#clist'), P.getters); }; }
  setBal();
}
function refresh() { const sy = window.scrollY; const [, r = 'home'] = H().split('/'); if (r === 'studio' || r === 'studio-lite') return; render(); window.scrollTo(0, sy); }
P.setRerender(refresh);

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el || el.tagName === 'SELECT' || el.tagName === 'INPUT' && el.type === 'color') return;
  if (el.closest('.studio')) return; const f = P.acts[el.dataset.act]; if (f) { e.preventDefault(); f(el, e); }
});
document.addEventListener('change', e => { const el = e.target.closest('[data-act]'); if (!el || !(el.tagName === 'SELECT')) return; const f = P.acts[el.dataset.act]; f && f(el, e); });
document.addEventListener('input', e => { const el = e.target; if (el.dataset && el.dataset.act === 'avc') P.acts.avc(el); });
addEventListener('hashchange', () => {
  if (!location.hash || location.hash === '#') { try { history.replaceState(null, '', cur || '#/home'); } catch (e) { } return; } // ignore a wiped hash: stay where you are
  if (location.hash === cur) return; remember(location.hash); render();
});
let saved = ''; try { saved = sessionStorage.getItem('groblox.route') || ''; } catch (e) { }
remember(location.hash && location.hash !== '#' ? location.hash : (saved && !saved.startsWith('#/studio') ? saved : '#/home'));
if (location.hash !== cur) { try { history.replaceState(null, '', cur); } catch (e) { location.hash = cur; } }
// Links and buttons navigate through here, so they work even where the URL can't be changed.
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#/"]'); if (!a || a.dataset.act || e.defaultPrevented || e.metaKey || e.ctrlKey || a.target) return; e.preventDefault(); const h = a.getAttribute('href'); if (h === cur) return; remember(h); try { history.pushState(null, '', h); } catch (er) { } render(); });
const sales = simulateSales(); render(); initChat(P.getters);
if (sales.total) toast(`Your UGC sold ${sales.sales} time${sales.sales > 1 ? 's' : ''} while you were away: +${sales.total} G$`, 'good');
setInterval(() => { const s = simulateSales(); if (s.total) { toast(`UGC sale! +${s.total} G$`, 'good'); setBal(); } }, 60000);
const autoPlayId = new URLSearchParams(location.search).get('play');
if (autoPlayId) {
  const game = gameById(autoPlayId);
  if (game) launch(game, { onClose: refresh });
}
if (!state.tutorial) setTimeout(() => {
  modal({
    title: 'Welcome to Groblox',
    html: '<p><b>Move:</b> WASD or the arrow keys<br><b>Jump:</b> Space<br><b>Sprint:</b> Shift<br><b>Look:</b> drag the game view<br><b>Chat and emotes:</b> press / or 1-5</p><p>Open the menu anytime—<b>the game keeps running</b> so multiplayer stays in sync.</p>',
    actions: [{ label: 'Let’s play', primary: true, onClick() { state.tutorial = true; save(); } }]
  });
}, 300);
