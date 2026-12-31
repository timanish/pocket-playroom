// Apple Picking: apples hang on bushes all around the player, some high and some low.
// Touch an apple to pick it, then carry it to the basket in front. There are no buttons to press.
// Reaching, stretching and bending are the whole game. The round lasts 90 seconds.
import { E, IDENT, MeshBuilder, ball, cube, draw, drawMitts, m4t, m4ts, add, mul, len, sub, clamp, note, scaleNote, buzz, burst, finish, register } from './engine.js';
import { drawEnv, meadowTrees } from './env.js';

const RED = [0.95, 0.2, 0.2], GOLD = [1, 0.84, 0.1], LEAF = [0.2, 0.62, 0.25], WOOD = [0.62, 0.42, 0.22];
const ROUND = 90, REGROW = 3.5, TOUCH = 0.15;
// Each spot: angle around the player in degrees, distance, and height relative to the player's eyes.
const SPOTS = [[-100, 0.6, -0.35], [-72, 0.62, 0.05], [-46, 0.6, -0.5], [-24, 0.66, 0.22], [24, 0.66, 0.18],
  [46, 0.6, -0.45], [72, 0.62, 0.0], [100, 0.6, -0.3], [0, 0.6, 0.36]];

const basketMesh = (() => {
  const mb = new MeshBuilder();
  mb.abox([0, -0.2, 0], 0.16, 0.2, 0.16, [0.45, 0.32, 0.2]); // stump
  mb.abox([0, 0.01, 0], 0.24, 0.012, 0.24, WOOD);
  for (const [dx, dz, hx, hz] of [[0.24, 0, 0.012, 0.24], [-0.24, 0, 0.012, 0.24], [0, 0.24, 0.24, 0.012], [0, -0.24, 0.24, 0.012]])
    mb.abox([dx, 0.09, dz], hx, 0.09, hz, [0.75, 0.52, 0.28]);
  return mb.build();
})();

let t = 0, apples = [], basket = [0, 0.4, -0.5], count = 0, done = false;

register('pick', {
  enter() {
    t = 0; count = 0; done = false;
    const [cx, eye, cz] = [E.head.pos[0], clamp(E.head.pos[1], 0.8, 1.9), E.head.pos[2]];
    basket = [cx, eye - 0.62, cz - 0.52];
    apples = SPOTS.map(([deg, r, dh], i) => {
      const a = deg * Math.PI / 180, gold = i === SPOTS.length - 1;
      return { home: [cx + Math.sin(a) * r, eye + dh, cz - Math.cos(a) * r], out: [Math.sin(a), 0, -Math.cos(a)], gold, grow: 1, holder: null, wait: 0 };
    });
  },
  update(dt) {
    t += dt;
    for (const a of apples) {
      if (a.wait > 0) { a.wait -= dt; if (a.wait <= 0) a.grow = 0; continue; }
      a.grow = Math.min(1, a.grow + dt * 1.5);
      if (a.holder) {
        const h = E.hands.find(x => x.src === a.holder);
        if (!h) { a.holder = null; continue; } // lost sight of that hand: the apple goes back to its bush
        if (Math.hypot(h.pos[0] - basket[0], h.pos[2] - basket[2]) < 0.26 && h.pos[1] < basket[1] + 0.45) {
          a.holder = null; a.wait = REGROW; count += a.gold ? 3 : 1;
          note(scaleNote(count), 0.25, 0.2);
          if (a.gold) note(scaleNote(count) + 12, 0.35, 0.18, 'triangle', 0.1);
          burst(add(basket, [0, 0.2, 0]), a.gold ? GOLD : RED, a.gold ? 16 : 8, 1.5);
          buzz(h, 0.8, 60);
        }
      } else if (a.grow >= 1) {
        const h = E.hands.find(x => len(sub(x.pos, a.home)) < TOUCH && !apples.some(o => o.holder === x.src));
        if (h) { a.holder = h.src; note(79, 0.08, 0.15); buzz(h, 0.5, 30); }
      }
    }
    if (!done && t > ROUND) { done = true; finish(2); }
  },
  draw() {
    drawEnv();
    draw(meadowTrees, IDENT);
    for (const a of apples) {
      const stem = add(a.home, mul(a.out, 0.17));
      draw(cube, m4ts([stem[0], stem[1] / 2, stem[2]], [0.035, stem[1], 0.035]), [0.42, 0.28, 0.16]);
      draw(ball, m4ts(add(stem, [0, 0.03, 0]), [0.19, 0.17, 0.19]), LEAF);
      if (a.wait > 0) continue;
      const h = a.holder && E.hands.find(x => x.src === a.holder);
      const p = h ? add(h.pos, mul(h.dir, 0.05)) : a.home, k = 0.07 * a.grow;
      draw(ball, m4ts(p, [k, k * 0.93, k]), a.gold ? GOLD : RED, a.gold);
    }
    draw(basketMesh, m4t(basket));
    for (let i = 0; i < Math.min(count, 14); i++) {
      const ang = i * 2.4, r = 0.05 + 0.012 * i;
      draw(ball, m4ts([basket[0] + Math.cos(ang) * Math.min(r, 0.16), basket[1] + 0.07 + 0.008 * i, basket[2] + Math.sin(ang) * Math.min(r, 0.16)], [0.06, 0.056, 0.06]), RED);
    }
    drawMitts();
  },
});
export const pickDebug = { get apples() { return apples; }, get count() { return count; }, get basket() { return basket; } };
