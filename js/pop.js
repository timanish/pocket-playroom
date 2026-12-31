// Balloon Pop: balloons drift up from the meadow. Point and pull the trigger to pop them.
// There is nothing to lose. The round lasts 90 seconds.
import { E, IDENT, WHITE, cube, ball, draw, drawPointers, m4ts, rayHit, note, scaleNote, buzz, burst, finish, register } from './engine.js';
import { drawEnv, meadowTrees } from './env.js';

const COLORS = [[1, 0.25, 0.3], [1, 0.8, 0.15], [0.3, 0.75, 1], [0.55, 0.9, 0.35], [0.95, 0.45, 0.9], [1, 0.55, 0.15]];
const GOLD = [1, 0.84, 0.1];
const ROUND = 90;
let balloons = [], t = 0, spawn = 0, pops = 0, done = false;

register('pop', {
  enter() { balloons = []; t = 0; spawn = 0; pops = 0; done = false; },
  update(dt) {
    t += dt; spawn -= dt;
    if (!done && spawn <= 0 && balloons.length < 14) {
      spawn = 0.7;
      const a = (Math.random() * 160 - 80) * Math.PI / 180, d = 2.5 + Math.random() * 4.5, gold = Math.random() < 0.1;
      balloons.push({ p: [Math.sin(a) * d, 0.3, -Math.cos(a) * d], v: 0.35 + Math.random() * 0.3, r: 0.38 + Math.random() * 0.1, ph: Math.random() * 6.28, gold, col: gold ? GOLD : COLORS[Math.floor(Math.random() * COLORS.length)] });
    }
    for (let i = balloons.length - 1; i >= 0; i--) {
      const b = balloons[i];
      b.p[1] += b.v * dt;
      b.p[0] += Math.sin(E.time + b.ph) * 0.12 * dt;
      if (b.p[1] > 7) balloons.splice(i, 1);
    }
    if (!done && t > ROUND) { done = true; finish(2); }
  },
  fire(h) {
    let best = -1, bestT = 1e9;
    balloons.forEach((b, i) => { const d = rayHit(h.pos, h.dir, b.p, b.r + 0.3); if (d > 0 && d < bestT) { best = i; bestT = d; } });
    if (best < 0) { note(48, 0.05, 0.06, 'square'); return; }
    const b = balloons.splice(best, 1)[0];
    pops++;
    burst(b.p, b.col, b.gold ? 22 : 12, b.gold ? 3.2 : 2.2);
    note(scaleNote(pops), 0.25, 0.22);
    if (b.gold) { note(scaleNote(pops) + 12, 0.3, 0.18, 'triangle', 0.1); note(scaleNote(pops) + 19, 0.4, 0.18, 'triangle', 0.2); }
    buzz(h, b.gold ? 1 : 0.7, b.gold ? 120 : 60);
  },
  draw() {
    drawEnv();
    draw(meadowTrees, IDENT);
    for (const b of balloons) {
      draw(ball, m4ts(b.p, [b.r, b.r * 1.2, b.r]), b.col, b.gold);
      draw(cube, m4ts([b.p[0], b.p[1] - b.r * 1.2 - 0.3, b.p[2]], [0.012, 0.6, 0.012]), WHITE, true);
    }
    drawPointers();
  },
});
export const popDebug = { get balloons() { return balloons; }, get pops() { return pops; } };
