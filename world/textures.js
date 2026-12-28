// Every surface is painted here in code, so the site ships no image files.
import * as THREE from 'three';
import { truckArt, RED, GOLD, CREAM, TEAL, INK } from './art.js';

export const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const cache = new Map(), coarse = matchMedia('(max-width:760px), (pointer:coarse)').matches;          // phones get the big pictures at half size: that is all their screens show
export const pending = [];          // tunnel artwork, painted after the first station is on screen
export function paint(key, w, h, draw, { data = false, repeat = true, later = false } = {}) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'), k = coarse && w >= 1024 ? .5 : 1; c.width = w * k; c.height = h * k;
  const t = new THREE.CanvasTexture(c), go = () => { const g = c.getContext('2d'); g.scale(k, k); const parts = draw(g, w, h, rng(key.length * 97 + w)), done = () => { t.needsUpdate = true; }; if (Array.isArray(parts)) return [...parts, done]; done(); };
  later ? pending.push(go) : go();
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (!data) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = coarse ? 4 : 8; cache.set(key, t); return t;
}
const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function speckle(g, w, h, r, n, dark, light, max = 2) {
  if (coarse && w >= 1024) { n *= .4; max *= 1.5; }
  for (let i = 0; i < n; i++) { g.fillStyle = r() < .5 ? dark : light; const s = r() * max + .4; g.fillRect(r() * w, r() * h, s, s); }
}
function grime(g, w, h, r, n, color, size) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, s = size * (.4 + r());
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, s); q.addColorStop(0, color); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x + dx - s, y + dy - s, s * 2, s * 2); }
  }
}

// Glazed white subway tile, 2.4 m square per repeat
export const tile = () => paint('tile', 1024, 1024, (g, w, h, r) => {
  box(g, '#8d8676', 0, 0, w, h);
  const tw = 128, th = 64;
  for (let row = 0; row < h / th; row++) for (let i = -1; i < w / tw; i++) {
    const seed = rng(row * 31 + ((i + 8) % 8) * 7 + 3), l = 84 + seed() * 9, x = i * tw + (row % 2) * tw / 2, y = row * th;
    g.fillStyle = `hsl(${40 + seed() * 10},${14 + seed() * 10}%,${l}%)`; g.fillRect(x + 2, y + 2, tw - 4, th - 4);
    box(g, 'rgba(255,255,255,.5)', x + 3, y + 3, tw - 6, 3); box(g, 'rgba(70,58,36,.22)', x + 3, y + th - 7, tw - 6, 4);
    if (seed() < .07) { g.strokeStyle = 'rgba(60,48,30,.5)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + 10 + seed() * 60, y + 2); g.lineTo(x + 30 + seed() * 80, y + th - 3); g.stroke(); }
  }
  grime(g, w, h, r, 16, 'rgba(82,62,30,.12)', 190);
}, { later: true });
export const tileBump = () => paint('tileBump', 512, 512, (g, w, h) => {
  box(g, '#000', 0, 0, w, h);
  for (let row = 0; row < 16; row++) for (let i = -1; i < 8; i++) { const x = i * 64 + (row % 2) * 32, y = row * 32; box(g, '#999', x + 1, y + 1, 62, 30); box(g, '#fff', x + 3, y + 3, 58, 26); }
}, { data: true, later: true });

// Mosaic border: small stones laid as a jaali star, in the station's own colours
export const mosaic = (key, [field, star, line]) => paint('mosaic' + key, 1024, 256, (g, w, h, r) => {
  const s = 16, tone = (c, d) => { const k = new THREE.Color(c); k.offsetHSL(0, 0, d); return '#' + k.getHexString(); };
  box(g, '#5d5648', 0, 0, w, h);
  for (let y = 0; y < h / s; y++) for (let x = 0; x < w / s; x++) {
    const u = x % 16 - 7.5, v = y - 7.5, d = Math.abs(u) + Math.abs(v), m = Math.max(Math.abs(u), Math.abs(v));
    let c = field; if (y < 1 || y > 14) c = line; else if (y === 1 || y === 14) c = '#e9dfc6';
    else if (d < 2.5) c = line; else if (Math.min(d / 1.36, m) < 4.2) c = star; else if (Math.min(d / 1.36, m) < 5.1) c = '#e9dfc6'; else if (d > 12) c = line;
    g.fillStyle = tone(c, (r() - .5) * .13); g.fillRect(x * s + 1.2, y * s + 1.2, s - 2.4, s - 2.4); box(g, 'rgba(255,255,255,.18)', x * s + 2, y * s + 2, s - 5, 2);
  }
}, { later: true });

export const concrete = () => paint('concrete', 1024, 1024, (g, w, h, r) => {
  box(g, '#77736a', 0, 0, w, h); speckle(g, w, h, r, 26000, 'rgba(30,28,24,.16)', 'rgba(235,228,210,.12)', 3);
  grime(g, w, h, r, 26, 'rgba(24,20,16,.26)', 210); grime(g, w, h, r, 12, 'rgba(190,176,146,.14)', 240);
  for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h * .6, l = 120 + r() * 420, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, 'rgba(30,24,18,.36)'); q.addColorStop(1, 'rgba(30,24,18,0)'); g.fillStyle = q; g.fillRect(x, y, 3 + r() * 14, l); }
  for (let y = 0; y < h; y += 256) box(g, 'rgba(20,18,15,.4)', 0, y, w, 3);
});

// Platform floor: worn terrazzo squares, 4.8 m per repeat
export const floor = () => paint('floor', 1024, 1024, (g, w, h, r) => {
  box(g, '#7d776c', 0, 0, w, h); const n = 8, s = w / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = `hsl(${34 + r() * 10},${6 + r() * 6}%,${43 + r() * 8}%)`; g.fillRect(x * s + 1.5, y * s + 1.5, s - 3, s - 3); }
  speckle(g, w, h, r, 30000, 'rgba(24,22,18,.3)', 'rgba(240,232,214,.28)', 2.4); grime(g, w, h, r, 22, 'rgba(26,22,18,.2)', 180);
  for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(24,22,20,.5)'; g.beginPath(); g.ellipse(r() * w, r() * h, 3 + r() * 5, 2 + r() * 4, r() * 3, 0, 7); g.fill(); }
});
export const tactile = () => paint('tactile', 256, 256, (g, w, h, r) => {
  box(g, '#e8a90a', 0, 0, w, h); grime(g, w, h, r, 9, 'rgba(70,46,4,.26)', 80);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const cx = 25.6 + x * 51.2, cy = 25.6 + y * 51.2, q = g.createRadialGradient(cx - 4, cy - 5, 1, cx, cy, 17); q.addColorStop(0, '#ffe48a'); q.addColorStop(.6, '#f2b715'); q.addColorStop(.85, '#a87300'); q.addColorStop(1, 'rgba(120,80,0,0)'); g.fillStyle = q; g.fillRect(cx - 18, cy - 18, 36, 36); }
  box(g, 'rgba(60,40,4,.6)', 0, 0, w, 2); box(g, 'rgba(60,40,4,.6)', 0, 0, 2, h);
});

// ---- Train skin, drawn in metres: 16 m long, 2.4 m tall ----
const SX = 128, SY = 256;
const skin = (key, data, draw) => paint(key, 2048, 614, (g, w, h, r) => { g.save(); g.scale(SX, -SY); g.translate(0, -2.4); draw(g, r); g.restore(); }, { data });
export const steel = () => skin('steel', false, (g, r) => {
  box(g, '#f4e0b6', 0, 0, 16, 2.4);
  for (let i = 0; i < 900; i++) { g.fillStyle = r() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(40,52,58,.06)'; g.fillRect(r() * 16, r() * 2.4, .5 + r() * 2, .003 + r() * .006); }
  box(g, '#14181a', .2, 1.14, 15.6, 1.08);                              // window band
  box(g, '#f3b400', 0, .93, 16, .13); box(g, '#ffd75a', 0, 1.03, 16, .018); box(g, '#b98200', 0, .93, 16, .016);
  truckArt(g, 0, 16, .08, .91);
  for (const x of [2.05, 3.75, 7.15, 8.85, 12.25, 13.95]) { box(g, 'rgba(40,50,56,.5)', x, 0, .014, 2.4); box(g, 'rgba(255,255,255,.5)', x + .014, 0, .012, 2.4); }
  for (let x = .1; x < 16; x += .16) box(g, 'rgba(40,50,56,.35)', x, 2.3, .022, .022);
  const q = g.createLinearGradient(0, 0, 0, .5); q.addColorStop(0, 'rgba(46,20,40,.25)'); q.addColorStop(1, 'rgba(46,20,40,0)'); g.fillStyle = q; g.fillRect(0, 0, 16, .5);
});
export const steelRough = () => skin('steelRough', true, (g, r) => {    // green = roughness, blue = metalness
  box(g, 'rgb(0,96,20)', 0, 0, 16, 2.4);
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(0,${80 + r() * 50 | 0},20,.3)`; g.fillRect(r() * 16, r() * 2.4, .4 + r() * 2, .004 + r() * .01); }
  box(g, 'rgb(0,40,30)', .2, 1.14, 15.6, 1.08); box(g, 'rgb(0,96,20)', 0, 0, 16, 1.06);
});
export const steelBump = () => skin('steelBump', true, g => {
  box(g, '#808080', 0, 0, 16, 2.4);
  for (const x of [2.05, 3.75, 7.15, 8.85, 12.25, 13.95]) box(g, '#000', x, 0, .02, 2.4);
});
export const nose = () => paint('nose', 1024, 1024, (g, w, h) => {      // side view of the cab, 2.9 m × 3.2 m
  g.save(); g.scale(w / 2.9, -h / 3.2); g.translate(0, -3.2);
  box(g, '#f4e0b6', 0, 0, 2.9, 3.2); box(g, RED, 0, 0, 2.9, 1.05);
  for (let i = 0; i < 3; i++) { g.fillStyle = [GOLD, CREAM, TEAL][i]; g.beginPath(); g.moveTo(0, .92 - i * .13); g.quadraticCurveTo(1.6, .95 - i * .13, 2.9, .3 - i * .05); g.lineTo(2.9, .2 - i * .05); g.quadraticCurveTo(1.5, .8 - i * .13, 0, .82 - i * .13); g.fill(); }
  box(g, '#f3b400', 0, 1.05, 2.9, .13); box(g, '#ffd75a', 0, 1.15, 2.9, .018);
  g.fillStyle = '#080b0d'; g.beginPath(); g.moveTo(.86, 1.3); g.lineTo(.72, 2.4); g.quadraticCurveTo(.75, 3.2, 1.3, 3.2); g.lineTo(2.9, 3.2); g.lineTo(2.9, 1.18); g.lineTo(1.2, 1.18); g.closePath(); g.fill();
  box(g, '#0a0e10', .16, 1.36, .42, .9); box(g, 'rgba(40,50,56,.6)', .06, .2, .014, 2.5); box(g, 'rgba(40,50,56,.6)', .66, .2, .014, 2.5);
  box(g, '#2a3034', 0, 0, 2.9, .22); box(g, '#0b0e10', 2.05, .62, .85, .3);
  g.restore();
}, { repeat: false });
export const noseRough = () => paint('noseRough', 512, 512, (g, w, h) => {
  g.save(); g.scale(w / 2.9, -h / 3.2); g.translate(0, -3.2); box(g, 'rgb(0,90,20)', 0, 0, 2.9, 3.2); box(g, 'rgb(0,96,20)', 0, 0, 2.9, 1.18);
  g.fillStyle = 'rgb(0,18,60)'; g.beginPath(); g.moveTo(.86, 1.3); g.lineTo(.72, 2.4); g.quadraticCurveTo(.75, 3.2, 1.3, 3.2); g.lineTo(2.9, 3.2); g.lineTo(2.9, 1.18); g.lineTo(1.2, 1.18); g.closePath(); g.fill(); g.restore();
}, { data: true, repeat: false });

// ---- City walls. Each repeat is 4 bays × 4 floors. A matching map says which windows are lit. ----
const FACADES = [
  { wall: '#b5452f', brick: 1, trim: '#f3dcae' }, { wall: '#d9813c', brick: 1, trim: '#fbe9c4' }, { wall: '#8c3148', brick: 1, trim: '#f0c9a0' },
  { wall: '#f0c56b', trim: '#fff2d0' }, { wall: '#ea9384', trim: '#fff0dc' }, { wall: '#58a8a2', trim: '#f3ead0' },
];
export const facadeCount = FACADES.length;
export const facade = i => paint('facade' + i, 512, 512, (g, w, h, r) => {
  const f = FACADES[i], s = 128; box(g, f.wall, 0, 0, w, h);
  if (f.brick) for (let y = 0; y < h; y += 6) for (let x = -12; x < w; x += 14) { g.fillStyle = r() < .5 ? `rgba(30,10,4,${r() * .24})` : `rgba(255,206,170,${r() * .16})`; g.fillRect(x + (y / 6 % 2) * 7, y, 13, 5); }
  grime(g, w, h, r, 12, 'rgba(24,16,12,.22)', 120); if (!f.brick) speckle(g, w, h, r, 5000, 'rgba(40,30,20,.12)', 'rgba(255,255,255,.12)', 3);
  for (let y = 0; y < 4; y++) {
    box(g, 'rgba(20,12,8,.3)', 0, y * s + s - 5, w, 3); if (!f.brick || y === 0) box(g, f.trim, 0, y * s, w, 5);
    for (let x = 0; x < 4; x++) {
      const px = x * s + 34, py = y * s + 26, ww = 60, hh = 76;
      box(g, 'rgba(10,6,4,.45)', px - 3, py - 1, ww + 10, hh + 7); box(g, f.trim, px - 6, py - 11, ww + 12, 9); box(g, f.trim, px - 7, py + hh, ww + 14, 7);
      const q = g.createLinearGradient(px, py, px + ww, py + hh); q.addColorStop(0, '#8fa9b5'); q.addColorStop(.4, '#33444e'); q.addColorStop(1, '#131b20'); g.fillStyle = q; g.fillRect(px, py, ww, hh);
      const k = r(); if (k < .5) box(g, ['rgba(238,228,204,.75)', 'rgba(170,120,90,.7)', 'rgba(210,216,214,.6)'][r() * 3 | 0], px, py, ww, hh * (.2 + r() * .4));
      box(g, '#e7e0d0', px + ww / 2 - 1.5, py, 3, hh); box(g, '#e7e0d0', px, py + hh / 2 - 1.5, ww, 3);
      g.strokeStyle = '#d9d1bf'; g.lineWidth = 3; g.strokeRect(px, py, ww, hh);
      if (r() < .3) { box(g, '#d8d6cd', px + 14, py + hh - 22, 34, 24); box(g, '#7f8483', px + 17, py + hh - 18, 28, 15); box(g, 'rgba(0,0,0,.3)', px + 14, py + hh + 2, 34, 4); }
    }
  }
});
export const lit = i => paint('lit' + i, 512, 512, (g, w, h) => {
  const r = rng(i * 77 + 5); box(g, '#000', 0, 0, w, h);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (r() < .56) { box(g, ['#ffc46a', '#ffdb9a', '#ff9f4a', '#e9f0ff'][r() * 4 | 0], x * 128 + 35, y * 128 + 27, 58, 74); box(g, 'rgba(0,0,0,.6)', x * 128 + 62, y * 128 + 27, 3, 74); box(g, 'rgba(0,0,0,.6)', x * 128 + 35, y * 128 + 63, 58, 3); }
});

export const leaves = () => paint('leaves', 512, 512, (g, w, h, r) => {
  for (let i = 0; i < 620; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * 225, x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d, s = 9 + r() * 12;
    g.save(); g.translate(x, y); g.rotate(r() * 6.283); g.fillStyle = `hsl(48,14%,${38 + (1 - y / h) * 34 + r() * 26}%)`;
    g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * .62, s, 0); g.quadraticCurveTo(0, s * .62, -s, 0); g.fill(); g.restore();
  }
}, { repeat: false });
export const soft = () => paint('soft', 128, 128, (g, w) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,255,255,.5)'); q.addColorStop(.6, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); }, { repeat: false });
export const stone = () => paint('stone', 512, 512, (g, w, h, r) => {
  box(g, '#ffffff', 0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { g.fillStyle = `rgba(${60 + r() * 60 | 0},40,24,${r() * .1})`; g.fillRect(x * 64 + (y % 2) * 32 + 1, y * 32 + 1, 62, 30); }
  g.fillStyle = 'rgba(60,30,18,.18)'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 2); grime(g, w, h, r, 14, 'rgba(50,30,20,.2)', 110);
});
