// The shared outdoor setting: a patchwork meadow, distant mountains, a sky dome and clouds.
import { MeshBuilder, FOG, WHITE, IDENT, rng, lerp3, mul, m4ts, draw, drawSky, ball } from './engine.js';

const ground = (() => {
  const mb = new MeshBuilder(), rand = rng(7), CELL = 20, HALF = 30;
  for (let ix = -HALF; ix < HALF; ix++) for (let iz = -HALF; iz < HALF; iz++) {
    const x = ix * CELL, z = iz * CELL, k = rand();
    mb.quad([x, 0, z], [x, 0, z + CELL], [x + CELL, 0, z + CELL], [x + CELL, 0, z], [0, 1, 0], [0.30 + 0.10 * k, 0.58 + 0.14 * k, 0.24 + 0.06 * k]);
  }
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * 6.2832 + rand() * 0.2, d = 470 + rand() * 90;
    mb.cone([Math.cos(a) * d, -2, Math.sin(a) * d], 120 + rand() * 80, 90 + rand() * 90, 9, [0.42, 0.48, 0.58]);
  }
  return mb.build();
})();
const sky = (() => {
  const mb = new MeshBuilder();
  mb.sphere(12, 16, v => lerp3(FOG, [0.22, 0.52, 0.95], Math.pow(Math.max(0, v[1]), 0.6)));
  return mb.build();
})();
const clouds = (() => {
  const rand = rng(3), list = [];
  for (let i = 0; i < 12; i++) {
    const a = rand() * 6.28, d = 150 + rand() * 250;
    list.push(m4ts([Math.cos(a) * d, 90 + rand() * 50, Math.sin(a) * d], [30 + rand() * 30, 8 + rand() * 5, 20 + rand() * 20]));
  }
  return list;
})();

export function drawEnv() {
  drawSky(sky);
  draw(ground, IDENT);
  for (const c of clouds) draw(ball, c, WHITE, true);
}

// Scatters pines over the meadow. `blocked(x, z)` returns true where a tree must not stand.
export function addTrees(mb, blocked, count = 300, seed = 11, spread = 520) {
  const rand = rng(seed);
  let placed = 0;
  for (let tries = 0; tries < count * 12 && placed < count; tries++) {
    const x = (rand() - 0.5) * spread, z = (rand() - 0.5) * spread;
    const s = 0.8 + rand() * 0.9, g = [0.10 + rand() * 0.08, 0.38 + rand() * 0.14, 0.16];
    if (blocked(x, z)) continue;
    mb.abox([x, 0.6 * s, z], 0.14 * s, 0.6 * s, 0.14 * s, [0.38, 0.26, 0.16]);
    mb.cone([x, 1.0 * s, z], 1.8 * s, 3.4 * s, 7, g);
    mb.cone([x, 2.8 * s, z], 1.25 * s, 3.2 * s, 7, mul(g, 1.12));
    placed++;
  }
}
// Trees for the games where the player stands still at the origin.
export const meadowTrees = (() => {
  const mb = new MeshBuilder();
  addTrees(mb, (x, z) => Math.hypot(x, z) < 13);
  return mb.build();
})();
