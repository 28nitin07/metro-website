// The artwork along the line: truck-art train panels and mosaic murals, all drawn in code.
import { paint, rng } from './textures.js';

export const INK = '#17142a', RED = '#dc3d2a', GOLD = '#ffbf1f', TEAL = '#127d84', CREAM = '#fff0cf', LEAF = '#2f9d5c', PINK = '#f0668a', BLUE = '#2450a4';
const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const petal = (g, x, y, a, l, w, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .3, w, l * .8, w, l, 0); g.bezierCurveTo(l * .8, -w, l * .3, -w, 0, 0); g.fill(); g.restore(); };
const ring = (g, x, y, n, l, w, c, off = 0) => { for (let i = 0; i < n; i++) petal(g, x, y, off + i / n * Math.PI * 2, l, w, c); };

// Painted like the back of an Indian lorry. Metres: x along the coach, y up from the sill.
export function truckArt(g, x0, x1, y0, y1) {
  const h = y1 - y0, m = (y0 + y1) / 2 + .02; g.fillStyle = RED; g.fillRect(x0, y0, x1 - x0, h);
  for (let x = Math.ceil(x0 / 1.6) * 1.6 - .8, i = 0; x < x1 + 1; x += 1.6, i++) {
    g.fillStyle = i % 2 ? TEAL : BLUE; g.beginPath(); g.moveTo(x - .74, m); g.quadraticCurveTo(x, m + h * .74, x + .74, m); g.quadraticCurveTo(x, m - h * .74, x - .74, m); g.fill();
    for (const s of [-1, 1]) { petal(g, x + s * .2, m, s > 0 ? .5 : Math.PI - .5, .4, .07, LEAF); petal(g, x + s * .2, m, s > 0 ? -.5 : Math.PI + .5, .4, .07, LEAF); petal(g, x + s * .24, m, s > 0 ? 0 : Math.PI, .42, .06, '#a7d65a'); }
    ring(g, x, m, 12, .265, .062, i % 2 ? GOLD : PINK); ring(g, x, m, 12, .19, .05, i % 2 ? '#ff8a1e' : CREAM, .26); disc(g, x, m, .07, i % 2 ? RED : GOLD); disc(g, x, m, .03, INK);
    disc(g, x + .8, m, .1, GOLD); disc(g, x + .8, m, .06, CREAM); disc(g, x + .8, m, .028, RED);
    for (const s of [-1, 1]) petal(g, x + .8, m + s * .1, s * Math.PI / 2, .16, .05, CREAM);
  }
  for (let x = x0; x < x1; x += .16) { disc(g, x, y1 - .02, .07, GOLD); disc(g, x, y1 - .02, .035, TEAL); g.fillStyle = CREAM; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + .08, y0 + .1); g.lineTo(x + .16, y0); g.fill(); }
  g.fillStyle = INK; g.fillRect(x0, y0 - .02, x1 - x0, .03);
}

// ---- Mosaic murals: draw small, then set every pixel as a stone ----
const W = 176, H = 150, SET = .7, NX = Math.round(W * SET), NY = Math.round(H * SET), CELL = 9, SUBJECTS = {
  peacock(g) {
    g.fillStyle = '#0d3f52'; g.fillRect(0, 0, W, H); const cx = 88, cy = 112;
    for (const [r, n, s, a, b] of [[92, 25, 11, '#1c8f6d', '#f7b32b'], [76, 21, 10.5, '#2fae72', '#f0742b'], [60, 17, 10, '#1f9a8a', '#ffd257'], [44, 13, 9, '#54b85a', '#f0742b'], [29, 9, 8, '#1c8f6d', '#ffd257']])
      for (let i = 0; i < n; i++) { const t = Math.PI * (1.06 - i / (n - 1) * 1.12), x = cx + Math.cos(t) * r, y = cy - Math.sin(t) * r; petal(g, cx, cy, -t, r + s, s * .5, a); disc(g, x, y, s * .74, b); disc(g, x, y, s * .5, '#28c2b5'); disc(g, x, y + .8, s * .3, '#1b2f86'); }
    g.fillStyle = '#1b3fa6'; g.beginPath(); g.moveTo(66, 150); g.bezierCurveTo(60, 116, 82, 108, 81, 88); g.bezierCurveTo(80, 72, 98, 70, 99, 86); g.bezierCurveTo(100, 108, 118, 116, 110, 150); g.fill();
    g.fillStyle = '#3a78e0'; g.beginPath(); g.ellipse(83, 128, 6, 18, .2, 0, 7); g.fill(); disc(g, 90, 80, 9.5, '#1b3fa6'); g.fillStyle = '#f7b32b'; g.beginPath(); g.moveTo(98, 78); g.lineTo(110, 83); g.lineTo(98, 86); g.fill(); g.fillStyle = CREAM; g.beginPath(); g.ellipse(93, 79, 5, 2.8, 0, 0, 7); g.fill(); disc(g, 94, 79, 1.8, '#111');
    g.strokeStyle = '#f7b32b'; g.lineWidth = 1.4; for (const a of [-2.1, -1.75, -1.4, -1.05]) { const x = 90 + Math.cos(a) * 20, y = 74 + Math.sin(a) * 18; g.beginPath(); g.moveTo(90, 72); g.lineTo(x, y); g.stroke(); disc(g, x, y, 2.6, '#28c2b5'); }
  },
  sunrise(g) {
    g.fillStyle = '#f2703d'; g.fillRect(0, 0, W, H); const cx = 88, cy = 96;
    for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? '#f9a13a' : '#d9412f'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 190, i / 40 * Math.PI * 2, (i + 1) / 40 * Math.PI * 2); g.fill(); }
    for (const [r, c] of [[54, '#8e2746'], [50, '#ffd257'], [42, '#ffb52e'], [34, '#fff0cf'], [27, '#ffd257']]) disc(g, cx, cy, r, c); ring(g, cx, cy, 16, 26, 4, '#f0742b');
    g.fillStyle = '#54204f'; const dome = (x, w, h) => { g.fillRect(x - w / 2, 118 - h * .2, w, 40); g.beginPath(); g.moveTo(x - w * .46, 118 - h * .2); g.bezierCurveTo(x - w * .7, 118 - h * .7, x - w * .1, 118 - h * .8, x, 118 - h); g.bezierCurveTo(x + w * .1, 118 - h * .8, x + w * .7, 118 - h * .7, x + w * .46, 118 - h * .2); g.fill(); };
    dome(88, 40, 46); dome(54, 16, 22); dome(122, 16, 22); dome(20, 22, 26); dome(156, 22, 26); g.fillRect(0, 122, W, 28); for (const x of [36, 140]) { g.fillRect(x - 3, 70, 6, 60); g.fillRect(x - 5, 84, 10, 3); disc(g, x, 69, 4, '#54204f'); }
    g.fillStyle = '#ffb52e'; for (let x = 6; x < W; x += 12) { g.beginPath(); g.arc(x, 150, 5, Math.PI, 0); g.fill(); }
    for (const [x, y, a, b] of [[30, 34, '#28c2b5', '#1b3fa6'], [150, 42, '#ffd257', '#d9216a'], [66, 22, '#d9216a', '#fff0cf'], [118, 18, '#1b3fa6', '#28c2b5']]) { g.fillStyle = a; g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x + 8, y); g.lineTo(x, y + 9); g.lineTo(x - 8, y); g.fill(); g.fillStyle = b; g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x + 8, y); g.lineTo(x, y + 9); g.fill(); g.strokeStyle = '#fff0cf'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + 9); g.quadraticCurveTo(x - 6, y + 26, x + 4, 116); g.stroke(); }
  },
};
export const muralShape = W / H;
export const mural = name => paint('mural-' + name, NX * CELL, NY * CELL, (g, w, h) => {
  const c = document.createElement('canvas'); c.width = NX; c.height = NY; const q = c.getContext('2d', { willReadFrequently: true }), r = rng(9), edge = (i, e, n) => e === 1 || e === n - 2 ? '#ffd257' : i % 4 < 2 ? '#8e2746' : '#fff0cf'; q.save(); q.scale(SET, SET); SUBJECTS[name](q); q.restore();
  for (let i = 0; i < NX; i++) for (const e of [0, 1, 2, NY - 3, NY - 2, NY - 1]) { q.fillStyle = edge(i, e, NY); q.fillRect(i, e, 1, 1); } for (let i = 0; i < NY; i++) for (const e of [0, 1, 2, NX - 3, NX - 2, NX - 1]) { q.fillStyle = edge(i, e, NX); q.fillRect(e, i, 1, 1); }
  const d = q.getImageData(0, 0, NX, NY).data; g.fillStyle = '#3c342e'; g.fillRect(0, 0, w, h);
  return Array.from({ length: Math.ceil(NY / 9) }, (_, n) => () => { for (let y = n * 9; y < Math.min(NY, n * 9 + 9); y++) for (let x = 0; x < NX; x++) { const i = (y * NX + x) * 4, k = .78 + r() * .3; g.fillStyle = `rgb(${d[i] * k | 0},${d[i + 1] * k | 0},${d[i + 2] * k | 0})`; g.fillRect(x * CELL + .6 + r(), y * CELL + .6 + r(), CELL - 2.2, CELL - 2.2); } });
}, { repeat: false, later: true });
