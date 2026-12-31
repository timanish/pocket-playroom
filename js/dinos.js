// Friendly low-poly dinosaurs, built from stretched spheres and boxes.
// Every model faces +z, so a dino walking toward the player needs no extra turn.
import { E, MeshBuilder, cube, draw, add, mul, m4mul, m4t, m4ts, m4rotX, m4rotY, m4rotZ } from './engine.js';

const WHITE_EYE = [1, 1, 1], PUPIL = [0.08, 0.08, 0.1];
// Adds a blob to `mb`, placed through an optional offset and uniform scale.
function blob(mb, c, s, col, o = [0, 0, 0], k = 1, lat = 6, lon = 8) {
  mb.sphere(lat, lon, () => col, add(o, mul(c, k)), mul(s, k));
}
function eyes(mb, c, gap, r, o, k) {
  for (const sx of [-1, 1]) {
    blob(mb, [c[0] + sx * gap, c[1], c[2]], [r, r, r], WHITE_EYE, o, k, 5, 6);
    blob(mb, [c[0] + sx * gap * 1.12, c[1], c[2] + r * 0.75], [r * 0.5, r * 0.5, r * 0.5], PUPIL, o, k, 4, 5);
  }
}

// Pterosaur body without wings. The wings are drawn separately so they can flap.
export const flyerBody = (() => {
  const mb = new MeshBuilder();
  blob(mb, [0, 0, 0], [0.16, 0.14, 0.36], [1, 1, 1]);
  blob(mb, [0, 0.06, 0.42], [0.14, 0.13, 0.15], [1, 1, 1]);
  blob(mb, [0, 0.17, 0.3], [0.03, 0.09, 0.15], [1, 0.75, 0.75]);
  blob(mb, [0, 0.03, 0.64], [0.05, 0.04, 0.2], [1.2, 1.0, 0.35]);
  blob(mb, [0, 0, -0.42], [0.04, 0.04, 0.16], [1, 1, 1]);
  eyes(mb, [0, 0.11, 0.5], 0.1, 0.045);
  return mb.build();
})();
const wing = (() => { // hinged at x = 0 and reaching out along +x
  const mb = new MeshBuilder();
  mb.abox([0.42, 0, 0], 0.42, 0.012, 0.2, [1, 1, 1]);
  mb.abox([0.9, 0, -0.06], 0.16, 0.012, 0.11, [1, 1, 1]);
  return mb.build();
})();
export function drawFlyer(p, col, phase, yaw = 0) {
  const base = m4mul(m4t(p), m4rotY(yaw)), flap = Math.sin(E.time * 9 + phase) * 0.55;
  draw(flyerBody, base, col);
  const tint = mul(col, 0.8);
  draw(wing, m4mul(base, m4mul(m4t([0.12, 0.04, 0]), m4rotZ(flap))), tint);
  draw(wing, m4mul(base, m4mul(m4ts([-0.12, 0.04, 0], [-1, 1, 1]), m4rotZ(flap))), tint);
}

// A small round dinosaur that trots along the ground.
export const walkerBody = (() => {
  const mb = new MeshBuilder();
  blob(mb, [0, 0.34, 0], [0.2, 0.2, 0.3], [1, 1, 1]);
  blob(mb, [0, 0.56, 0.3], [0.17, 0.16, 0.17], [1, 1, 1]);
  blob(mb, [0, 0.5, 0.46], [0.11, 0.08, 0.12], [1, 1, 1]);
  blob(mb, [0, 0.32, -0.36], [0.1, 0.1, 0.18], [1, 1, 1]);
  blob(mb, [0, 0.3, -0.56], [0.05, 0.05, 0.12], [1, 1, 1]);
  for (const z of [-0.18, 0, 0.18]) mb.cone([0, 0.5, z], 0.07, 0.14, 5, [1.3, 0.9, 0.3]);
  eyes(mb, [0, 0.62, 0.42], 0.1, 0.05);
  return mb.build();
})();
export function drawWalker(p, col, phase, yaw = 0, scale = 0.75, stride = 1) {
  const base = m4mul(m4mul(m4t(p), m4rotY(yaw)), m4ts([0, 0, 0], [scale, scale, scale]));
  draw(walkerBody, base, col);
  const swing = Math.sin(E.time * 12 * stride + phase) * 0.7 * Math.min(1, stride);
  for (const sx of [-1, 1])
    draw(cube, m4mul(base, m4mul(m4mul(m4t([sx * 0.1, 0.2, 0]), m4rotX(sx * swing)), m4ts([0, -0.1, 0], [0.07, 0.22, 0.09]))), mul(col, 0.8));
}

// A tall long-necked dinosaur for the background. `o` is where it stands and `k` its size.
export function addLongneck(mb, o, k, col) {
  blob(mb, [0, 2.3, 0], [1.3, 1.1, 2.2], col, o, k, 8, 10);
  for (let i = 0; i < 7; i++) blob(mb, [0, 2.9 + i * 0.62, 1.9 + i * 0.36], [0.46 - i * 0.02, 0.5, 0.46 - i * 0.02], col, o, k);
  blob(mb, [0, 7.1, 4.5], [0.42, 0.36, 0.62], col, o, k);
  for (let i = 0; i < 6; i++) blob(mb, [0, 2.2 - i * 0.3, -2.2 - i * 0.7], [0.5 - i * 0.07, 0.45 - i * 0.06, 0.6], col, o, k);
  for (const sx of [-1, 1]) for (const sz of [-1.1, 1.2]) {
    const c = add(o, mul([sx * 0.8, 0.75, sz], k));
    mb.abox(c, 0.3 * k, 0.75 * k, 0.3 * k, mul(col, 0.85));
  }
  eyes(mb, [0, 7.2, 4.85], 0.3, 0.11, o, k);
}
