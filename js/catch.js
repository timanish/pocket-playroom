// Apple Catch: apples drop slowly from the tree overhead. Each hand carries a basket.
// Caught apples pile up in the crate. Dropped ones just roll away. The round lasts 75 seconds.
import { E, IDENT, MeshBuilder, ball, draw, m4t, m4ts, note, tone, scaleNote, buzz, burst, finish, register } from './engine.js';
import { drawEnv, meadowTrees } from './env.js';

const RED = [0.95, 0.2, 0.2], GOLD = [1, 0.84, 0.1], WOOD = [0.62, 0.42, 0.22];
const ROUND = 75, FALL = 0.8, CRATE = [1.0, 0, -0.9];

const scenery = (() => {
  const mb = new MeshBuilder();
  mb.abox([0, 1.2, -1.6], 0.22, 1.2, 0.22, [0.42, 0.28, 0.16]);
  const leaf = v => [0.16 + 0.08 * v[1], 0.55 + 0.12 * v[1], 0.2];
  mb.sphere(6, 10, leaf, [0, 3.2, -0.9], [1.9, 1.0, 1.7]);
  mb.sphere(6, 10, leaf, [-1.3, 2.9, -1.4], [1.2, 0.8, 1.2]);
  mb.sphere(6, 10, leaf, [1.3, 2.9, -1.4], [1.2, 0.8, 1.2]);
  // Crate for the caught apples.
  const [cx, , cz] = CRATE;
  mb.abox([cx, 0.02, cz], 0.32, 0.02, 0.32, WOOD);
  for (const [dx, dz, hx, hz] of [[0.32, 0, 0.02, 0.32], [-0.32, 0, 0.02, 0.32], [0, 0.32, 0.32, 0.02], [0, -0.32, 0.32, 0.02]])
    mb.abox([cx + dx, 0.14, cz + dz], hx, 0.14, hz, WOOD);
  return mb.build();
})();
const basket = (() => {
  const mb = new MeshBuilder();
  mb.abox([0, -0.06, 0], 0.16, 0.012, 0.16, WOOD);
  for (const [dx, dz, hx, hz] of [[0.16, 0, 0.012, 0.16], [-0.16, 0, 0.012, 0.16], [0, 0.16, 0.16, 0.012], [0, -0.16, 0.16, 0.012]])
    mb.abox([dx, 0, dz], hx, 0.07, hz, [0.75, 0.52, 0.28]);
  return mb.build();
})();

let t = 0, spawn = 0, apples = [], caught = 0, score = 0, done = false;

register('catch', {
  enter() { t = 0; spawn = 1; apples = []; caught = 0; score = 0; done = false; },
  update(dt) {
    t += dt; spawn -= dt;
    if (!done && spawn <= 0) {
      spawn = 1.5;
      const gold = Math.random() < 0.12;
      apples.push({ p: [E.head.pos[0] + Math.random() * 0.9 - 0.45, Math.min(2.2, E.head.pos[1] + 1.0), E.head.pos[2] - 0.2 - Math.random() * 0.35], gold, rest: 0 });
    }
    for (let i = apples.length - 1; i >= 0; i--) {
      const a = apples[i];
      if (a.rest > 0) { a.rest -= dt; if (a.rest <= 0) apples.splice(i, 1); continue; }
      a.p[1] -= FALL * dt;
      const hand = E.hands.find(h => Math.abs(a.p[0] - h.pos[0]) < 0.2 && Math.abs(a.p[2] - h.pos[2]) < 0.2 && a.p[1] > h.pos[1] - 0.1 && a.p[1] < h.pos[1] + 0.15);
      if (hand) {
        caught++; score += a.gold ? 3 : 1;
        note(scaleNote(caught), 0.25, 0.2);
        if (a.gold) note(scaleNote(caught) + 12, 0.35, 0.18, 'triangle', 0.1);
        burst(a.p, a.gold ? GOLD : RED, a.gold ? 16 : 6, 1.4);
        buzz(hand, 0.7, 50);
        apples.splice(i, 1);
      } else if (a.p[1] < 0.07) { a.p[1] = 0.07; a.rest = 2; tone(110, 0.08, 0.08, 'sine'); }
    }
    if (!done && t > ROUND) { done = true; finish(2); }
  },
  draw() {
    drawEnv();
    draw(meadowTrees, IDENT);
    draw(scenery, IDENT);
    for (const a of apples) draw(ball, m4ts(a.p, [0.075, 0.07, 0.075]), a.gold ? GOLD : RED, a.gold);
    for (let i = 0; i < Math.min(caught, 48); i++)
      draw(ball, m4ts([CRATE[0] + (i % 4 - 1.5) * 0.14, 0.11 + Math.floor(i / 16) * 0.13, CRATE[2] + (Math.floor(i / 4) % 4 - 1.5) * 0.14], [0.07, 0.065, 0.07]), RED);
    for (const h of E.hands) draw(basket, m4t(h.pos));
  },
});
export const catchDebug = { get apples() { return apples; }, get caught() { return caught; } };
