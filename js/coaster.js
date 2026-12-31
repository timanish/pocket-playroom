// Roller Coaster: the fast ride, meant for older children and adults.
// Pull the trigger in the station to start, then pop balloons on the way round.
import { E, IDENT, WHITE, MeshBuilder, ball, draw, drawPanel, drawPointers, makeTex, m4mul, m4basis, m4t, m4ts, m4rotX,
  add, sub, mul, dot, cross, len, norm, lerp3, smooth, rng, rayHit, note, tone, buzz, burst, setWind, go, register } from './engine.js';
import { drawEnv, addTrees } from './env.js';

// ---------------------------------------------------------------- track
// Closed Catmull-Rom loop. The station sits at the origin and the ride heads along +x.
const CP = [
  [0, 2.5, 0], [20, 2.5, 0], [40, 6.5, 0], [70, 30, 0], [85, 30, -12], [80, 28, -30],
  [60, 7, -38], [40, 4, -40], [20, 16, -44], [0, 5, -46], [-20, 12, -40], [-40, 5, -28],
  [-48, 6, -8], [-40, 8, 10], [-25, 4.5, 14], [-14, 2.8, 3],
].map(p => [p[0] * 1.5, 2.5 + (p[1] - 2.5) * 1.3, p[2] * 1.5]);
const SEG = 80, N = CP.length * SEG;
const LIFT_FROM = 1.0, LIFT_TO = 3.3, BRAKE_FROM = 14.0;
function catmull(p0, p1, p2, p3, t) {
  const o = [0, 0, 0], t2 = t * t, t3 = t2 * t;
  for (let k = 0; k < 3; k++)
    o[k] = 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
  return o;
}
const TP = [], TF = [], TR = [], TU = [], cum = new Float32Array(N + 1);
{
  const n = CP.length;
  for (let i = 0; i < N; i++) {
    const s = Math.floor(i / SEG);
    TP.push(catmull(CP[(s + n - 1) % n], CP[s], CP[(s + 1) % n], CP[(s + 2) % n], (i % SEG) / SEG));
  }
  for (let i = 0; i < N; i++) cum[i + 1] = cum[i] + len(sub(TP[(i + 1) % N], TP[i]));
  const R0 = [];
  for (let i = 0; i < N; i++) {
    TF.push(norm(sub(TP[(i + 1) % N], TP[(i + N - 1) % N])));
    R0.push(norm(cross(TF[i], [0, 1, 0])));
  }
  const kap = new Float32Array(N); // lateral curvature, positive when turning right
  for (let i = 0; i < N; i++) {
    const ip = (i + 1) % N, im = (i + N - 1) % N;
    kap[i] = dot(sub(TF[ip], TF[im]), R0[i]) / len(sub(TP[ip], TP[im]));
  }
  const W = 30;
  for (let i = 0; i < N; i++) {
    let a = 0;
    for (let k = -W; k <= W; k++) a += kap[(i + k + N) % N];
    a /= 2 * W + 1;
    const uu = i / SEG, level = Math.min(smooth(0.8, 1.8, uu), 1 - smooth(14.4, 15.4, uu)); // keep the station flat
    const b = -level * Math.max(-0.5, Math.min(0.5, Math.atan(a * 13 * 13 / 9.81))); // lean into the turn
    const U0 = cross(R0[i], TF[i]), c = Math.cos(b), s = Math.sin(b);
    TR.push(add(mul(R0[i], c), mul(U0, s)));
    TU.push(sub(mul(U0, c), mul(R0[i], s)));
  }
}
const TRACK_LEN = cum[N];
function frameAt(s) {
  s = ((s % TRACK_LEN) + TRACK_LEN) % TRACK_LEN;
  let lo = 0, hi = N - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid - 1; }
  const i = lo, j = (i + 1) % N, t = (s - cum[i]) / Math.max(1e-6, cum[i + 1] - cum[i]);
  return { P: lerp3(TP[i], TP[j], t), F: norm(lerp3(TF[i], TF[j], t)), R: norm(lerp3(TR[i], TR[j], t)), U: norm(lerp3(TU[i], TU[j], t)), u: (i + t) / SEG };
}

// ---------------------------------------------------------------- meshes
const park = (() => {
  const mb = new MeshBuilder();
  const STEP = 3, RAIL = [0.80, 0.12, 0.12], STEEL = [0.55, 0.57, 0.62], TIE = [0.35, 0.25, 0.18];
  for (let i = 0; i < N; i += STEP) {
    const j = (i + STEP) % N, mid = lerp3(TP[i], TP[j], 0.5), half = mul(sub(TP[j], TP[i]), 0.53);
    const R = norm(lerp3(TR[i], TR[j], 0.5)), U = norm(lerp3(TU[i], TU[j], 0.5));
    for (const side of [-1, 1]) mb.box(add(mid, mul(R, side * 0.5)), mul(R, 0.05), mul(U, 0.05), half, RAIL);
    mb.box(sub(mid, mul(U, 0.26)), mul(R, 0.1), mul(U, 0.1), half, STEEL);
    mb.box(sub(TP[i], mul(TU[i], 0.1)), mul(TR[i], 0.62), mul(TU[i], 0.04), mul(TF[i], 0.09), TIE);
    if (i % (STEP * 8) === 0 && TP[i][1] > 3.4) {
      const top = TP[i][1] - 0.35;
      mb.abox([TP[i][0], top / 2, TP[i][2]], 0.13, top / 2, 0.13, STEEL);
    }
  }
  for (const z of [-2.1, 2.1]) mb.abox([4, 1.45, z], 9, 1.45, 0.95, [0.72, 0.70, 0.66]); // platforms
  mb.abox([4, 6.3, 0], 10, 0.12, 3.5, [0.85, 0.25, 0.2]); // roof
  for (const x of [-4, 12]) for (const z of [-2.8, 2.8]) mb.abox([x, 4.55, z], 0.1, 1.65, 0.1, [0.9, 0.9, 0.9]);
  const coarse = [];
  for (let i = 0; i < N; i += 8) coarse.push(TP[i]);
  addTrees(mb, (x, z) => coarse.some(p => Math.hypot(p[0] - x, p[2] - z) < 7), 300, 7);
  return mb.build();
})();
const cart = (() => {
  const mb = new MeshBuilder(), RED = [0.86, 0.16, 0.18];
  mb.abox([0, -0.05, -0.2], 0.55, 0.05, 0.9, [0.16, 0.17, 0.2]);
  for (const sx of [-1, 1]) mb.abox([sx * 0.55, 0.3, -0.2], 0.04, 0.3, 0.9, RED);
  mb.abox([0, 0.35, -1.1], 0.59, 0.4, 0.05, RED);
  mb.abox([0, 0.45, 0.7], 0.59, 0.5, 0.05, RED);
  mb.abox([0, 0.2, -1.35], 0.4, 0.22, 0.22, [0.95, 0.8, 0.2]);
  mb.abox([0, 0.78, -0.55], 0.55, 0.025, 0.025, [0.8, 0.8, 0.85]); // lap bar
  return mb.build();
})();

// ---------------------------------------------------------------- state
const COLORS = [[1, 0.25, 0.3], [1, 0.8, 0.15], [0.3, 0.75, 1], [0.55, 0.9, 0.35], [0.95, 0.45, 0.9], [1, 0.55, 0.15]];
const balloons = [];
{
  const rand = rng(42), count = 50;
  for (let k = 0; k < count; k++) {
    const f = frameAt(25 + k * (TRACK_LEN - 55) / (count - 1));
    const flat = norm([f.R[0], 0, f.R[2]]);
    const p = add(add(f.P, mul(flat, (k % 2 ? 1 : -1) * (4 + rand() * 5))), [0, 1.5 + rand() * 4, 0]);
    p[1] = Math.max(p[1], 2.5);
    balloons.push({ p, col: COLORS[k % COLORS.length], alive: true, phase: rand() * 6.28 });
  }
}
const g = { riding: false, s: 0, v: 0, score: 0, best: 0, pops: 0, rides: 0, lastPops: 0, liftTick: 0, leave: 0 };
try { g.best = +localStorage.getItem('playroomCoasterBest') || 0; } catch (e) {}
const balloonPos = b => [b.p[0], b.p[1] + Math.sin(E.time * 1.5 + b.phase) * 0.3, b.p[2]];

let hudKey = '';
const hud = makeTex(512, 256);
function paintHud() {
  const kmh = Math.round(g.v * 3.6);
  const hint = g.riding ? 'Pop the balloons!' : g.rides ? 'You popped ' + g.lastPops + ' of ' + balloons.length : 'Pull the trigger to ride';
  const key = g.score + '|' + kmh + '|' + g.best + '|' + hint;
  if (key === hudKey) return;
  hudKey = key;
  const x = hud.ctx;
  x.fillStyle = '#10151f'; x.fillRect(0, 0, 512, 256);
  x.strokeStyle = '#ffd23f'; x.lineWidth = 8; x.strokeRect(4, 4, 504, 248);
  x.textAlign = 'center';
  x.fillStyle = '#ffffff'; x.font = 'bold 76px sans-serif'; x.fillText('SCORE ' + g.score, 256, 96);
  x.fillStyle = '#8fd3ff'; x.font = 'bold 40px sans-serif'; x.fillText(kmh + ' km/h    BEST ' + g.best, 256, 156);
  x.fillStyle = '#ffd23f'; x.font = 'bold 28px sans-serif'; x.fillText(hint, 256, 214);
  hud.refresh();
}
function cartMatrix() {
  const f = frameAt(g.s);
  return m4basis(f.R, f.U, mul(f.F, -1), add(f.P, mul(f.U, 0.45)));
}
function startRide() {
  g.riding = true; g.s = 0; g.v = 0; g.score = 0; g.pops = 0; g.leave = 0;
  for (const b of balloons) b.alive = true;
  note(76, 0.15, 0.2);
}
function endRide() {
  g.riding = false; g.s = 0; g.v = 0; g.rides++; g.lastPops = g.pops; g.leave = 6;
  if (g.score > g.best) { g.best = g.score; try { localStorage.setItem('playroomCoasterBest', g.best); } catch (e) {} }
  note(72, 0.25, 0.2);
}

register('coaster', {
  enter() { g.riding = false; g.s = 0; g.v = 0; g.score = 0; g.rides = 0; g.leave = 0; for (const b of balloons) b.alive = true; },
  exit() { setWind(0); },
  rig: cartMatrix,
  update(dt) {
    if (g.riding) {
      const f = frameAt(g.s);
      g.v += (-9.81 * f.F[1] - 0.0009 * g.v * g.v - 0.12) * dt;
      if (f.u < LIFT_FROM) g.v = Math.min(Math.max(g.v, 0) + 3 * dt, Math.max(g.v, 4.5));
      if (f.u >= LIFT_FROM && f.u < LIFT_TO) { // chain lift
        g.v = Math.max(g.v, 4.5);
        g.liftTick -= dt;
        if (g.liftTick <= 0) { g.liftTick = 0.22; tone(170, 0.03, 0.08, 'square'); }
      }
      if (f.u > BRAKE_FROM) g.v = Math.max(3, g.v - 9 * dt);
      g.v = Math.max(g.v, f.u < LIFT_FROM ? 0.2 : 2.5);
      g.s += g.v * dt;
      if (g.s >= TRACK_LEN) endRide();
    } else if (g.leave > 0) { // after a ride, wait a moment and then return to the lobby
      g.leave -= dt;
      if (g.leave <= 0) go('lobby');
    }
    setWind(Math.min(0.5, g.v / 24 * 0.45));
    paintHud();
  },
  fire(h) {
    if (!g.riding) { startRide(); return; }
    let hit = null, hitT = 70;
    for (const b of balloons) {
      if (!b.alive) continue;
      const t = rayHit(h.pos, h.dir, balloonPos(b), 1.2);
      if (t > 0 && t < hitT) { hit = b; hitT = t; }
    }
    if (!hit) { tone(240, 0.05, 0.12, 'square'); return; }
    hit.alive = false; g.score += 10; g.pops++;
    note(84, 0.12, 0.2);
    burst(balloonPos(hit), hit.col, 12, 3);
    buzz(h, 0.8, 60);
  },
  draw() {
    const m = cartMatrix();
    drawEnv();
    draw(park, IDENT);
    for (const b of balloons) if (b.alive) draw(ball, m4ts(balloonPos(b), [0.7, 0.85, 0.7]), b.col);
    draw(cart, m);
    drawPanel(hud, m4mul(m, m4mul(m4t([0, 0.98, -0.82]), m4mul(m4rotX(-0.6), m4ts([0, 0, 0], [0.56, 0.28, 1])))));
    if (!g.riding) drawPanel(hud, m4mul(m, m4ts([0, 1.7, -2.6], [1.6, 0.8, 1])));
    drawPointers(40);
  },
});
export const coasterDebug = { g, balloons, TRACK_LEN, startRide };
