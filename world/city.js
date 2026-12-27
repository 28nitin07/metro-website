// Delhi and New York sharing one skyline: brick blocks with fire escapes beside monuments, tanks and trees.
import * as THREE from 'three';
import { treat } from './paint.js';
import { merge } from './merge.js';
import * as T from './textures.js';
import { loft } from './people.js';

const GROUND = -3, { lerp } = THREE.MathUtils, std = o => new THREE.MeshStandardMaterial(o), at = (g, x, y, z) => g.translate(x, y, z), join = merge;
const cube = (w, h, d, x, y, z) => at(new THREE.BoxGeometry(w, h, d), x, y, z);
function block(w, h, d, x, z) {                                          // box whose walls repeat every 12 m × 12.8 m
  const g = cube(w, h, d, x, GROUND + h / 2, z), uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) { if (Math.abs(n.getY(i)) > .5) uv.setXY(i, .01, .01); else { const span = Math.max(1, Math.round((Math.abs(n.getX(i)) > .5 ? d : w) / 3)) / 4; uv.setXY(i, uv.getX(i) * span, 1 - (1 - uv.getY(i)) * h / 12.8); } }
  return g;
}

// ---- Monuments, one unit tall ----
const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg);
function qutub() {
  const red = [], pale = [], cut = [0, .4, .575, .705, .83, .955], rad = f => .092 - .073 * Math.pow(f, .82);
  for (let s = 0; s < 5; s++) {
    const y0 = cut[s], y1 = cut[s + 1], g = new THREE.CylinderGeometry(rad(y1), rad(y0), y1 - y0, 96, 10, true), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), f = 1 + .055 * (s % 2 ? Math.abs(Math.cos(a * 12)) : Math.cos(a * 24) * .6); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } g.computeVertexNormals();
    (s > 2 ? pale : red).push(at(g, 0, (y0 + y1) / 2, 0)); const b = rad(y1);
    if (s < 4) red.push(at(lathe([[b, -.034], [b * 1.12, -.022], [b * 1.18, -.014], [b * 1.42, -.004], [b * 1.42, .006], [b * 1.36, .006], [b * 1.36, .018], [b * 1.42, .018], [b * 1.42, .022], [b, .022]]), 0, y1, 0));
    for (let i = 1; i < (s ? 3 : 5); i++) { const f = i / (s ? 3 : 5), y = y0 + (y1 - y0) * f, k = rad(y) * 1.075; (s > 2 ? red : pale).push(at(lathe([[k * .9, -.006], [k, -.005], [k, .005], [k * .9, .006]]), 0, y, 0)); }
  }
  red.push(at(new THREE.SphereGeometry(.02, 20, 10, 0, 7, 0, 1.6), 0, .955, 0), at(new THREE.CylinderGeometry(.002, .002, .04), 0, .985, 0)); return [[red, '#c06c48'], [pale, '#e3cdb0']];
}
function gate() {
  const s = new THREE.Shape(); s.moveTo(-.33, 0); s.lineTo(.33, 0); s.lineTo(.33, .74); s.lineTo(-.33, .74); s.closePath(); const a = new THREE.Path(); a.moveTo(-.125, 0); a.lineTo(-.125, .43); a.absarc(0, .43, .125, Math.PI, 0, true); a.lineTo(.125, 0); a.closePath(); s.holes.push(a);
  const g = [at(new THREE.ExtrudeGeometry(s, { depth: .22, bevelEnabled: false, curveSegments: 24 }), 0, 0, -.11)], add = (w, h, d, y) => g.push(cube(w, h, d, 0, y, 0));
  add(.75, .02, .3, .75); add(.71, .018, .27, .727); add(.63, .13, .2, .83); add(.69, .018, .25, .902); add(.47, .045, .17, .93); add(.34, .03, .14, .965); g.push(at(lathe([[0, .03], [.07, .026], [.11, .01], [.115, 0]]), 0, .975, 0)); for (const x of [-.23, .23]) { g.push(cube(.075, .36, .03, x, .38, .112), at(new THREE.TorusGeometry(.03, .006, 6, 24), x, .64, .112)); } add(.74, .03, .29, .1);
  return [[g, '#d9bf93']];
}
function tomb() {
  const red = [], pale = [], dark = [], arch = (x, y, w, h, z) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h * .6); s.quadraticCurveTo(w / 2, h * .88, 0, h); s.quadraticCurveTo(-w / 2, h * .88, -w / 2, h * .6); s.closePath(); return at(new THREE.ShapeGeometry(s, 10), x, y, z); };
  red.push(cube(2.1, .16, 1.3, 0, .08, 0)); pale.push(cube(2.13, .014, 1.33, 0, .166, 0)); for (let i = 0; i < 17; i++) dark.push(arch(-.96 + i * .12, 0, .07, .12, .652));
  red.push(cube(1.26, .3, .9, 0, .32, 0), cube(.54, .37, 1, 0, .355, 0)); pale.push(cube(1.28, .014, .92, 0, .475, 0), cube(.56, .016, 1.02, 0, .545, 0));
  for (const [x, w, h, z] of [[0, .27, .3, .502], [-.37, .1, .2, .452], [.37, .1, .2, .452], [-.54, .1, .2, .452], [.54, .1, .2, .452]]) { pale.push(arch(x, .17, w * 1.24, h * 1.12, z)); dark.push(arch(x, .17, w, h, z + .003)); }
  for (const x of [-.45, .45]) for (const z of [.3, -.3]) { pale.push(at(lathe([[.075, 0], [.08, .012], [.066, .05], [0, .078]], 24), x, .56, z)); for (let k = 0; k < 6; k++) red.push(cube(.01, .08, .01, x + Math.cos(k) * .06, .52, z + Math.sin(k) * .06)); }
  red.push(at(new THREE.CylinderGeometry(.158, .165, .09, 40), 0, .585, 0)); pale.push(at(lathe([[.158, 0], [.186, .05], [.196, .1], [.188, .15], [.16, .2], [.11, .245], [.05, .275], [0, .29]], 56), 0, .628, 0), at(new THREE.CylinderGeometry(.003, .004, .08), 0, .95, 0));
  return [[red, '#b35c3f'], [pale, '#efe5d4'], [dark, '#3a1b12']];
}
function lotus() {
  const g = [], petal = (a, r, h, w, lean) => {
    const pos = [], idx = [], U = 12, V = 14; for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { const v = j / V, u = i / U * 2 - 1, half = w * Math.pow(1 - Math.pow(v, 2.2), .72) * (.8 + .3 * v); pos.push(u * half, h * v - u * u * .03 * h, r * (1 - lean * Math.pow(v, 1.6)) - u * u * half * .75); } for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const k = j * (U + 1) + i; idx.push(k, k + 1, k + U + 1, k + 1, k + U + 2, k + U + 1); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); return q.rotateY(a);
  };
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; g.push(petal(a, .42, 1, .25, .8), petal(a + .35, .72, .68, .28, .42), petal(a, 1.02, .4, .3, -.18)); } return [[g, '#f1f1ec']];
}
const MONUMENTS = { qutub: [qutub, .12], gate: [gate, .39], tomb: [tomb, 1.07], lotus: [lotus, 1.25] };

export function buildCity(view, dusk, stops, roofFor, small) {
  const root = new THREE.Group(), r = T.rng(dusk ? 91 : 17), F = Array.from({ length: T.facadeCount }, () => []), bits = { metal: [], black: [], trim: [], wood: [], white: [], glass: [] }, C = view.D;
  const f = z => C / (C - z), lo = view.cam(stops[0]), hi = view.cam(stops[stops.length - 1]);
  const span = z => [lo - view.W / 2 / f(z) - 6, hi + (view.W * 1.1) / f(z) + 6];
  const furnish = (x, top, z, w, d, room) => {
    bits.trim.push(cube(w + .3, .35, d + .3, x, top + .1, z)); const n = 1 + r() * 2.6 | 0;
    for (let i = 0; i < n; i++) { const tx = x + (r() - .5) * (w - 1.6); let k = r(); if (room < 2.2) break; if (k >= .5 && room < 4.6) k = k < .75 ? .2 : .8;
      if (k < .5) { bits[r() < .75 ? 'black' : 'white'].push(at(lathe([[.5, 0], [.52, .1], [.5, .2], [.52, .35], [.5, .5], [.52, .7], [.5, .9], [.34, 1.06], [.16, 1.1], [.16, 1.18], [0, 1.18]], 20), tx, top + .55, z + d * .2)); bits.metal.push(cube(1, .3, 1, tx, top + .4, z + d * .2)); }
      else if (k < .72 && w > 6) { bits.wood.push(at(new THREE.CylinderGeometry(.95, 1.02, 1.9, 20), tx, top + 2.5, z)); bits.metal.push(at(new THREE.ConeGeometry(1.15, .75, 20), tx, top + 3.8, z)); for (const [a, b] of [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]]) bits.metal.push(cube(.1, 1.5, .1, tx + a, top + .8, z + b)); for (let q = 0; q < 4; q++) bits.metal.push(at(new THREE.CylinderGeometry(1.04, 1.04, .04, 20, 1, true), tx, top + 1.8 + q * .42, z)); }
      else if (k < .88) bits.trim.push(cube(2, 1.9, 2.2, tx, top + 1.1, z - d * .15)); else { bits.metal.push(cube(.05, 2.6, .05, tx, top + 1.5, z)); for (let q = 0; q < 4; q++) bits.metal.push(cube(1.2 - q * .2, .035, .035, tx, top + 2 + q * .22, z)); } }
  };
  const fireEscape = (x, z, floors, top) => { for (let i = 0; i < floors; i++) { const y = top - 2.9 - i * 3.2; if (y < 1) break; bits.metal.push(cube(3.4, .05, 1, x, y, z + .5), cube(3.4, .04, .04, x, y + .95, z + 1), cube(3.4, .03, .03, x, y + .5, z + 1), cube(.04, .95, 1, x - 1.7, y + .48, z + .5), cube(.04, .95, 1, x + 1.7, y + .48, z + .5)); for (let k = 0; k <= 11; k++) bits.metal.push(cube(.025, .95, .025, x - 1.7 + k * .31, y + .48, z + 1)); const s = new THREE.BoxGeometry(3.6, .06, .55).rotateZ(i % 2 ? .95 : -.95); bits.metal.push(at(s, x, y - 1.55, z + .45)); } };

  // Rows of buildings, nearest first. roofFor() says how tall each may be without reaching the words on a page.
  for (const [z, wMin, wMax, hMin, hMax, gap, depth] of [[-13, 7, 11, 6, 21, 12, 8], [-31, 9, 15, 8, 26, 3, 9], [-58, 10, 18, 12, 34, 4, 10], [-105, 12, 24, 16, 46, 8, 12], [-190, 16, 32, 24, 80, 14, 16], [-320, 20, 44, 40, 130, 26, 20]]) {
    if (small && z < -200) continue; let [x, end] = span(z);
    while (x < end) {
      const w = Math.round((wMin + r() * (wMax - wMin)) / 3) * 3, cx = x + w / 2, room = roofFor(x - .4, x + w + .4, z), open = room > 24 && z > -40, top = Math.min((open ? lerp(.45, 1, r()) * hMax : hMin + r() * (hMax - hMin)) + GROUND, room - (z > -70 ? 1 : 0));
      if (top > 2.2) { const h = top - GROUND, kind = z < -80 ? 3 + (r() * 3 | 0) : r() * T.facadeCount | 0; F[kind].push(block(w, h, depth, cx, z - depth / 2)); if (z > -70) furnish(cx, top, z - depth / 2, w, depth, room - top); if (z > -35 && kind < 3 && h > 7) fireEscape(cx + (r() - .5) * 2, z, Math.floor(h / 3.2), top); }
      x += w + r() * gap * (open ? .3 : 1);
    }
  }
  const glowing = dusk ? 1.5 : .12; F.forEach((g, i) => { if (!g.length) return; const m = new THREE.Mesh(join(g), std({ map: T.facade(i), emissiveMap: T.lit(i), emissive: '#ffffff', emissiveIntensity: glowing, roughness: .9 })); m.receiveShadow = true; root.add(m); });
  const paints = { metal: std({ color: '#27312e', metalness: .5, roughness: .6 }), black: std({ color: '#17191a', roughness: .5 }), trim: std({ color: '#b9ab92', roughness: .95 }), wood: std({ color: '#6b4a32', roughness: .9 }), white: std({ color: '#dcdcd4', roughness: .6 }) };
  for (const k in paints) if (bits[k].length) root.add(new THREE.Mesh(join(bits[k]), paints[k]));

  // Monuments: try spots near where each belongs, keep the tallest that clears the words
  const taken = [], stoneMap = T.stone();
  const place = (name, stop, want, z, tall, minTop = 6.6) => {
    const [make, half] = MONUMENTS[name], k = f(z), cam = view.cam(stop); let best = null;
    for (let p = -.44; p <= (dusk ? .46 : 1.1); p += .02) for (let h = tall; h > 4; h *= .94) { const x = cam + p * view.W / k; if (taken.some(([a, b, c]) => c === z && x + half * h > a && x - half * h < b)) continue; if (roofFor(x - half * h, x + half * h, z) < GROUND + h) continue; if (view.eye + (GROUND + h - view.eye) * k < minTop) break; const score = h / tall - Math.abs(p - want) * .9; if (!best || score > best.score) best = { x, h, score }; break; }
    if (!best) return; taken.push([best.x - half * best.h, best.x + half * best.h, z]); const g = new THREE.Group();
    for (const [list, color] of make()) { const geo = join(list.map(q => { if (!q.attributes.uv) q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); return q; })), p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + p.getZ(i)) * 5, p.getY(i) * 5); g.add(new THREE.Mesh(geo, std({ color, map: stoneMap, roughness: .85, side: THREE.DoubleSide }))); }
    g.children.forEach(m => { m.castShadow = z > -20; }); g.position.set(best.x, GROUND, z); g.scale.setScalar(best.h); g.rotation.y = name === 'gate' ? -.22 : name === 'tomb' ? .16 : 0; root.add(g);
  };
  if (dusk) { place('qutub', 5, .4, -16, 17); place('gate', 5, .17, -26, 15); place('tomb', 5, -.27, -30, 14); place('lotus', 4, .3, -30, 12); }
  else { place('qutub', 0, .42, -16.5, 19); place('gate', 0, .12, -27, 14); place('tomb', 1, .3, -30, 14); place('lotus', 1, -.05, -40, 13); }

  // Trees that move in the wind
  const wind = { value: 0 }, quads = [], trunks = [];
  for (const z of [-8.5, -10.5, -22]) { let [x, end] = span(z); for (x += r() * 6; x < end; x += (small ? 6 : 4) + r() * 9) { const limit = roofFor(x - 1.8, x + 1.8, z), h = Math.min(6.6 + r() * 3.4, limit - GROUND - .4); if (h < 5.4) continue; const pick = r(), kind = pick < .3 ? '#ff5a26' : pick < .46 ? '#ffc62e' : pick < .6 ? '#a583e8' : pick < .8 ? '#3f9a62' : '#1f8078'; trunks.push(at(loft([[0, .2, .2], [h * .4, .14, .14, .1], [h * .74, .07, .07, .2]], 8), x, GROUND, z)); for (let i = 0; i < 15; i++) quads.push([kind, x + .1 + (r() - .5) * 2.7, GROUND + h * (.62 + r() * .27), z + (r() - .5) * 2.2, .85 + r() * .85, r() * 6.28, (r() - .5) * .9]); } }
  if (trunks.length) root.add(new THREE.Mesh(merge(trunks), std({ color: '#4a3a2c', roughness: 1 })));
  const leaf = std({ map: T.leaves(), alphaTest: .36, side: THREE.DoubleSide, roughness: .9, color: dusk ? '#ffd2b0' : '#ffffff' });
  treat(leaf, .85); leaf.onBeforeCompile = s => { s.uniforms.wind = wind; s.vertexShader = 'uniform float wind;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 wp=instanceMatrix*vec4(0.,0.,0.,1.); transformed.x+=sin(wind*1.6+wp.x*.7+wp.y)*.07*(position.y+.6); transformed.y+=sin(wind*2.3+wp.x*1.3)*.03;'); };
  const grove = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), leaf, Math.max(1, quads.length)), o = new THREE.Object3D(); quads.forEach(([kind, x, y, z, s, a, b], i) => { grove.setColorAt(i, new THREE.Color(kind).offsetHSL((r() - .5) * .03, 0, (r() - .5) * .09)); o.position.set(x, y, z); o.rotation.set(b, b * .7, a); o.scale.setScalar(s); o.updateMatrix(); grove.setMatrixAt(i, o.matrix); }); grove.count = quads.length; grove.frustumCulled = false; root.add(grove);

  // Street
  const road = new THREE.Mesh(new THREE.PlaneGeometry(1400, 600).rotateX(-Math.PI / 2), std({ color: dusk ? '#6a5a4c' : '#787a74', roughness: 1 })); road.position.set((lo + hi) / 2, GROUND, -304); road.receiveShadow = true; root.add(road);
  return { root, update: t => { wind.value = t; }, dispose() { root.traverse(m => { m.geometry?.dispose(); m.material?.dispose?.(); }); } };
}
