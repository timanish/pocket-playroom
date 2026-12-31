// Dino Race: run on the spot to move down the path, and beat the little dinosaur to the finish arch.
// Speed comes from how much the player's arms swing and head bobs, so real running makes it faster
// and standing still slows to a gentle drift. The path is straight and the view never turns.
import { E, IDENT, MeshBuilder, gem, draw, drawMitts, m4mul, m4t, m4ts, m4rotY, sub, len, clamp, smooth, note, tone, scaleNote, burst, setWind, finish, register } from './engine.js';
import { drawEnv, addTrees } from './env.js';
import { drawWalker, addLongneck } from './dinos.js';

const FINISH = 60, TOP_SPEED = 3.6, DRIFT = 0.35;

const course = (() => {
  const mb = new MeshBuilder();
  mb.quad([-1.5, 0.01, -80], [-1.5, 0.01, 4], [1.5, 0.01, 4], [1.5, 0.01, -80], [0, 1, 0], [0.86, 0.76, 0.56]);
  for (const x of [-1.5, 1.5]) mb.quad([x - 0.05, 0.02, -80], [x - 0.05, 0.02, 4], [x + 0.05, 0.02, 4], [x + 0.05, 0.02, -80], [0, 1, 0], [1, 1, 1]);
  const arch = (z, col) => {
    for (const x of [-1.7, 1.7]) mb.abox([x, 1.3, z], 0.08, 1.3, 0.08, [0.95, 0.95, 0.95]);
    for (let i = 0; i < 10; i++) mb.abox([-1.53 + i * 0.34, 2.45, z], 0.17, 0.17, 0.03, col(i));
  };
  arch(-2, () => [0.3, 0.8, 0.4]);
  arch(-FINISH, i => (i % 2 ? [0.1, 0.1, 0.1] : [1, 1, 1]));
  const FLAGS = [[1, 0.3, 0.35], [1, 0.8, 0.2], [0.3, 0.7, 1], [0.6, 0.9, 0.4]];
  for (let z = -8, i = 0; z > -FINISH; z -= 8, i++) for (const x of [-2.1, 2.1]) {
    mb.abox([x, 0.7, z], 0.025, 0.7, 0.025, [0.9, 0.9, 0.9]);
    mb.cone([x, 1.4, z], 0.16, 0.3, 4, FLAGS[i % FLAGS.length]);
  }
  addLongneck(mb, [-8, 0, -FINISH - 6], 0.9, [0.4, 0.7, 0.85]);
  addTrees(mb, x => Math.abs(x) < 5, 300, 9);
  return mb.build();
})();

let dist = 0, speed = 0, act = 0, t = 0, stepAt = 0, prev = null, stars = [], got = 0, done = false, fake = -1;
// The rival stays a little ahead to give the player something to chase, then tires near the end.
const rivalDist = () => dist + 1.3 - 2.6 * smooth(0.65, 1, dist / FINISH);

register('run', {
  enter() {
    dist = 0; speed = 0; act = 0; t = 0; stepAt = 0; prev = null; got = 0; done = false;
    stars = [];
    for (let d = 5, i = 0; d < FINISH - 2; d += 3, i++) stars.push({ d, x: i % 2 ? 0.45 : -0.45, alive: true });
  },
  exit() { setWind(0); },
  rig() { return m4t([0, 0, -dist]); },
  update(dt) {
    t += dt;
    // How hard is the player moving? Arm swing relative to the head, plus the head's own bounce.
    const r = E.ref, now = { y: r.head[1], rel: r.hands.map(h => sub(h, r.head)) };
    let raw = 0;
    if (prev && dt > 0) {
      const n = Math.min(now.rel.length, prev.rel.length);
      for (let i = 0; i < n; i++) raw += len(sub(now.rel[i], prev.rel[i])) / dt * 0.5 / n;
      raw += Math.abs(now.y - prev.y) / dt * 3;
    }
    prev = now;
    act += ((fake >= 0 ? fake : raw) - act) * Math.min(1, dt * 4);
    if (!done) {
      const want = Math.max(clamp((act - 0.2) * 1.7, 0, TOP_SPEED), t > 4 ? DRIFT : 0);
      speed += (want - speed) * Math.min(1, dt * 3);
      dist = Math.min(FINISH, dist + speed * dt);
      if (dist - stepAt > 0.8) { stepAt = dist; tone(120, 0.04, 0.07, 'sine'); }
      for (const s of stars) if (s.alive && dist >= s.d - 0.2) {
        s.alive = false; got++;
        note(scaleNote(got), 0.2, 0.16);
        burst([s.x, 0.95, -s.d], [1, 0.9, 0.3], 8, 1.6);
      }
      if (dist >= FINISH) { done = true; speed = 0; finish(3); }
    }
    setWind(Math.min(0.25, speed / TOP_SPEED * 0.22));
  },
  draw() {
    drawEnv();
    draw(course, IDENT);
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      if (s.alive) draw(gem, m4mul(m4t([s.x, 0.95, -s.d]), m4mul(m4rotY(E.time * 2 + i), m4ts([0, 0, 0], [0.16, 0.16, 0.05]))), [1, 0.86, 0.2], true);
    }
    drawWalker([-1.05, 0, -rivalDist()], [0.4, 0.85, 0.45], 0, Math.PI, 0.8, done ? 0 : Math.max(0.3, speed / 2));
    drawMitts();
  },
});
export const runDebug = { get dist() { return dist; }, get speed() { return speed; }, get got() { return got; }, set fake(v) { fake = v; }, FINISH };
