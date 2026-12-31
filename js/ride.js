// Balloon Ride: a slow hot-air balloon trip in one big circle over a pond, a village and some sheep.
// The basket never turns and never goes faster than a brisk walk, which keeps the motion gentle.
// Sweeping a pointer across a star collects it. No trigger is needed.
import { E, IDENT, MeshBuilder, gem, draw, drawPointers, m4mul, m4t, m4ts, m4rotY, rng, rayHit, smooth, note, scaleNote, buzz, burst, setWind, finish, register } from './engine.js';
import { drawEnv, addTrees } from './env.js';

const R = 30, CENTER = [0, 0, -R], HEIGHT = 12, TRIP = 100;
const pathPoint = a => [R * Math.sin(a), 0, -R + R * Math.cos(a)];

const land = (() => {
  const mb = new MeshBuilder(), rand = rng(21);
  const fromCenter = (x, z) => Math.hypot(x - CENTER[0], z - CENTER[2]);
  addTrees(mb, (x, z) => Math.hypot(x, z) < 8 || fromCenter(x, z) < R + 7, 300, 5);
  mb.disk([CENTER[0], 0.03, CENTER[2]], 9, 20, [0.25, 0.55, 0.9]);
  const WALLS = [[0.95, 0.9, 0.8], [0.98, 0.8, 0.6], [0.8, 0.9, 0.98], [0.98, 0.75, 0.75]];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 6.28 + 0.4, d = 15 + rand() * 6, x = CENTER[0] + Math.cos(a) * d, z = CENTER[2] + Math.sin(a) * d;
    mb.abox([x, 1.3, z], 1.6, 1.3, 1.6, WALLS[i % WALLS.length]);
    mb.cone([x, 2.6, z], 2.6, 1.8, 4, [0.8, 0.25, 0.2]);
    mb.abox([x, 0.6, z + 1.62], 0.35, 0.6, 0.02, [0.45, 0.3, 0.2]);
  }
  for (let i = 0; i < 16; i++) { // sheep
    const a = rand() * 6.28, d = 11 + rand() * 12, x = CENTER[0] + Math.cos(a) * d, z = CENTER[2] + Math.sin(a) * d;
    mb.sphere(5, 8, () => [0.97, 0.97, 0.95], [x, 0.45, z], [0.55, 0.38, 0.38]);
    mb.sphere(4, 6, () => [0.2, 0.2, 0.22], [x + 0.55, 0.55, z], [0.18, 0.18, 0.16]);
  }
  return mb.build();
})();
const craft = (() => {
  const mb = new MeshBuilder(), WICKER = [0.72, 0.5, 0.26];
  mb.abox([0, 0.02, 0], 0.55, 0.02, 0.55, [0.5, 0.34, 0.18]);
  for (const [dx, dz, hx, hz] of [[0.55, 0, 0.03, 0.55], [-0.55, 0, 0.03, 0.55], [0, 0.55, 0.55, 0.03], [0, -0.55, 0.55, 0.03]])
    mb.abox([dx, 0.27, dz], hx, 0.25, hz, WICKER);
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    mb.box([sx * 0.72, 1.75, sz * 0.72], [0.015, 0, 0], [0, 0, 0.015], [sx * 0.17, 1.25, sz * 0.17], [0.9, 0.9, 0.85]);
  mb.sphere(10, 16, v => (Math.floor((Math.atan2(v[2], v[0]) + Math.PI) / 6.2832 * 8) % 2 ? [0.95, 0.25, 0.3] : [1, 0.82, 0.2]), [0, 5.4, 0], [2.4, 2.8, 2.4]);
  return mb.build();
})();

let t = 0, prog = 0, stars = [], got = 0, done = false;
// Fraction of the trip covered after `u` of its time: a short ramp up, steady drift, a short ramp down.
function eased(u) {
  const r = 0.05;
  if (u < r) return u * u / (2 * r) / (1 - r);
  if (u > 1 - r) return 1 - (1 - u) * (1 - u) / (2 * r) / (1 - r);
  return (u - r / 2) / (1 - r);
}
function position() {
  const p = pathPoint(prog * 6.2832);
  p[1] = 0.15 + HEIGHT * smooth(0, 0.2, prog) * (1 - smooth(0.8, 1, prog));
  return p;
}
function collect(s, hand) {
  s.alive = false; got++;
  note(scaleNote(got), 0.3, 0.2); note(scaleNote(got) + 12, 0.3, 0.12, 'triangle', 0.08);
  burst(s.p, [1, 0.9, 0.3], 12, 2);
  buzz(hand, 0.6, 50);
}

register('ride', {
  enter() {
    t = 0; prog = 0; got = 0; done = false;
    const rand = rng(8);
    stars = [];
    for (let i = 0; i < 22; i++) {
      const a = (0.2 + 0.6 * i / 21) * 6.2832, d = R + (i % 2 ? 1 : -1) * (3 + rand() * 2.5);
      stars.push({ p: [d * Math.sin(a), HEIGHT + 0.6 + rand() * 2.2, -R + d * Math.cos(a)], alive: true });
    }
    setWind(0.07);
  },
  exit() { setWind(0); },
  rig() { return m4t(position()); },
  update(dt) {
    t += dt;
    prog = eased(Math.min(1, t / TRIP));
    if (t >= TRIP && !done) { done = true; finish(3); }
    for (const s of stars) {
      if (!s.alive) continue;
      const hand = E.hands.find(h => { const d = rayHit(h.pos, h.dir, s.p, 0.8); return d > 0 && d < 16; });
      if (hand) collect(s, hand);
    }
  },
  draw() {
    drawEnv();
    draw(land, IDENT);
    draw(craft, m4t(position()));
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      if (s.alive) draw(gem, m4mul(m4t(s.p), m4mul(m4rotY(E.time * 1.5 + i), m4ts([0, 0, 0], [0.45, 0.45, 0.15]))), [1, 0.86, 0.2], true);
    }
    drawPointers(16);
  },
});
export const rideDebug = { get prog() { return prog; }, get stars() { return stars; }, get got() { return got; } };
