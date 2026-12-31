// Pocket Playroom engine: raw WebGL2 + WebXR with no dependencies, sized for a Quest 1.
// Scenes register themselves and the engine runs one of them at a time inside a single VR session.

// ---------------------------------------------------------------- math
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

export const IDENT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
export function m4mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
export const m4basis = (x, y, z, p) => new Float32Array([x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, p[0], p[1], p[2], 1]);
export const m4ts = (p, s) => new Float32Array([s[0], 0, 0, 0, 0, s[1], 0, 0, 0, 0, s[2], 0, p[0], p[1], p[2], 1]);
export const m4t = p => m4ts(p, [1, 1, 1]);
export function m4rotX(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
export function m4rotY(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
export function m4rotZ(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
export function m4invRigid(m) {
  const o = new Float32Array(16);
  o[0] = m[0]; o[1] = m[4]; o[2] = m[8]; o[4] = m[1]; o[5] = m[5]; o[6] = m[9]; o[8] = m[2]; o[9] = m[6]; o[10] = m[10];
  o[12] = -(m[0] * m[12] + m[1] * m[13] + m[2] * m[14]);
  o[13] = -(m[4] * m[12] + m[5] * m[13] + m[6] * m[14]);
  o[14] = -(m[8] * m[12] + m[9] * m[13] + m[10] * m[14]);
  o[15] = 1;
  return o;
}
export function m4persp(fovy, aspect, n, f) {
  const t = 1 / Math.tan(fovy / 2);
  return new Float32Array([t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
}
export const xfPoint = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
export const xfDir = (m, d) => [m[0] * d[0] + m[4] * d[1] + m[8] * d[2], m[1] * d[0] + m[5] * d[1] + m[9] * d[2], m[2] * d[0] + m[6] * d[1] + m[10] * d[2]];
export function rng(seed) { // mulberry32
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
// Distance along a ray to the nearest point of a sphere, or -1 when the ray misses it.
export function rayHit(o, d, c, r) {
  const oc = sub(c, o), t = dot(oc, d);
  return t > 0 && dot(oc, oc) - t * t < r * r ? t : -1;
}

// ---------------------------------------------------------------- GL
const canvas = document.getElementById('c');
export const gl = canvas.getContext('webgl2', { antialias: true, xrCompatible: true });
if (!gl) throw new Error('WebGL2 is not available');

function program(vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    gl.attachShader(p, sh);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return p;
}
const uniforms = (p, names) => Object.fromEntries(names.map(n => [n, gl.getUniformLocation(p, n)]));

export const FOG = [0.80, 0.90, 1.0];
export const WHITE = [1, 1, 1];
const mainProg = program(`#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec3 aCol;
uniform mat4 uVP, uModel; uniform vec3 uCam, uTint; uniform float uUnlit;
out vec3 vCol; out float vFog;
void main() {
  vec4 w = uModel * vec4(aPos, 1.0);
  vec3 n = normalize(mat3(uModel) * aNor);
  float l = 0.5 + 0.5 * max(dot(n, normalize(vec3(0.4, 0.8, 0.3))), 0.0);
  vCol = aCol * uTint * mix(l, 1.0, uUnlit);
  float d = length(w.xyz - uCam);
  vFog = uUnlit > 0.5 ? 0.0 : 1.0 - exp(-d * d * 0.000012);
  gl_Position = uVP * w;
}`, `#version 300 es
precision mediump float;
in vec3 vCol; in float vFog; uniform vec3 uFog; out vec4 o;
void main() { o = vec4(mix(vCol, uFog, vFog), 1.0); }`);
const MU = uniforms(mainProg, ['uVP', 'uModel', 'uCam', 'uTint', 'uUnlit', 'uFog']);

const panelProg = program(`#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUV;
uniform mat4 uVP, uModel; out vec2 vUV;
void main() { vUV = aUV; gl_Position = uVP * uModel * vec4(aPos, 1.0); }`, `#version 300 es
precision mediump float;
in vec2 vUV; uniform sampler2D uTex; uniform float uGain; out vec4 o;
void main() { vec4 c = texture(uTex, vUV); if (c.a < 0.5) discard; o = vec4(c.rgb * uGain, 1.0); }`);
const PU = uniforms(panelProg, ['uVP', 'uModel', 'uGain']);
const quadVao = gl.createVertexArray();
gl.bindVertexArray(quadVao);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0, 0, 0, 0.5, -0.5, 0, 1, 0, 0.5, 0.5, 0, 1, 1, -0.5, -0.5, 0, 0, 0, 0.5, 0.5, 0, 1, 1, -0.5, 0.5, 0, 0, 1]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
gl.bindVertexArray(null);

// ---------------------------------------------------------------- meshes
export class MeshBuilder {
  constructor() { this.p = []; this.n = []; this.c = []; }
  tri(a, b, c, n, col) {
    for (const v of [a, b, c]) { this.p.push(v[0], v[1], v[2]); this.n.push(n[0], n[1], n[2]); this.c.push(col[0], col[1], col[2]); }
  }
  quad(a, b, c, d, n, col) { this.tri(a, b, c, n, col); this.tri(a, c, d, n, col); }
  box(c, ax, ay, az, col) { // ax, ay and az are half-extent vectors
    for (const [A, B, C] of [[ax, ay, az], [ay, az, ax], [az, ax, ay]]) for (const sgn of [1, -1]) {
      const f = add(c, mul(A, sgn)), nrm = norm(mul(A, sgn));
      this.quad(sub(sub(f, B), C), sub(add(f, B), C), add(add(f, B), C), add(sub(f, B), C), nrm, col);
    }
  }
  abox(c, hx, hy, hz, col) { this.box(c, [hx, 0, 0], [0, hy, 0], [0, 0, hz], col); } // axis-aligned box
  cone(base, r, h, sides, col) {
    const tip = add(base, [0, h, 0]);
    for (let i = 0; i < sides; i++) {
      const a0 = i / sides * 6.2832, a1 = (i + 1) / sides * 6.2832;
      const b0 = add(base, [Math.cos(a0) * r, 0, Math.sin(a0) * r]), b1 = add(base, [Math.cos(a1) * r, 0, Math.sin(a1) * r]);
      let nrm = norm(cross(sub(b1, b0), sub(tip, b0)));
      if (dot(nrm, sub(lerp3(b0, b1, 0.5), base)) < 0) nrm = mul(nrm, -1);
      this.tri(b0, b1, tip, nrm, mul(col, 0.88 + 0.12 * Math.cos(a0 * 3)));
    }
  }
  disk(c, r, sides, col) {
    for (let i = 0; i < sides; i++) {
      const a0 = i / sides * 6.2832, a1 = (i + 1) / sides * 6.2832;
      this.tri(c, add(c, [Math.cos(a0) * r, 0, Math.sin(a0) * r]), add(c, [Math.cos(a1) * r, 0, Math.sin(a1) * r]), [0, 1, 0], col);
    }
  }
  sphere(lat, lon, colFn, c = [0, 0, 0], s = [1, 1, 1]) {
    const pt = (i, j) => { const th = i / lat * Math.PI, ph = j / lon * 6.2832; return [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]; };
    for (let i = 0; i < lat; i++) for (let j = 0; j < lon; j++) {
      const q = [pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j)];
      for (const [a, b, d] of [[0, 1, 2], [0, 2, 3]]) for (const v of [q[a], q[b], q[d]]) {
        const col = colFn(v), nn = norm([v[0] / s[0], v[1] / s[1], v[2] / s[2]]);
        this.p.push(c[0] + v[0] * s[0], c[1] + v[1] * s[1], c[2] + v[2] * s[2]); this.n.push(nn[0], nn[1], nn[2]); this.c.push(col[0], col[1], col[2]);
      }
    }
  }
  build() {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    [this.p, this.n, this.c].forEach((arr, loc) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
    });
    gl.bindVertexArray(null);
    return { vao, count: this.p.length / 3 };
  }
}
const white = () => WHITE;
export const cube = (() => { const mb = new MeshBuilder(); mb.abox([0, 0, 0], 0.5, 0.5, 0.5, WHITE); return mb.build(); })();
export const ball = (() => { const mb = new MeshBuilder(); mb.sphere(8, 12, white); return mb.build(); })();
export const gem = (() => { const mb = new MeshBuilder(); mb.sphere(2, 4, white); return mb.build(); })(); // octahedron

// A texture painted with the 2D canvas API. Call refresh() after repainting.
export function makeTex(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const t = { tex: gl.createTexture(), ctx: c.getContext('2d'), w, h };
  gl.bindTexture(gl.TEXTURE_2D, t.tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  t.refresh = () => {
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
  };
  if (paint) { paint(t.ctx, w, h); t.refresh(); }
  return t;
}

// ---------------------------------------------------------------- drawing
let VP = IDENT, CAM = [0, 0, 0], active = null, mainSet = false, panelSet = false;
function setView(vp, cam) { VP = vp; CAM = cam; active = null; mainSet = panelSet = false; }
function useMain() {
  if (active !== mainProg) { gl.useProgram(mainProg); active = mainProg; }
  if (mainSet) return;
  mainSet = true;
  gl.uniformMatrix4fv(MU.uVP, false, VP); gl.uniform3fv(MU.uCam, CAM); gl.uniform3fv(MU.uFog, FOG);
}
export function draw(mesh, model, tint = WHITE, unlit = false) {
  useMain();
  gl.uniformMatrix4fv(MU.uModel, false, model);
  gl.uniform3fv(MU.uTint, tint);
  gl.uniform1f(MU.uUnlit, unlit ? 1 : 0);
  gl.bindVertexArray(mesh.vao);
  gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
}
export function drawPanel(t, model, gain = 1) {
  if (active !== panelProg) { gl.useProgram(panelProg); active = panelProg; }
  if (!panelSet) { panelSet = true; gl.uniformMatrix4fv(PU.uVP, false, VP); }
  gl.bindTexture(gl.TEXTURE_2D, t.tex);
  gl.uniformMatrix4fv(PU.uModel, false, model);
  gl.uniform1f(PU.uGain, gain);
  gl.bindVertexArray(quadVao);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
}
export function drawSky(mesh) { // drawn first, centred on the eye, without touching depth
  gl.depthMask(false);
  draw(mesh, m4ts(CAM, [900, 900, 900]), WHITE, true);
  gl.depthMask(true);
}
// Model matrix for a unit cube stretched between two points.
export function beam(a, b, thick) {
  const d = sub(b, a), l = len(d) || 1e-6, z = mul(d, 1 / l);
  const x = norm(cross(Math.abs(z[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], z)), y = cross(z, x);
  return m4basis(mul(x, thick), mul(y, thick), mul(z, l), lerp3(a, b, 0.5));
}
const HAND_COLORS = { left: [0.3, 0.7, 1], right: [1, 0.35, 0.4] };
export const handColor = h => HAND_COLORS[h.left ? 'left' : 'right'];
export function drawPointers(reach = 12) {
  for (const h of E.hands) {
    draw(cube, beam(sub(h.pos, mul(h.dir, 0.1)), add(h.pos, mul(h.dir, 0.04)), 0.035), handColor(h), false);
    draw(cube, beam(h.pos, add(h.pos, mul(h.dir, reach)), 0.006), handColor(h), true);
  }
}

export function drawMitts(size = 0.05) {
  for (const h of E.hands) draw(ball, m4ts(h.pos, [size, size, size]), handColor(h));
}

// ---------------------------------------------------------------- particles
const parts = [];
export function burst(p, col, n = 10, speed = 2.2) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.2832, e = Math.random() * 2 - 1, r = Math.sqrt(1 - e * e), s = speed * (0.4 + Math.random() * 0.6);
    parts.push({ p: [p[0], p[1], p[2]], v: [Math.cos(a) * r * s, e * s + 1, Math.sin(a) * r * s], col, life: 0.7 });
  }
  while (parts.length > 90) parts.shift();
}
function stepParticles(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const q = parts[i];
    q.life -= dt;
    if (q.life <= 0) { parts.splice(i, 1); continue; }
    q.v[1] -= 5 * dt;
    q.p = add(q.p, mul(q.v, dt));
  }
}

// ---------------------------------------------------------------- audio
let ac = null, windGain = null;
export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    windGain = ac.createGain(); windGain.gain.value = 0;
    src.connect(lp); lp.connect(windGain); windGain.connect(ac.destination); src.start();
  } catch (e) { ac = null; }
}
export function tone(freq, dur = 0.2, vol = 0.2, type = 'triangle', delay = 0) {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + delay;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
export const midi = n => 440 * Math.pow(2, (n - 69) / 12);
export const note = (n, dur, vol, type, delay) => tone(midi(n), dur, vol, type, delay);
export const setWind = v => { if (windGain) windGain.gain.value = v; };
export function buzz(hand, strength = 0.6, ms = 50) {
  try { hand.src.gamepad.hapticActuators[0].pulse(strength, ms); } catch (e) {}
}
const SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81]; // C major pentatonic
export const scaleNote = i => SCALE[((i % SCALE.length) + SCALE.length) % SCALE.length];

// ---------------------------------------------------------------- scenes
export const E = { time: 0, dt: 0, vr: false, rig: IDENT, head: { m: IDENT, pos: [0, 1.1, 0], fwd: [0, 0, -1] }, hands: [], stars: 0, sceneName: '',
  ref: { head: [0, 1.1, 0], hands: [] } }; // ref: positions in the player's own play space, before any ride moves them
try { E.stars = +localStorage.getItem('playroomStars') || 0; } catch (e) {}
const scenes = {};
let cur = null, celebrate = 0, homeTex = null, liftY = 0;
let headRef = m4t([0, 1.1, 0]), handsRef = [];
export function register(name, scene) { scenes[name] = scene; }
export function setHomeTexture(t) { homeTex = t; }
export function go(name) {
  if (cur && cur.exit) cur.exit();
  cur = scenes[name]; E.sceneName = name; celebrate = 0; setWind(0);
  useRig();
  if (cur.enter) cur.enter();
}
// Ends a round: fanfare, confetti, a few stars for the shelf, then back to the lobby.
export function finish(stars = 1) {
  if (celebrate > 0) return;
  celebrate = 3.2;
  E.stars += stars;
  try { localStorage.setItem('playroomStars', E.stars); } catch (e) {}
  [72, 76, 79, 84].forEach((n, i) => note(n, 0.35, 0.22, 'triangle', i * 0.16));
}
function useRig() {
  const base = cur && cur.rig ? cur.rig() : IDENT;
  E.rig = liftY ? m4mul(base, m4t([0, liftY, 0])) : base;
  const hm = m4mul(E.rig, headRef);
  E.head = { m: hm, pos: [hm[12], hm[13], hm[14]], fwd: norm(xfDir(hm, [0, 0, -1])) };
  E.ref = { head: [headRef[12], headRef[13] + liftY, headRef[14]], hands: handsRef.map(h => [h.m[12], h.m[13] + liftY, h.m[14]]) };
  E.hands = handsRef.map(h => { const m = m4mul(E.rig, h.m); return { m, pos: [m[12], m[13], m[14]], dir: norm(xfDir(m, [0, 0, -1])), src: h.src, left: h.left }; });
}
const homePos = () => xfPoint(E.rig, [0, 0.9, 1.7]);
function tick(dt, fired) {
  E.dt = dt; E.time += dt;
  useRig();
  if (cur.update) cur.update(dt);
  useRig();
  for (const src of fired) {
    const h = E.hands.find(x => x.src === src) || E.hands[0];
    if (!h) continue;
    if (E.sceneName !== 'lobby' && rayHit(h.pos, h.dir, homePos(), 0.45) > 0) { note(60, 0.2, 0.2); go('lobby'); break; }
    if (cur.fire) cur.fire(h);
  }
  stepParticles(dt);
  if (celebrate > 0) {
    const before = celebrate;
    celebrate -= dt;
    if (Math.floor(before * 4) !== Math.floor(celebrate * 4)) {
      const side = norm(cross(E.head.fwd, [0, 1, 0]));
      const p = add(add(E.head.pos, mul(E.head.fwd, 2.2)), add(mul(side, (Math.random() - 0.5) * 3), [0, Math.random() * 1.2, 0]));
      burst(p, [Math.random(), 0.5 + Math.random() * 0.5, Math.random()], 12, 2.6);
    }
    if (celebrate <= 0) go('lobby');
  }
}
function render(views) {
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  gl.clearColor(FOG[0], FOG[1], FOG[2], 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const invRig = m4invRigid(E.rig);
  for (const v of views) {
    gl.viewport(v.x, v.y, v.w, v.h);
    setView(m4mul(v.P, m4mul(v.eyeFromRef, invRig)), xfPoint(E.rig, v.pos));
    cur.draw();
    for (const q of parts) { const s = 0.02 + 0.06 * q.life / 0.7; draw(cube, m4ts(q.p, [s, s, s]), q.col, true); }
    if (homeTex && E.sceneName !== 'lobby')
      drawPanel(homeTex, m4mul(E.rig, m4mul(m4t([0, 0.9, 1.7]), m4mul(m4rotY(Math.PI), m4ts([0, 0, 0], [0.7, 0.7, 1])))));
  }
  gl.bindVertexArray(null);
}

// ---------------------------------------------------------------- WebXR loop
let xrSession = null, refSpace = null, lastT = 0;
const fired = [];
function onXRFrame(t, frame) {
  const session = frame.session;
  session.requestAnimationFrame(onXRFrame);
  const dt = Math.min(0.05, lastT ? (t - lastT) / 1000 : 0);
  lastT = t;
  const pose = frame.getViewerPose(refSpace);
  if (pose) headRef = pose.transform.matrix;
  handsRef = [];
  for (const src of session.inputSources) {
    if (!src.targetRaySpace) continue;
    const p = frame.getPose(src.targetRaySpace, refSpace);
    if (p) handsRef.push({ m: p.transform.matrix, src, left: src.handedness === 'left' });
  }
  tick(dt, fired.splice(0));
  if (!pose) return;
  const layer = session.renderState.baseLayer;
  gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer);
  render(pose.views.map(view => {
    const vp = layer.getViewport(view), p = view.transform.position;
    return { x: vp.x, y: vp.y, w: vp.width, h: vp.height, P: view.projectionMatrix, eyeFromRef: view.transform.inverse.matrix, pos: [p.x, p.y, p.z] };
  }));
}
export async function enterVR() {
  initAudio();
  const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] });
  await gl.makeXRCompatible();
  session.updateRenderState({ baseLayer: new XRWebGLLayer(session, gl), depthNear: 0.05, depthFar: 2000 });
  try { refSpace = await session.requestReferenceSpace('local-floor'); liftY = 0; }
  catch (e) { refSpace = await session.requestReferenceSpace('local'); liftY = 1.1; }
  const press = e => fired.push(e.inputSource);
  session.addEventListener('selectstart', press);
  session.addEventListener('squeezestart', press);
  session.addEventListener('end', () => { xrSession = null; E.vr = false; liftY = 0; lastT = 0; document.body.classList.remove('vr'); requestAnimationFrame(flatFrame); });
  xrSession = session; E.vr = true; lastT = 0;
  document.body.classList.add('vr');
  session.requestAnimationFrame(onXRFrame);
}

// ---------------------------------------------------------------- flat-screen preview
// Lets the games be tried in a desktop browser: drag to look, click to pull the trigger.
let yaw = 0, pitch = 0, dragging = false, moved = false;
const FLAT_HAND = { preview: true };
function flatFrame(t) {
  if (xrSession) return;
  requestAnimationFrame(flatFrame);
  const dt = Math.min(0.05, lastT ? (t - lastT) / 1000 : 0);
  lastT = t;
  const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  headRef = m4mul(m4mul(m4t([0, 1.1, 0]), m4rotY(yaw)), m4rotX(pitch));
  handsRef = [{ m: m4mul(headRef, m4t([0.16, -0.2, -0.35])), src: FLAT_HAND, left: false }];
  tick(dt, fired.splice(0));
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  render([{ x: 0, y: 0, w, h, P: m4persp(1.2, w / h, 0.05, 2000), eyeFromRef: m4invRigid(headRef), pos: [headRef[12], headRef[13], headRef[14]] }]);
}
canvas.addEventListener('pointerdown', () => { dragging = true; moved = false; });
canvas.addEventListener('pointermove', e => {
  if (!dragging) return;
  if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) moved = true;
  yaw -= e.movementX * 0.004; pitch = clamp(pitch - e.movementY * 0.004, -1.3, 1.3);
});
canvas.addEventListener('pointerup', () => { dragging = false; if (!moved && !xrSession) { initAudio(); fired.push(FLAT_HAND); } });

export function start(firstScene) {
  go(firstScene);
  requestAnimationFrame(flatFrame);
}
// Test hooks for driving the engine from a console.
export const debug = {
  tick, scenes, particles: parts,
  look: (y, p) => { yaw = y; pitch = p; },
  // Places the head and hands by hand, as positions in play space. Holds until the next preview frame.
  pose: (head, hands = []) => { headRef = m4t(head); handsRef = hands.map((p, i) => ({ m: m4t(p), src: FLAT_HANDS[i], left: i === 0 })); },
};
const FLAT_HANDS = [{ preview: 0 }, { preview: 1 }];
