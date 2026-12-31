// The lobby: picture signs stand in an arc. Point at one and pull the trigger to play it.
import { E, IDENT, cube, gem, draw, drawPanel, drawPointers, m4mul, m4t, m4ts, m4rotY, rayHit, note, buzz, go, register } from './engine.js';
import { drawEnv, meadowTrees } from './env.js';
import { icon } from './icons.js';

const RADIUS = 2.8;
const signs = ['pop', 'rhythm', 'catch', 'pick', 'dino', 'run', 'ride'].map((name, i) => {
  const deg = -75 + i * 25;
  const a = deg * Math.PI / 180;
  return { name, tex: icon(name), pos: [Math.sin(a) * RADIUS, 1.05, -Math.cos(a) * RADIUS], yaw: -a, size: 0.74, grow: 0, hot: false };
});
// The roller coaster is fast, so its sign sits behind the player and above a small child's eye line.
signs.push({ name: 'coaster', tex: icon('coaster'), pos: [0, 1.9, 2.9], yaw: Math.PI, size: 0.7, grow: 0, hot: false });

const aimed = (h, s) => rayHit(h.pos, h.dir, s.pos, s.size * 0.62);

register('lobby', {
  update(dt) {
    for (const s of signs) {
      const hand = E.hands.find(h => aimed(h, s) > 0);
      if (hand && !s.hot) { note(72, 0.06, 0.08); buzz(hand, 0.3, 20); }
      s.hot = !!hand;
      s.grow += ((s.hot ? 1 : 0) - s.grow) * Math.min(1, dt * 12);
    }
  },
  fire(h) {
    let best = null, bestT = 1e9;
    for (const s of signs) { const t = aimed(h, s); if (t > 0 && t < bestT) { best = s; bestT = t; } }
    if (!best) return;
    note(67, 0.12, 0.2); note(72, 0.2, 0.2, 'triangle', 0.1);
    go(best.name);
  },
  draw() {
    drawEnv();
    draw(meadowTrees, IDENT);
    for (const s of signs) {
      const k = s.size * (1 + 0.18 * s.grow);
      if (s.pos[1] < 1.5) draw(cube, m4ts([s.pos[0], s.pos[1] / 2 - 0.2, s.pos[2]], [0.06, s.pos[1] - 0.4, 0.06]), [0.55, 0.4, 0.25]);
      drawPanel(s.tex, m4mul(m4t(s.pos), m4mul(m4rotY(s.yaw), m4ts([0, 0, 0], [k, k, 1]))), 1 + 0.25 * s.grow);
    }
    // Every finished round adds a star to the row above the signs.
    const n = Math.min(E.stars, 30);
    for (let i = 0; i < n; i++) {
      const a = (-70 + 140 * (n === 1 ? 0.5 : i / (n - 1))) * Math.PI / 180;
      const m = m4mul(m4t([Math.sin(a) * 3.2, 2.1 + Math.sin(E.time * 2 + i) * 0.04, -Math.cos(a) * 3.2]), m4mul(m4rotY(E.time + i), m4ts([0, 0, 0], [0.09, 0.09, 0.03])));
      draw(gem, m, [1, 0.85, 0.2], true);
    }
    drawPointers();
  },
});
