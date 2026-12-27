// Passengers: smooth jointed figures, small enough on screen that posture matters more than faces.
import * as THREE from 'three';
import { merge } from './merge.js';

// A tube through elliptical rings: [y, radiusX, radiusZ, offsetX, offsetZ]
let fine = 1;                                                          // below 1: simpler shapes, for people seen through train windows
const seg3 = n => Math.max(6, Math.round(n * fine));
export function loft(rings, seg = 14) {
  seg = seg3(seg);
  const pos = [], idx = [], n = rings.length;
  for (const [y, rx, rz, ox = 0, oz = 0] of rings) for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2; pos.push(ox + Math.cos(a) * rx, y, oz + Math.sin(a) * rz); }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg, c = a + seg, d = b + seg; idx.push(a, c, b, b, c, d); }
  for (const j of [0, n - 1]) { const c = pos.length / 3, [y, , , ox = 0, oz = 0] = rings[j]; pos.push(ox, y, oz); for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg; j ? idx.push(a, c, b) : idx.push(a, b, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function tint(g, color) {
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g;
}
const ball = (rx, ry, rz, x, y, z, c, seg = 16) => tint(new THREE.SphereGeometry(1, seg3(seg), seg3(12)).scale(rx, ry, rz).translate(x, y, z), c);
const block = (w, h, d, x, y, z, c) => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
const darker = (c, k = .7) => new THREE.Color(c).multiplyScalar(k);

export const LOOKS = [
  { top: '#2f4a66', bottom: '#23272e', skin: '#9a6643', hair: '#15110f', bag: '#7b3b2a' },
  { top: '#a3243c', bottom: '#8a1d33', skin: '#a8714c', hair: '#17110e', kind: 'saree', sash: '#e2a02c' },
  { top: '#c9c2b2', bottom: '#454b52', skin: '#8a5a3b', hair: '#1a1412', kind: 'coat' },
  { top: '#e0d6c0', bottom: '#e8e2d2', skin: '#b07a55', hair: '#b4422c', kind: 'kurta', turban: 1 },
  { top: '#1f5e58', bottom: '#d8cdb6', skin: '#b98360', hair: '#1c1310', kind: 'kurta', long: 1, sash: '#d98d3a' },
  { top: '#4c4a46', bottom: '#1d1f24', skin: '#7f5236', hair: '#120e0c', bag: '#26313c', kind: 'coat' },
  { top: '#c98a2c', bottom: '#33475c', skin: '#c08d69', hair: '#2a1a12', long: 1 },
  { top: '#6d7f8c', bottom: '#2b2f36', skin: '#94623f', hair: '#8b8781', case: '#5a3a24' },
  { top: '#e4e1d8', bottom: '#4a5a45', skin: '#7a4c30', hair: '#0f0c0b', bag: '#c65a2e' },
  { top: '#2c6a8f', bottom: '#245a7c', skin: '#b67c57', hair: '#1b1310', kind: 'saree', sash: '#e7c14b' },
  { top: '#7c3f58', bottom: '#2a2d35', skin: '#c79673', hair: '#5a3520', long: 1, bag: '#d8cdb8' },
  { top: '#8a8f5a', bottom: '#d6ccb4', skin: '#8f5c3d', hair: '#17120f', kind: 'kurta' },
  { top: '#24272c', bottom: '#33383f', skin: '#d9a884', hair: '#8a5a2c', kind: 'coat', case: '#23211f' },
];
export const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86 });
export const clothInside = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, emissive: '#ffffff', emissiveIntensity: 0 });

function parts(o) {
  const { top, bottom, skin, hair, kind, sash } = o, body = [], head = [], arm = s => {
    const g = [tint(loft([[.03, .03, .03], [0, .058, .06], [-.12, .052, .056], [-.29, .043, .046, s * .012, .01], [-.42, .038, .04, s * .014, .035], [-.5, .036, .037, s * .012, .06]], 10), top)];
    g.push(ball(.034, .055, .038, s * .012, -.555, .075, skin, 10)); if (o.case && s > 0) g.push(block(.09, .28, .38, .02, -.76, .07, o.case), block(.02, .06, .12, .02, -.6, .07, '#1b1613')); return merge(g);
  };
  const bent = s => {                                                 // elbow folded, phone in hand
    const lower = new THREE.Matrix4().makeRotationX(-1.98).setPosition(s * .012, -.29, .012), g = [tint(loft([[.03, .03, .03], [0, .058, .06], [-.12, .052, .056], [-.3, .045, .048, s * .012, .01]], 10), top), tint(loft([[.02, .042, .044], [-.12, .04, .042], [-.235, .034, .035, -s * .03]], 10).applyMatrix4(lower), top), ball(.034, .034, .055, -s * .03, -.178, .285, skin, 10)];
    if (s > 0) g.push(tint(new THREE.BoxGeometry(.075, .15, .012).rotateX(-.5).translate(-.06, -.12, .315), '#0d1114'), tint(new THREE.PlaneGeometry(.064, .13).rotateX(-.5).rotateY(Math.PI).translate(-.06, -.12, .306), '#cfe6f2')); return merge(g);
  };
  const leg = () => {
    const wide = kind === 'kurta' ? 1.16 : 1;
    return merge([tint(loft([[.03, .086, .095], [-.1, .088, .098], [-.4, .066 * wide, .072 * wide], [-.62, .056 * wide, .062 * wide, 0, -.012], [-.8, .05 * wide, .058 * wide, 0, -.01]], 12), bottom),
      tint(new THREE.CapsuleGeometry(.043, .15, seg3(4) - 2, seg3(10)).rotateX(Math.PI / 2).scale(1, .85, 1).translate(0, -.835, .045), '#16110e')]);
  };
  body.push(tint(loft([[.84, .13, .1], [.9, .165, .125], [1, .158, .118], [1.1, .146, .107], [1.24, .172, .118], [1.35, .19, .115], [1.42, .172, .1], [1.465, .1, .078], [1.49, .062, .06]], 18), top));
  body.push(tint(loft([[1.45, .055, .056], [1.56, .046, .05, 0, .012]], 12), darker(skin, .86)));
  if (kind === 'coat') body.push(tint(loft([[.5, .2, .155], [.7, .19, .148], [.92, .178, .136], [1.1, .16, .12]], 18), top), tint(loft([[1.41, .1, .085], [1.49, .085, .08, 0, -.01], [1.5, .06, .06]], 14), darker(top, .72)));
  if (kind === 'kurta') body.push(tint(loft([[.46, .205, .15], [.7, .186, .14], [.95, .172, .128], [1.1, .15, .112]], 18), top));
  if (kind === 'saree') body.push(tint(loft([[.03, .2, .19], [.3, .185, .165], [.62, .18, .15], [.9, .175, .132], [1.02, .158, .118]], 20), bottom));
  if (sash) body.push(tint(loft([[.72, .05, .02, -.15, -.13], [1.05, .08, .022, -.1, -.128], [1.3, .09, .024, -.02, -.125], [1.44, .06, .05, .08, -.05]], 10), sash), tint(loft([[.98, .07, .02, -.12, .115], [1.2, .08, .022, -.04, .125], [1.44, .06, .05, .08, .04]], 10), sash));
  if (o.bag) body.push(tint(new THREE.CapsuleGeometry(.13, .2, seg3(6) - 2, seg3(14)).scale(1.02, 1, .66).translate(0, 1.2, -.18), o.bag), tint(new THREE.CapsuleGeometry(.085, .08, seg3(5) - 2, seg3(12)).scale(1, 1, .5).translate(0, 1.12, -.265), darker(o.bag, .8)));
  head.push(ball(.079, .108, .095, 0, .1, .012, skin), ball(.062, .05, .06, 0, .035, .03, skin), ball(.014, .022, .02, 0, .088, .108, skin, 8), ball(.012, .026, .018, .08, .095, 0, skin, 8), ball(.012, .026, .018, -.08, .095, 0, skin, 8));
  if (o.turban) head.push(ball(.112, .075, .125, 0, .175, -.008, hair), ball(.09, .06, .1, 0, .215, -.005, darker(hair, 1.15)), ball(.066, .065, .05, 0, .015, .05, '#2a211d'));
  else { head.push(ball(.09, .098, .102, 0, .135, -.02, hair)); if (o.long) head.push(tint(loft([[-.24, .05, .025, 0, -.095], [-.1, .085, .04, 0, -.088], [.06, .09, .055, 0, -.06], [.16, .07, .05, 0, -.04]], 12), hair)); if (kind === 'saree') head.push(ball(.05, .05, .045, 0, .1, -.12, hair, 12)); }
  return { body: merge(body), head: merge(head), armL: arm(-1), armR: arm(1), bentL: bent(-1), bentR: bent(1), leg: leg() };
}
const made = new Map(), get = (i, simple) => { i %= LOOKS.length; const k = i + (simple ? 's' : ''); if (!made.has(k)) { fine = simple ? .45 : 1; made.set(k, parts(LOOKS[i])); fine = 1; } return made.get(k); };

export class Person extends THREE.Group {
  constructor(look, reading = false, material = cloth) {
    super(); const p = get(look), mesh = (g, x = 0, y = 0) => { const m = new THREE.Mesh(g, material); m.position.set(x, y, 0); m.castShadow = true; if (y < 1) m.layers.enable(1); this.add(m); return m; };   // the floor only mirrors them from the waist down
    this.look = LOOKS[look % LOOKS.length]; this.body = mesh(p.body); this.head = mesh(p.head, 0, 1.535);
    this.armL = mesh(reading ? p.bentL : p.armL, -.205, 1.385); this.armR = mesh(reading ? p.bentR : p.armR, .205, 1.385); this.armL.rotation.z = -.07; this.armR.rotation.z = .07;
    this.legL = mesh(p.leg, -.08, .88); this.legR = mesh(p.leg, .08, .88);
    this.phase = look * 1.7 + Math.random() * 6; this.calm = LOOKS[look % LOOKS.length].kind === 'saree' ? .45 : 1; this.scale.setScalar(.97 + (look * 37 % 9) / 100);
  }
  walk(t, speed = 1) {
    const a = t * 6.6 * speed + this.phase, s = Math.sin(a) * .52 * this.calm;
    this.legL.rotation.x = s; this.legR.rotation.x = -s; this.armL.rotation.x = -s * .8; this.armR.rotation.x = s * .8;
    this.body.position.y = Math.abs(Math.cos(a)) * .022; this.head.position.y = 1.535 + this.body.position.y; this.body.rotation.y = -s * .12; this.head.rotation.set(0, 0, 0);
  }
  wait(t, reading) {
    const a = t * .8 + this.phase, look = Math.sin(t * .23 + this.phase * 3);
    this.legL.rotation.x = this.legR.rotation.x = 0; this.body.rotation.set(0, 0, Math.sin(a * .6) * .016); this.body.position.y = 0;
    this.head.position.y = 1.535 + Math.sin(a * 2) * .003;
    if (reading) { this.armR.rotation.x = -.2 + Math.sin(a * .7) * .03; this.armL.rotation.x = -.14; this.head.rotation.set(.42, 0, 0); }
    else { this.armL.rotation.x = Math.sin(a) * .03; this.armR.rotation.x = -Math.sin(a) * .03; this.head.rotation.set(0, THREE.MathUtils.smoothstep(Math.abs(look), .35, .75) * Math.sign(look) * .95, 0); }
  }
  // One merged, frozen copy for people sitting inside the coaches
  static frozen(look, matrix, seated) {
    const p = get(look, true), place = (g, x, y, rx = 0) => g.clone().applyMatrix4(new THREE.Matrix4().makeRotationX(rx).setPosition(x, y, 0));
    const g = [place(p.body, 0, 0), place(p.head, 0, 1.535), place(p.armL, -.205, 1.385, seated ? -.5 : 0), place(p.armR, .205, 1.385, seated ? -.5 : -2.5), place(p.leg, -.08, .88, seated ? -1.4 : 0), place(p.leg, .08, .88, seated ? -1.4 : 0)];
    return merge(g).applyMatrix4(matrix);
  }
}
