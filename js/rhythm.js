// Music Blocks: blocks glide toward the player in time with "Twinkle, Twinkle, Little Star".
// Each hand holds a glowing stick. Touching a block with either stick rings its note.
// Missed blocks drift past harmlessly and the tune keeps playing.
import { E, IDENT, MeshBuilder, cube, draw, beam, handColor, m4ts, add, sub, mul, dot, len, clamp, note, tone, buzz, burst, finish, register } from './engine.js';
import { drawEnv, meadowTrees } from './env.js';

const A = [60, 60, 67, 67, 69, 69, 67, 0], B = [65, 65, 64, 64, 62, 62, 60, 0], C = [67, 67, 65, 65, 64, 64, 62, 0];
const SONG = [...A, ...B, ...C, ...C, ...A, ...B, ...A, ...B, ...C, ...C, ...A, ...B];
const BEAT = 0.6, LEAD = 3.5, SPEED = 3.5, START_Z = 9.5, REACH = 0.45, STICK = 0.55;
const LANE_COLORS = [[0.3, 0.7, 1], [1, 0.35, 0.5]];

const runway = (() => {
  const mb = new MeshBuilder();
  mb.quad([-0.7, 0.01, -11], [-0.7, 0.01, 0.4], [0.7, 0.01, 0.4], [0.7, 0.01, -11], [0, 1, 0], [0.78, 0.72, 0.95]);
  for (const x of [-0.7, 0, 0.7]) mb.quad([x - 0.03, 0.02, -11], [x - 0.03, 0.02, 0.4], [x + 0.03, 0.02, 0.4], [x + 0.03, 0.02, -11], [0, 1, 0], [1, 1, 1]);
  return mb.build();
})();

let t = 0, nextBeat = 0, nextSpawn = 0, blocks = [], hits = 0, done = false;
const beatTime = k => LEAD + k * BEAT;
function segDist(p, a, b) {
  const ab = sub(b, a), k = clamp(dot(sub(p, a), ab) / dot(ab, ab), 0, 1);
  return len(sub(p, add(a, mul(ab, k))));
}

register('rhythm', {
  enter() { t = 0; nextBeat = 0; nextSpawn = 0; blocks = []; hits = 0; done = false; },
  update(dt) {
    t += dt;
    // Launch each block early enough to reach the player exactly on its beat.
    while (nextSpawn < SONG.length && t >= beatTime(nextSpawn) - (START_Z - REACH) / SPEED) {
      const n = SONG[nextSpawn], lane = nextSpawn % 2;
      if (n) blocks.push({ n, lane, at: beatTime(nextSpawn), x: E.head.pos[0] + (lane ? 0.26 : -0.26), y: Math.max(0.5, E.head.pos[1] - 0.32), z0: E.head.pos[2] - REACH, hit: false });
      nextSpawn++;
    }
    while (nextBeat < SONG.length && t >= beatTime(nextBeat)) { // backing track
      tone(85, 0.12, 0.22, 'sine');
      if (SONG[nextBeat]) note(SONG[nextBeat], 0.4, 0.06, 'sine');
      nextBeat++;
    }
    for (let i = blocks.length - 1; i >= 0; i--) {
      const b = blocks[i];
      b.z = b.z0 - (b.at - t) * SPEED;
      const p = [b.x, b.y, b.z];
      const hand = E.hands.find(h => segDist(p, h.pos, add(h.pos, mul(h.dir, STICK))) < 0.3);
      if (hand) {
        hits++;
        note(b.n + 12, 0.5, 0.2);
        burst(p, LANE_COLORS[b.lane], 10, 2);
        buzz(hand, 0.8, 50);
        blocks.splice(i, 1);
      } else if (b.z > b.z0 + 1.1) blocks.splice(i, 1);
    }
    if (!done && t > beatTime(SONG.length) + 1.5) { done = true; finish(2); }
  },
  draw() {
    drawEnv();
    draw(meadowTrees, IDENT);
    draw(runway, IDENT);
    for (const b of blocks) draw(cube, m4ts([b.x, b.y, b.z], [0.3, 0.3, 0.3]), LANE_COLORS[b.lane]);
    for (const h of E.hands) draw(cube, beam(sub(h.pos, mul(h.dir, 0.08)), add(h.pos, mul(h.dir, STICK)), 0.035), handColor(h), true);
  },
});
export const rhythmDebug = { get blocks() { return blocks; }, get hits() { return hits; }, total: SONG.filter(Boolean).length };
