// Built-in games, expressed in the same data format Groblox Studio saves.
let uid = 0;
const mk = (kind, name, x, y, z, w, h, d, color, extra = {}) => ({
  id: 'p' + (++uid), kind, name, x, y, z, w, h, d, color,
  collide: kind !== 'coin' && kind !== 'decor', ...extra
});
const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const PAL = ['#ff8fab', '#5fb8ff', '#a78bfa', '#ffd166', '#06d6a0', '#ff9f1c', '#ef476f'];

function tree(parts, x, z) {
  parts.push(mk('decor', 'Trunk', x, 1.1, z, 0.8, 2.2, 0.8, '#8a5a3b'));
  parts.push(mk('decor', 'Leaves', x, 3.3, z, 3, 2.2, 3, '#3fbf6a'));
  parts.push(mk('decor', 'Leaves', x, 4.8, z, 2, 1.4, 2, '#58d983'));
}

function obby(seed, pal, n, script) {
  uid = 0;
  const rnd = rng(seed), parts = [];
  parts.push(mk('spawn', 'Spawn', 0, -0.6, 0, 12, 1.2, 12, '#6bcf7f'));
  tree(parts, -4.6, -4.6); tree(parts, 4.6, -4.6); tree(parts, -4.6, 4.6); tree(parts, 4.6, 4.6);
  let zEdge = -6, cy = 0, lastX = 0;
  const dys = [-1, -0.5, 0, 0.5, 1, 1, 1.5];
  for (let i = 0; i < n; i++) {
    const w = 2.8 + rnd() * 1.6, d = 2.8 + rnd() * 1.4, gap = 2.2 + rnd() * 1.2;
    cy = clamp(cy + dys[Math.floor(rnd() * dys.length)], -1, 12);
    const z = zEdge - gap - d / 2, x = 7 * Math.sin(i * 0.37) + (rnd() - 0.5) * 2;
    zEdge = z - d / 2; lastX = x;
    const cp = (i + 1) % 8 === 0, lava = !cp && i % 9 === 5, mover = !cp && !lava && i % 5 === 2;
    const kind = lava ? 'lava' : cp ? 'checkpoint' : 'block';
    const color = lava ? '#ff4d4d' : cp ? '#fff3a3' : pal[i % pal.length];
    const extra = mover ? { move: { axis: 'x', amp: +(2.2 + rnd() * 1.2).toFixed(2), speed: +(0.7 + rnd() * 0.5).toFixed(2), phase: +(rnd() * 6.28).toFixed(2) } } : {};
    parts.push(mk(kind, cp ? 'Checkpoint ' + ((i + 1) / 8) : lava ? 'Lava' : 'Platform', +x.toFixed(2), +(cy - 0.6).toFixed(2), +z.toFixed(2), +w.toFixed(2), 1.2, +d.toFixed(2), color, extra));
    if (cp) { parts.push(mk('decor', 'Flag pole', +x.toFixed(2), cy + 1.8, +(z - d / 2 + 0.3).toFixed(2), 0.3, 3.2, 0.3, '#ffffff')); parts.push(mk('decor', 'Flag', +(x + 0.5).toFixed(2), cy + 3.1, +(z - d / 2 + 0.3).toFixed(2), 1, 0.6, 0.12, '#ffd166')); }
    if (!lava && !cp && i % 3 === 1) parts.push(mk('coin', 'Coin', +x.toFixed(2), +(cy + 2).toFixed(2), +z.toFixed(2), 1, 1, 1, '#ffd23f', mover ? {} : {}));
  }
  const fz = zEdge - 3 - 7;
  parts.push(mk('goal', 'Finish', +lastX.toFixed(2), cy - 0.6, +fz.toFixed(2), 14, 1.2, 14, '#ffb703'));
  parts.push(mk('decor', 'Pillar', +(lastX - 5).toFixed(2), cy + 9, +(fz - 4).toFixed(2), 1.4, 18, 1.4, '#fff7d1'));
  parts.push(mk('decor', 'Pillar', +(lastX + 5).toFixed(2), cy + 9, +(fz - 4).toFixed(2), 1.4, 18, 1.4, '#fff7d1'));
  parts.push(mk('decor', 'Arch', +lastX.toFixed(2), cy + 18.2, +(fz - 4).toFixed(2), 11.8, 1.6, 1.6, '#ffb703'));
  return { parts, script, settings: { sky: '#9fd8ff', gravity: 34 } };
}

function coinCove() {
  uid = 0; const parts = [];
  parts.push(mk('spawn', 'Spawn', 0, -0.6, 0, 12, 1.2, 12, '#ffe4a8'));
  parts.push(mk('decor', 'Sea', 0, -2.5, 0, 400, 0.4, 400, '#3aa7d8'));
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, c = Math.cos(a), s = Math.sin(a), f = (r, y) => [+(c * r).toFixed(2), y, +(s * r).toFixed(2)];
    let [x, y, z] = f(11, -0.6); parts.push(mk('block', 'Island', x, y, z, 5, 1.2, 5, PAL[k % PAL.length])); parts.push(mk('coin', 'Coin', x, 1.6, z, 1, 1, 1, '#ffd23f'));
    [x, y, z] = f(16.5, -0.6); parts.push(mk('block', 'Stone', x, y, z, 3, 1.2, 3, '#bfe3ff')); parts.push(mk('coin', 'Coin', x, 1.6, z, 1, 1, 1, '#ffd23f'));
    [x, y, z] = f(22, 0.4); parts.push(mk('block', 'Far island', x, y, z, 6, 1.2, 6, PAL[(k + 3) % PAL.length]));
    parts.push(mk('coin', 'Coin', x - 1.2, 2.6, z, 1, 1, 1, '#ffd23f')); parts.push(mk('coin', 'Coin', x + 1.2, 2.6, z, 1, 1, 1, '#ffd23f'));
  }
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; parts.push(mk('coin', 'Coin', +(Math.cos(a) * 3).toFixed(2), 1.6, +(Math.sin(a) * 3).toFixed(2), 1, 1, 1, '#ffd23f')); }
  parts.push(mk('lava', 'Reef', 0, -1.9, 0, 400, 0.4, 400, '#ff8a3d', { collide: false }));
  return { parts, settings: { sky: '#bfe9ff', gravity: 34 }, script: `// Coin Cove: collect every coin to win.
const total = world.findAll('Coin').length;
ui.say('Find all ' + total + ' coins!', 3);
game.onCoin(() => {
  game.score = player.coins;
  if (player.coins >= total) game.win('Every coin found!');
});` };
}

function risingTide() {
  uid = 0; const parts = [];
  parts.push(mk('spawn', 'Spawn', 0, -0.6, 0, 10, 1.2, 10, '#6bcf7f'));
  const N = 30; let gx = 0, gz = 0, gy = 0;
  for (let i = 0; i < N; i++) {
    const a = i * 0.7, r = 9; const x = +(Math.cos(a) * r).toFixed(2), z = +(Math.sin(a) * r).toFixed(2), top = 0.9 + i * 1.1;
    parts.push(mk(i % 10 === 9 ? 'checkpoint' : 'block', i % 10 === 9 ? 'Rest stop' : 'Step', x, +(top - 0.6).toFixed(2), z, 4, 1.2, 4, i % 10 === 9 ? '#fff3a3' : PAL[i % PAL.length]));
    gx = x; gz = z; gy = top;
  }
  parts.push(mk('goal', 'Summit', gx * 0.5, gy + 1.4 - 0.6, gz * 0.5, 7, 1.2, 7, '#ffb703'));
  parts.push(mk('lava', 'Tide', 0, -6, 0, 160, 2, 160, '#ff5a3c', { collide: false }));
  return { parts, settings: { sky: '#ffd9b8', gravity: 34 }, script: `// Rising Tide: the lava climbs. Reach the summit first!
const tide = world.find('Tide');
let speed = 0.55;
ui.say('The tide is rising. Climb!', 3);
game.onTick((dt) => {
  tide.y += dt * speed;
});
game.every(20, () => { speed += 0.1; ui.say('The tide speeds up!', 1.5); });` };
}

function bouncePark() {
  uid = 0; const parts = [];
  parts.push(mk('spawn', 'Spawn', 0, -0.6, 0, 10, 1.2, 10, '#6bcf7f'));
  let x = 0, z = -9, top = 0;
  for (let i = 0; i < 9; i++) {
    const off = i % 2 ? 5 : -5; x = off;
    parts.push(mk('block', 'Bounce', x, top - 0.6 + 0.0, z, 4, 1.2, 4, '#ff4fa3'));
    z -= 9; top += 5.5;
    parts.push(mk('block', 'Landing', -off * 0.6, top - 0.6, z, 5, 1.2, 5, PAL[i % PAL.length]));
    if (i % 3 === 1) parts.push(mk('coin', 'Coin', -off * 0.6, top + 2, z, 1, 1, 1, '#ffd23f'));
    z -= 6;
  }
  parts.push(mk('goal', 'Finish', 0, top - 0.6 + 0.2, z - 2, 10, 1.2, 10, '#ffb703'));
  return { parts, settings: { sky: '#d7f0ff', gravity: 34 }, script: `// Bounce Park: pink pads launch you into the sky.
game.onStart(() => {
  for (const pad of world.findAll('Bounce')) {
    pad.onTouch((p) => p.launch(23));
  }
  ui.say('Pink pads = trampolines!', 3);
});` };
}

function template() {
  uid = 0;
  return {
    parts: [
      mk('spawn', 'Spawn', 0, -0.6, 0, 10, 1.2, 10, '#06d6a0'),
      mk('block', 'Platform', 0, 0.4, -10, 5, 1.2, 5, '#5fb8ff'),
      mk('block', 'Platform', 4, 1.4, -17, 5, 1.2, 5, '#ffd166'),
      mk('coin', 'Coin', 4, 4, -17, 1, 1, 1, '#ffd23f'),
      mk('goal', 'Finish', 0, 2.4, -26, 8, 1.2, 8, '#ffb703')
    ],
    settings: { sky: '#9fd8ff', gravity: 34 },
    script: `// Welcome to Groblox Studio! This script runs when your game starts.
// Try the Templates menu above for ready-made ideas, and open the API tab for everything you can do.
ui.say('Welcome to my game!', 3);

game.onCoin(() => {
  game.score += 1;
});`
  };
}

export const STARTER = template;
const mkGame = (id, title, creator, genre, desc, data, likes, dislikes, visits, born) => ({ id, title, creator, genre, desc, ...data, likes, dislikes, visits, created: born, official: creator === 'official' });

export function builtinGames() {
  return [
    mkGame('cubeway', 'Cubeway Obby', 'official', 'Obby', 'The classic: 48 floating blocks, moving platforms, lava and six checkpoints. Reach the golden arch.', obby(20241, PAL, 48, "ui.say('Reach the golden arch!', 3);"), 8421, 612, 128400, 1700000000000),
    mkGame('coincove', 'Coin Cove', 'official', 'Collect', 'Island hop around the cove and grab every coin before you leave. Made with a six-line Studio script.', coinCove(), 5310, 290, 61200, 1701000000000),
    mkGame('tide', 'Rising Tide', 'official', 'Survival', 'The lava is rising and it only speeds up. Spiral up the tower and reach the summit.', risingTide(), 6102, 840, 97300, 1702000000000),
    mkGame('bounce', 'Bounce Park', 'official', 'Obby', 'Pink trampolines launch you skyward. Great for practising your landings.', bouncePark(), 4120, 310, 40100, 1703000000000),
    mkGame('neon', 'Neon Steps', 'u2', 'Obby', 'A shorter, spicier obby in candy colours. Mind the lava.', obby(777, ['#00f5d4', '#f15bb5', '#fee440', '#9b5de5', '#00bbf9'], 36, ''), 2210, 400, 18800, 1704000000000),
    mkGame('skyhop', 'Sky Hop', 'u6', 'Obby', 'Long gaps, lots of movers. Not for the faint-hearted.', obby(4242, ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'], 60, ''), 1500, 520, 9400, 1705000000000)
  ];
}
