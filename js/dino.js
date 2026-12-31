// Dino Dash: friendly dinosaurs come down the path toward the player.
// Flyers glide in at head height, so duck under them. Little walkers trot along the ground, so hop over them.
// An arrow above each one shows which way to move. Nothing ever hits the player:
// a flyer that is not ducked swoops up and over, and a walker just trots past.
import { E, IDENT, MeshBuilder, draw, drawPanel, drawMitts, m4mul, m4t, m4ts, add, clamp, note, tone, buzz, burst, finish, register } from './engine.js';
import { drawEnv, meadowTrees } from './env.js';
import { icon } from './icons.js';
import { drawFlyer, drawWalker, addLongneck } from './dinos.js';

const ROUND = 75, LEAD = 3, SPEED = 3, START = 13, GAP = 3.4;
const COLORS = [[0.25, 0.8, 0.75], [1, 0.6, 0.2], [0.7, 0.5, 0.95], [0.5, 0.85, 0.35], [1, 0.5, 0.65]];
const upArrow = icon('up'), downArrow = icon('down');

const land = (() => {
  const mb = new MeshBuilder();
  mb.quad([-0.7, 0.01, -15], [-0.7, 0.01, 1], [0.7, 0.01, 1], [0.7, 0.01, -15], [0, 1, 0], [0.86, 0.76, 0.56]);
  addLongneck(mb, [-6.5, 0, -10], 0.8, [0.35, 0.72, 0.5]);
  addLongneck(mb, [7, 0, -10], 0.5, [0.55, 0.78, 0.4]);
  mb.cone([60, -2, -300], 90, 80, 10, [0.45, 0.38, 0.36]); // volcano
  mb.cone([60, 58, -300], 24, 21, 10, [1, 0.45, 0.15]);
  return mb.build();
})();

let t = 0, spawn = 0, mobs = [], eye = 1.1, cx = 0, cz = 0, score = 0, made = 0, done = false;
const place = m => [cx, m.kind === 'fly' ? eye - 0.03 + m.lift : 0, cz - m.d];

function cheer(m) {
  score++;
  [0, 4, 7].forEach((s, i) => note(72 + s, 0.25, 0.2, 'triangle', i * 0.08));
  burst(add(E.head.pos, [0, 0.1, -0.8]), m.col, 14, 2.4);
  for (const h of E.hands) buzz(h, 0.8, 80);
}

register('dino', {
  enter() { t = 0; spawn = LEAD; mobs = []; score = 0; made = 0; done = false; cx = E.head.pos[0]; cz = E.head.pos[2]; eye = clamp(E.head.pos[1], 0.7, 1.9); },
  update(dt) {
    t += dt; spawn -= dt;
    const head = E.head.pos[1];
    if (t < LEAD) eye = clamp(Math.max(eye, head), 0.7, 1.9); // standing height, measured before the first dino arrives
    if (!done && spawn <= 0 && t < ROUND - 5) {
      spawn = GAP;
      const kind = made < 2 ? (made ? 'walk' : 'fly') : Math.random() < 0.55 ? 'fly' : 'walk';
      mobs.push({ kind, d: START, lift: 0, lifted: false, top: 0, judged: false, col: COLORS[made % COLORS.length], phase: Math.random() * 6 });
      made++;
    }
    for (let i = mobs.length - 1; i >= 0; i--) {
      const m = mobs[i];
      m.d -= SPEED * dt;
      if (m.kind === 'fly') {
        if (!m.lifted && m.d < 1.2 && m.d > -0.4 && head > eye * 0.78) { m.lifted = true; tone(196, 0.18, 0.12, 'square'); }
        m.lift += ((m.lifted ? 0.62 : 0) - m.lift) * Math.min(1, dt * 9);
        if (!m.judged && m.d < -0.4) { m.judged = true; if (!m.lifted) cheer(m); }
      } else {
        if (Math.abs(m.d) < 0.7) m.top = Math.max(m.top, head);
        if (!m.judged && m.d < -0.7) { m.judged = true; if (m.top > eye + 0.06) cheer(m); else tone(330, 0.1, 0.1, 'sine'); }
      }
      if (m.d < -5) mobs.splice(i, 1);
    }
    if (!done && t > ROUND && !mobs.length) { done = true; finish(2); }
  },
  draw() {
    drawEnv();
    draw(meadowTrees, IDENT);
    draw(land, m4t([cx, 0, cz]));
    for (const m of mobs) {
      const p = place(m);
      if (m.kind === 'fly') drawFlyer(p, m.col, m.phase);
      else drawWalker(p, m.col, m.phase);
      if (m.d > 0.8) {
        const bob = Math.sin(E.time * 5 + m.phase) * 0.05, up = m.kind === 'walk';
        drawPanel(up ? upArrow : downArrow, m4mul(m4t([p[0], (up ? 0.95 : p[1] + 0.5) + bob, p[2]]), m4ts([0, 0, 0], [0.34, 0.34, 1])));
      }
    }
    drawMitts();
  },
});
export const dinoDebug = { get mobs() { return mobs; }, get score() { return score; }, get made() { return made; }, get eye() { return eye; } };
