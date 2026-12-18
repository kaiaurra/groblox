import { state, save, earn, gameById, track, checkBadges } from './store.js';
import { createRuntime } from './engine.js';
import { esc, toast } from './ui.js';

export function launch(game, { test = false, onLog, onClose } = {}) {
  const ov = document.createElement('div'); ov.className = 'play';
  ov.innerHTML = `<div class="play-bar"><button class="rbx-menu" data-menu aria-label="Game menu" title="Menu (Esc)"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z"/></svg></button><b>${esc(game.title || 'Test play')}${test ? ' <i>(test)</i>' : ''}</b><span class="sp"></span><button class="btn ghost sm" data-restart>Respawn (R)</button></div><div class="play-stage"></div>${test ? '<div class="play-log"><div class="play-log-h">Output</div><div class="play-log-b"></div></div>' : ''}<div class="rbx-pause" hidden><div class="rbx-card"><h3>${esc(game.title || 'Test play')}</h3><button class="btn primary" data-resume>Continue game</button><button class="btn" data-respawn>Respawn character</button><button class="btn danger" data-leave>Leave game</button><small>Esc to close this menu. Gameplay continues while it is open.</small></div></div><div class="play-tip">WASD move &middot; Space jump &middot; Shift sprint &middot; 1-5 emotes &middot; / chat &middot; Tab players &middot; drag to look</div>`;
  document.body.appendChild(ov); document.body.classList.add('noscroll');
  const stage = ov.querySelector('.play-stage'), logb = ov.querySelector('.play-log-b'); let rt = null, closed = false;
  const log = (l, t) => { if (logb) { const d = document.createElement('div'); d.className = 'll ' + l; d.textContent = (l === 'error' ? 'Error: ' : l === 'warn' ? 'Warning: ' : '') + t; logb.appendChild(d); logb.scrollTop = 1e9; } onLog && onLog(l, t); };
  if (!test) { state.visits[game.id] = (state.visits[game.id] || 0) + 1; save(); checkBadges(); }
  const close = () => { if (closed) return; closed = true; rt && rt.dispose(); ov.remove(); document.body.classList.remove('noscroll'); removeEventListener('keydown', esc_); onClose && onClose(); };
  const pause = ov.querySelector('.rbx-pause'), togglePause = f => { pause.hidden = f === undefined ? !pause.hidden : !f; };
  const esc_ = e => { if (e.key === 'Escape') { e.preventDefault(); togglePause(); } }; addEventListener('keydown', esc_);
  ov.querySelector('[data-menu]').onclick = () => togglePause();
  ov.querySelector('[data-resume]').onclick = () => togglePause(false);
  ov.querySelector('[data-respawn]').onclick = () => { rt && rt.restart(); togglePause(false); };
  ov.querySelector('[data-leave]').onclick = () => close();
  pause.addEventListener('click', e => { if (e.target === pause) togglePause(false); });
  ov.querySelector('[data-restart]').onclick = () => rt && rt.restart();
  createRuntime({
    container: stage, game, avatar: state.me.avatar, name: state.me.name, onLog: log, onEvent: (k, d) => { if (!test) track(k === 'fall' ? 'fall' : k, d); },
    onWin: info => {
      if (test) { log('log', `Win! time ${info.time.toFixed(2)}s, coins ${info.coins}`); return; }
      const best = state.best[game.id]; let note = '';
      if (best == null || info.time < best) { state.best[game.id] = info.time; note = ' New best time!'; }
      track('win', { falls: info.deaths }); const reward = 20 + info.coins; earn(reward); save(); toast(`Cleared in ${info.time.toFixed(2)}s. +${reward} Grobits.${note}`, 'good');
      document.dispatchEvent(new CustomEvent('groblox:balance'));
    }
  }).then(r => { if (closed) r.dispose(); else rt = r; }).catch(err => {
    stage.innerHTML = `<div class="rt-fail"><h3>The 3D engine couldn't start</h3><p>Groblox loads its 3D engine from the internet and needs WebGL. Check your connection and that hardware acceleration is on, then try again.</p><pre>${esc(err && err.message || err)}</pre></div>`; log('error', String(err && err.message || err));
  });
  return { close };
}
