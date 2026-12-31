// Picture signs. They are drawn with canvas shapes so nothing depends on fonts or on reading.
import { makeTex } from './engine.js';

function card(x, w, bg) {
  const r = w * 0.16, m = w * 0.04;
  x.clearRect(0, 0, w, w);
  x.beginPath();
  x.moveTo(m + r, m); x.arcTo(w - m, m, w - m, w - m, r); x.arcTo(w - m, w - m, m, w - m, r); x.arcTo(m, w - m, m, m, r); x.arcTo(m, m, w - m, m, r);
  x.closePath();
  x.fillStyle = bg; x.fill();
  x.lineWidth = w * 0.05; x.strokeStyle = '#ffffff'; x.stroke();
}
const circle = (x, cx, cy, r, fill) => { x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.fillStyle = fill; x.fill(); };
const oval = (x, cx, cy, rx, ry, fill) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 6.2832); x.fillStyle = fill; x.fill(); };
const line = (x, pts, width, color) => {
  x.beginPath(); x.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]);
  x.lineWidth = width; x.strokeStyle = color; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke();
};
const poly = (x, pts, fill) => {
  x.beginPath(); x.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]);
  x.closePath(); x.fillStyle = fill; x.fill();
};

const painters = {
  pop(x, w) {
    card(x, w, '#4aa8ff');
    for (const [cx, cy, col] of [[84, 104, '#ff4d5e'], [172, 92, '#ffd23f'], [128, 136, '#6fe06f']]) {
      line(x, [cx, cy + 34, cx + 4, cy + 86], 3, '#ffffff');
      oval(x, cx, cy, 30, 37, col);
      oval(x, cx - 10, cy - 13, 7, 10, 'rgba(255,255,255,0.55)');
    }
  },
  rhythm(x, w) {
    card(x, w, '#8b5cf6');
    for (const [nx, ny] of [[92, 168], [164, 150]]) {
      oval(x, nx, ny, 26, 20, '#ffffff');
      line(x, [nx + 23, ny, nx + 23, ny - 92], 9, '#ffffff');
    }
    line(x, [115, 76, 187, 58], 16, '#ffffff');
    circle(x, 60, 70, 9, '#ffd23f'); circle(x, 206, 196, 9, '#ffd23f');
  },
  catch(x, w) {
    card(x, w, '#34c36b');
    line(x, [128, 62, 134, 44], 6, '#6b4423');
    oval(x, 146, 50, 13, 7, '#1f8f46');
    circle(x, 128, 92, 34, '#ff4040');
    oval(x, 116, 80, 8, 11, 'rgba(255,255,255,0.5)');
    poly(x, [62, 150, 194, 150, 176, 214, 80, 214], '#b9772f');
    line(x, [58, 150, 198, 150], 10, '#8a531c');
    line(x, [104, 162, 110, 206], 4, '#8a531c'); line(x, [152, 162, 146, 206], 4, '#8a531c');
  },
  ride(x, w) {
    card(x, w, '#7fd0ff');
    oval(x, 128, 104, 60, 66, '#ff5a5f');
    oval(x, 128, 104, 34, 66, '#ffd23f');
    oval(x, 128, 104, 10, 66, '#ff5a5f');
    line(x, [92, 158, 110, 194], 4, '#6b4423'); line(x, [164, 158, 146, 194], 4, '#6b4423');
    poly(x, [106, 194, 150, 194, 146, 222, 110, 222], '#b9772f');
    oval(x, 52, 60, 22, 11, '#ffffff'); oval(x, 206, 190, 20, 10, '#ffffff');
  },
  coaster(x, w) {
    card(x, w, '#ff9f1c');
    line(x, [34, 196, 86, 150, 128, 70, 170, 150, 222, 196], 12, '#ffffff');
    for (const sx of [86, 128, 170]) line(x, [sx, sx === 128 ? 76 : 154, sx, 214], 6, '#ffffff');
    poly(x, [112, 58, 150, 58, 146, 86, 116, 86], '#e5383b');
    circle(x, 120, 90, 7, '#333333'); circle(x, 142, 90, 7, '#333333');
  },
  pick(x, w) {
    card(x, w, '#ffb347');
    poly(x, [114, 150, 142, 150, 148, 222, 108, 222], '#7a4a22');
    circle(x, 128, 104, 66, '#2fa84f'); circle(x, 84, 124, 34, '#2fa84f'); circle(x, 174, 124, 34, '#2fa84f');
    for (const [ax, ay] of [[100, 86], [152, 76], [130, 128], [180, 124], [78, 128]]) { circle(x, ax, ay, 13, '#ff3b3b'); circle(x, ax - 4, ay - 4, 4, 'rgba(255,255,255,0.6)'); }
  },
  dino(x, w) {
    card(x, w, '#19b5a5');
    const G = '#7be05a';
    poly(x, [60, 150, 22, 176, 64, 172], G);                       // tail
    oval(x, 110, 150, 56, 38, G);                                  // body
    poly(x, [140, 150, 158, 78, 190, 84, 172, 160], G);            // neck
    oval(x, 186, 76, 34, 26, G);                                   // head
    for (const lx of [84, 128]) poly(x, [lx - 12, 170, lx + 12, 170, lx + 12, 214, lx - 12, 214], G);
    for (const [sx, sy] of [[78, 110], [104, 104], [130, 108]]) poly(x, [sx - 11, sy + 8, sx, sy - 14, sx + 11, sy + 8], '#ffd23f');
    circle(x, 194, 70, 8, '#ffffff'); circle(x, 196, 70, 4, '#222222');
    line(x, [186, 88, 208, 86], 4, '#2a7a3a');
  },
  run(x, w) {
    card(x, w, '#ff5d8f');
    const W = '#ffffff';
    circle(x, 150, 62, 22, W);
    line(x, [146, 90, 126, 146], 18, W);                           // body
    line(x, [142, 100, 176, 122, 196, 104], 12, W);                // front arm
    line(x, [140, 100, 104, 108, 88, 132], 12, W);                 // back arm
    line(x, [126, 146, 160, 172, 150, 212], 14, W);                // front leg
    line(x, [126, 146, 96, 176, 62, 172], 14, W);                  // back leg
    for (const ly of [84, 112, 140]) line(x, [36, ly, 66, ly], 6, '#ffd6e3');
  },
  up(x, w) {
    x.clearRect(0, 0, w, w);
    circle(x, 128, 128, 116, '#ffd23f');
    poly(x, [128, 44, 196, 128, 154, 128, 154, 206, 102, 206, 102, 128, 60, 128], '#e5383b');
  },
  down(x, w) {
    x.clearRect(0, 0, w, w);
    circle(x, 128, 128, 116, '#ffd23f');
    poly(x, [128, 212, 196, 128, 154, 128, 154, 50, 102, 50, 102, 128, 60, 128], '#1c7ed6');
  },
  home(x, w) {
    card(x, w, '#e5383b');
    poly(x, [128, 52, 208, 124, 48, 124], '#ffffff');
    poly(x, [72, 124, 184, 124, 184, 204, 72, 204], '#ffffff');
    poly(x, [112, 150, 144, 150, 144, 204, 112, 204], '#e5383b');
  },
};
export const icon = name => makeTex(256, 256, x => painters[name](x, 256));
