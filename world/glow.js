// What the steel and glass reflect: a sky, a horizon, the ground, and a few bright or dark boxes around the train.
import * as THREE from 'three';
import { rng } from './textures.js';

const SKY = { day: ['#5b9bc9', '#f3f1e6', '#6f675a'], under: ['#15130f', '#3a352c', '#25211b'], dusk: ['#a8707a', '#ffcf8e', '#4d3c38'] };
function boxes(kind) {                                                 // width, height, depth, x, y, z, colour, strength
  const l = [], add = (...b) => l.push(b);
  if (kind === 'under') { for (const z of [-12, 6, 14, 24]) add(70, .7, 1.5, 0, 15, z, '#fff0d0', 11); for (let x = -30; x <= 30; x += 7.5) add(.8, 22, .8, x, 6, 26, '#0c0f0d', 1); add(80, 5, 1, 0, 4, 32, '#d9d3c2', .7); }
  else { const r = rng(5); for (let x = -40; x < 42; x += 7) { const h = 5 + r() * 12; add(6, h, 3, x, h / 2 - 3, 34, kind === 'day' ? '#8b7a68' : '#5b4346', .8); } add(4, 4, 4, kind === 'day' ? -22 : 26, kind === 'day' ? 30 : 9, 26, '#fff2d2', 40); }
  return l;
}

// Blurring that scene on the graphics chip means building several shaders first, which costs a phone most of a second.
// A small blurred reflection is quick to work out here instead. It is stored the way three.js stores its own (PMREM): a cube of images,
// each size blurrier than the one before. The blur is the same formula three.js uses (GGX, seen head on).
const SIDES = [(s, t) => [1, -t, -s], (s, t) => [-1, -t, s], (s, t) => [s, 1, t], (s, t) => [s, -1, -t], (s, t) => [s, -t, 1], (s, t) => [-s, -t, -1]];
function look(list, [a, b, c], x, y, z, out, o) {                      // the colour seen from the middle in one direction
  let near = 49, hit = null; const ix = 1 / (x || 1e-9), iy = 1 / (y || 1e-9), iz = 1 / (z || 1e-9);
  for (const { lo, hi, c: colour } of list) {
    const x0 = lo[0] * ix, x1 = hi[0] * ix, y0 = lo[1] * iy, y1 = hi[1] * iy, z0 = lo[2] * iz, z1 = hi[2] * iz;
    const t0 = Math.max(.1, Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), t1 = Math.min(near, Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)); if (t0 < t1) { near = t0; hit = colour; }
  }
  const s = Math.min(1, Math.max(0, -y / .12)), k = y > 0 ? Math.pow(y, .45) : s * s * (3 - 2 * s), from = (y > 0 ? 1.15 : .55) * (1 - k), to = y > 0 ? a : c;
  for (let i = 0; i < 3; i++) out[o + i] = hit ? hit[i] : b[i] * from + to[i] * k;
}
export function softGlow(kind, base = 64) {
  const rgb = (c, k = 1) => new THREE.Color(c).multiplyScalar(k).toArray(), sky = SKY[kind].map(c => rgb(c)), list = boxes(kind).map(([w, h, d, x, y, z, c, k]) => ({ lo: [x - w / 2, y - h / 2, z - d / 2], hi: [x + w / 2, y + h / 2, z + d / 2], c: rgb(c, k) }));
  const each = (n, f) => { let o = 0; for (const side of SIDES) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++, o++) { const [x, y, z] = side((i + .5) / n * 2 - 1, (j + .5) / n * 2 - 1), r = 1 / Math.hypot(x, y, z); f(o, -x * r, y * r, z * r, r); } };          // three.js looks ordinary cubes up mirrored
  const sharp = { n: base, c: new Float32Array(base * base * 18) }; each(base, (o, x, y, z) => look(list, sky, x, y, z, sharp.c, o * 3));
  const shrink = ({ n, c }) => { const m = n / 2, l = new Float32Array(m * m * 18); for (let f = 0; f < 6; f++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) l[((f * m + (j >> 1)) * m + (i >> 1)) * 3 + q] += c[((f * n + j) * n + i) * 3 + q] / 4; return { n: m, c: l }; };
  const blur = (n, rough, { n: m, c }) => {
    const a2 = rough ** 4, l = new Float32Array(n * n * 18), dir = new Float32Array(m * m * 24); each(m, (o, x, y, z, r) => dir.set([x, y, z, r * r * r], o * 4));
    each(n, (o, x, y, z) => { let r = 0, g = 0, b = 0, sum = 0; for (let p = 0, q = 0; p < dir.length; p += 4, q += 3) { const d = x * dir[p] + y * dir[p + 1] + z * dir[p + 2]; if (d <= 0) continue; const e = 1 + a2 + (a2 - 1) * d, w = d * dir[p + 3] / (e * e); r += c[q] * w; g += c[q + 1] * w; b += c[q + 2] * w; sum += w; } l[o * 3] = r / sum; l[o * 3 + 1] = g / sum; l[o * 3 + 2] = b / sum; }); return { n, c: l };
  };
  const half = shrink(sharp), quarter = shrink(half), eighth = shrink(quarter), rough = i => 1 - Math.sqrt(1 - i / 3), last = blur(base / 8, 1, eighth);
  const sizes = [sharp, half, blur(base / 4, rough(2), quarter), last, shrink(last)];     // the smallest is never looked at; it makes the count come out as three.js expects
  const faces = ({ n, c }) => SIDES.map((_, f) => { const d = new Uint16Array(n * n * 4).fill(15360); for (let i = 0; i < n * n; i++) for (let q = 0; q < 3; q++) d[i * 4 + q] = THREE.DataUtils.toHalfFloat(c[(f * n * n + i) * 3 + q]); return new THREE.DataTexture(d, n, n, THREE.RGBAFormat, THREE.HalfFloatType); });
  const t = new THREE.CubeTexture(faces(sizes[0])); t.mipmaps = sizes.slice(1).map(s => ({ image: faces(s) })); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.isPMREMTexture = true; t.needsUpdate = true; return t;
}
