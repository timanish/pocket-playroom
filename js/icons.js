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
  home(x, w) {
    card(x, w, '#e5383b');
    poly(x, [128, 52, 208, 124, 48, 124], '#ffffff');
    poly(x, [72, 124, 184, 124, 184, 204, 72, 204], '#ffffff');
    poly(x, [112, 150, 144, 150, 144, 204, 112, 204], '#e5383b');
  },
};
export const icon = name => makeTex(256, 256, x => painters[name](x, 256));
