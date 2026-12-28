// Everything that moves by itself: passengers, road traffic, passing trains, birds, kites, steam.
import * as THREE from 'three';
import { merge } from './merge.js';
import * as T from './textures.js';
import { Person, tint, loft } from './people.js';
import { FLOOR } from './stations.js';
import { NOSE_TO_DOORS } from './train.js';

const flat = g => g.index ? g.toNonIndexed() : g, at = (g, x, y, z) => g.translate(x, y, z), o3 = new THREE.Object3D();
const join = merge;
const box = (w, h, d, x, y, z, c) => tint(at(new THREE.BoxGeometry(w, h, d), x, y, z), c);

// ---- Passengers ----
export function buildCrowd(view, small) {
  const root = new THREE.Group(), r = T.rng(23), groups = [];
  const bench = (x, z, parent) => { const g = [], w = 2.2; for (let i = 0; i < 4; i++) g.push(box(w, .035, .1, x, FLOOR + .46, z - .2 + i * .125, '#9a673c')); for (let i = 0; i < 3; i++) g.push(box(w, .1, .03, x, FLOOR + .62 + i * .15, z + .28, '#8b5a33')); for (const s of [-1, 0, 1]) g.push(box(.05, .46, .5, x + s * w * .46, FLOOR + .23, z, '#23282a'), box(.05, .55, .05, x + s * w * .46, FLOOR + .7, z + .25, '#23282a')); const m = new THREE.Mesh(join(g), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 })); m.castShadow = m.receiveShadow = true; m.layers.enable(1); parent.add(m); };
  for (let i = 0; i < view.n; i++) {
    const g = new THREE.Group(), cam = view.cam(i), people = [], n = small ? 4 : Math.min(9, 5 + Math.round(view.W / 8)); root.add(g);
    const spots = []; for (let q = 0; q < n; q++) {
      const z = 6.5 + r() * 3.6, half = view.W / 2 / (view.D / (view.D - z)) * .92; let x, tries = 0; do x = cam + (r() * 2 - 1) * half; while (++tries < 30 && spots.some(s => Math.abs(s[0] - x) < 1.05)); spots.push([x, z]);
      const walks = q % 3 === 2, reading = !walks && r() < .5, p = new Person(i * 4 + q * 5, reading); p.position.set(x, FLOOR, z); g.add(p);
      p.rotation.y = walks ? (q % 2 ? 1 : -1) * Math.PI / 2 : [Math.PI, 2.5, -2.2, .5, -1.1][r() * 5 | 0] + (r() - .5) * .5; people.push({ p, walks, dir: q % 2 ? 1 : -1, v: .75 + r() * .4, half: half + 2, reading, cam, home: p.rotation.y });
    }
    if (!small) { bench(cam - view.W * .19, 9.6, g); if (i % 2) bench(cam + view.W * .2, 9.6, g); }
    groups.push({ g, people, cam });
  }
  // Riders who step off and on while the doors are open
  const movers = Array.from({ length: small ? 3 : 6 }, (_, i) => { const p = new Person(i * 5 + 3); p.visible = false; root.add(p); return { p, i, off: i % 2 === 0, d: 0, live: false }; });
  let since = 0, was = false;
  const start = (m, trainX, cam, lap) => {
    const door = trainX + NOSE_TO_DOORS[(m.i + lap) % 3] + (m.off ? .32 : -.32), side = (m.i + lap) % 4 < 2 ? 1 : -1, z = 6.4 + (m.i * 1.37 + lap) % 2.6, far = cam + side * (view.W / 2 / (view.D / (view.D - z)) + 1.4);
    m.path = [[door, 3.5], [door, 5.6], [door + side * .7, z], [far, z]]; if (!m.off) m.path.reverse(); m.d = -(m.i * .85); m.live = true;
  };
  let lap = 0;
  return {
    root,
    update(dt, t, { cam, trainX, open, stopped }) {
      for (const { g, people, cam: c } of groups) {
        g.visible = Math.abs(c - cam) < view.W * 1.05; if (!g.visible) continue;
        for (const q of people) { if (q.walks) { q.p.position.x += q.dir * q.v * dt; if ((q.p.position.x - q.cam) * q.dir > q.half) q.p.position.x = q.cam - q.dir * q.half; q.p.walk(t, q.v); } else q.p.wait(t, q.reading); }
      }
      if (stopped && open > .8) { if (!was || (since += dt) > 15) { since = 0; lap++; movers.forEach(m => start(m, trainX, cam, lap)); } was = true; } else if (!stopped) { was = false; movers.forEach(m => { if (m.live) { m.live = false; m.p.visible = false; } }); }
      for (const m of movers) {
        if (!m.live) continue; m.d += dt * 1.25; m.p.visible = m.d > 0; if (m.d <= 0) continue; let left = m.d, i = 0;
        for (; i < m.path.length - 1; i++) { const [ax, az] = m.path[i], [bx, bz] = m.path[i + 1], l = Math.hypot(bx - ax, bz - az); if (left <= l) { const k = left / l, want = Math.atan2(bx - ax, bz - az); m.p.position.set(ax + (bx - ax) * k, FLOOR, az + (bz - az) * k); let turn = want - m.p.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); m.p.rotation.y += m.d < .1 ? turn : turn * Math.min(1, dt * 7); break; } left -= l; }
        if (i === m.path.length - 1) { m.live = false; m.p.visible = false; } else m.p.walk(t, .95);
      }
    },
  };
}

// ---- Vehicles, each facing +x ----
const profile = (pts, w, c) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); return tint(at(new THREE.ExtrudeGeometry(s, { depth: w - .1, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 }), 0, 0, -(w - .1) / 2), c); };
const wheels = (xs, r, w) => xs.flatMap(x => [-1, 1].map(s => tint(at(new THREE.CylinderGeometry(r, r, .2, 16).rotateX(Math.PI / 2), x, r, s * (w / 2 - .08)), '#141414')));
const VEHICLES = [
  { len: 4.3, geo: () => join([profile([[-2.1, .3], [2.1, .3], [2.12, .72], [1.15, .92], [.45, 1.42], [-1.15, 1.45], [-1.75, .98], [-2.14, .92]], 1.74, '#ffffff'), profile([[-1.58, .95], [1, .95], [.4, 1.36], [-1.1, 1.38]], 1.78, '#1a2429'), ...wheels([-1.32, 1.32], .32, 1.74)]), colors: ['#e9ebe8', '#c7ccce', '#2b3338', '#8e2422', '#f2b80c', '#f2b80c', '#39556e'], lamp: 2.14, h: .7 },
  { len: 2.7, geo: () => join([profile([[-1.2, .3], [1.15, .3], [1.3, .75], [1, 1], [-1.2, 1]], 1.3, '#1f7a3f'), profile([[-1.22, 1.28], [.72, 1.28], [.5, 1.7], [-1.1, 1.72]], 1.32, '#f2b90f'), box(.06, .5, 1.24, .74, 1.15, 0, '#22292c'), box(.06, .5, 1.24, -1.15, 1.1, 0, '#1c5c31'), box(.9, .5, 1, -.5, 1.05, 0, '#17201c'), ...wheels([-.85], .24, 1.3), tint(at(new THREE.CylinderGeometry(.24, .24, .16, 16).rotateX(Math.PI / 2), 1, .24, 0), '#141414')]), colors: ['#ffffff'], lamp: 1.3, h: .75 },
  { len: 11, geo: () => join([profile([[-5.4, .35], [5.4, .35], [5.5, 1.2], [5.3, 3.05], [-5.4, 3.05]], 2.4, '#ffffff'), profile([[-5, 1.45], [5, 1.45], [4.9, 2.5], [-5, 2.5]], 2.44, '#1a2429'), ...[-3.4, -1.7, 0, 1.7, 3.4].map(x => box(.1, 1.05, 2.48, x, 1.97, 0, '#c9ccc9')), ...wheels([-3.4, 3.4], .48, 2.4)]), colors: ['#b8302a', '#2f7d4a', '#d9dfe0'], lamp: 5.5, h: .85 },
];
export function buildTraffic(lanes, x0, x1, dusk, small) {
  const root = new THREE.Group(), r = T.rng(dusk ? 7 : 8), kinds = VEHICLES.map(() => []), span = x1 - x0;
  for (const [z, y, v, every, cars] of lanes) { let x = x0; while (x < x1) { const k = r() < .62 ? 0 : cars || r() < .72 ? 1 : 2; x += VEHICLES[k].len / 2 + 2 + r() * every * (small ? 1.8 : 1); kinds[k].push({ x, z, y, v }); x += VEHICLES[k].len / 2; } }
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .15, envMapIntensity: .8 }), lampM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .92, .72).multiplyScalar(dusk ? 4 : 1.1) }), tailM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .08, .04).multiplyScalar(dusk ? 2 : .7) });
  const sets = kinds.map((list, k) => {
    if (!list.length) return null; const V = VEHICLES[k], w = k === 2 ? .9 : k ? .3 : .6, n = list.length, bulbs = x => join([-w, w].map(z => at(new THREE.SphereGeometry(.12, 8, 6).scale(.5, .8, 1.2), x, V.h, z)));
    const m = [new THREE.InstancedMesh(V.geo(), paint, n), new THREE.InstancedMesh(bulbs(V.lamp), lampM, n), new THREE.InstancedMesh(bulbs(-V.lamp + .02), tailM, n)]; m.forEach(q => { q.frustumCulled = false; root.add(q); }); list.forEach((c, i) => m[0].setColorAt(i, new THREE.Color(V.colors[r() * V.colors.length | 0]))); return { m, list };
  }).filter(Boolean);
  return { root, update(t) { for (const { m, list } of sets) { list.forEach((c, i) => { const d = ((c.x - x0 + c.v * t) % span + span) % span; o3.position.set(x0 + d, c.y, c.z); o3.rotation.set(0, c.v < 0 ? Math.PI : 0, 0); o3.scale.setScalar(1); o3.updateMatrix(); m.forEach(q => q.setMatrixAt(i, o3.matrix)); }); m.forEach(q => { q.instanceMatrix.needsUpdate = true; }); } } };
}

// ---- Birds: circling flock with beating wings, drawn in one call ----
export function buildBirds(cx, y, z, n) {
  const g = new THREE.BufferGeometry(), v = [], wing = [];
  for (const s of [-1, 1]) { v.push(0, 0, .16, s * .42, 0, .06, 0, 0, -.12, s * .42, 0, .06, s * .84, 0, -.12, 0, 0, -.12); wing.push(0, .6, 0, .6, 1, 0); } v.push(-.05, 0, -.1, .05, 0, -.1, 0, 0, -.34, -.04, 0, .16, .04, 0, .16, 0, 0, .28); wing.push(0, 0, 0, 0, 0, 0);
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('wing', new THREE.Float32BufferAttribute(wing, 1)); const time = { value: 0 };
  const m = new THREE.MeshBasicMaterial({ color: '#2b3338', side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.t = time; s.vertexShader = 'attribute float wing;uniform float t;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position; float ph=float(gl_InstanceID)*1.7; float beat=sin(t*8.5+ph)*smoothstep(-.4,.5,sin(t*.7+ph)); transformed.y+=wing*wing*.55*beat+wing*.1;'); };
  const mesh = new THREE.InstancedMesh(g, m, n); mesh.frustumCulled = false; const q = Array.from({ length: n }, (_, i) => [i * .21 + (i % 3) * .1, 2.6 + (i * 1.3) % 3, (i * .9) % 2.2]);
  return { root: mesh, update(t) { time.value = t; q.forEach(([a, rad, h], i) => { const k = t * .32 + a, x = cx + Math.sin(k * .5) * 2.6 + Math.cos(k) * rad, zz = z + Math.sin(k) * rad * .8; o3.position.set(x, y + h + Math.sin(k * 1.7 + i) * .6, zz); o3.rotation.set(0, -k + Math.PI, Math.sin(k) * .3); o3.scale.setScalar(1.1); o3.updateMatrix(); mesh.setMatrixAt(i, o3.matrix); }); mesh.instanceMatrix.needsUpdate = true; } };
}

// ---- Paper kites, a Delhi rooftop habit ----
export function buildKites(list) {
  const root = new THREE.Group(), s = new THREE.Shape([[0, -.75], [.62, .08], [0, .7], [-.62, .08]].map(p => new THREE.Vector2(...p))), tail = new THREE.Shape([[0, -.62], [.2, -.98], [-.2, -.98]].map(p => new THREE.Vector2(...p)));
  const kites = list.map(([x, y, z, pull, a, b], i) => { const g = new THREE.Group(), m = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .25, side: THREE.DoubleSide, roughness: .8 }); g.add(new THREE.Mesh(new THREE.ShapeGeometry(s), m(a)), new THREE.Mesh(new THREE.ShapeGeometry(tail), m(b))); const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(20 * 3), 3)).setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: 20 }, (_, k) => [.3, .34, .37, Math.max(0, .6 - k * .06)]).flat(), 4)), new THREE.LineBasicMaterial({ vertexColors: true, transparent: true })); line.frustumCulled = false; g.position.set(x, y, z); root.add(g, line); return { g, line, x, y, z, pull, i }; });
  return { root, update(t) { for (const { g, line, x, y, z, pull, i } of kites) { const a = t * .7 + i * 2.1; g.position.set(x + Math.sin(a) * 1.1 + Math.sin(a * 2.7) * .25, y + Math.sin(a * 1.6) * .6, z); g.rotation.set(-.2, Math.sin(a) * .5, Math.cos(a) * -.45); const p = line.geometry.attributes.position, ex = x + pull, ey = 0; for (let k = 0; k < 20; k++) { const u = k / 19; p.setXYZ(k, g.position.x + (ex - g.position.x) * u, g.position.y + (ey - g.position.y) * u - Math.sin(u * Math.PI) * 1.3, z + .02); } p.needsUpdate = true; } } };
}

// ---- Steam from the street ----
export function buildSteam(spots) {
  const root = new THREE.Group(), puffs = spots.flatMap(([x, y, z], s) => Array.from({ length: 8 }, (_, i) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.soft(), color: '#ffffff', transparent: true, depthWrite: false })); root.add(p); return { p, x, y, z, k: i / 8 + s * .37 }; }));
  return { root, update(t) { for (const { p, x, y, z, k } of puffs) { const u = (t * .14 + k) % 1; p.position.set(x + u * u * 2.2 + Math.sin(k * 40 + t) * .2, y + u * 6.5, z); p.scale.setScalar(.8 + u * 3.6); p.material.opacity = .34 * Math.sin(u * Math.PI) * (1 - u * .4); p.material.rotation = k * 9 + t * .2; } } };
}

// ---- A lighter copy of the train for the other tracks ----
export function buildExpress(train) {
  const g = new THREE.Group(); train.traverse(m => { if (m.isMesh && !m.isInstancedMesh && m !== train.beam && m.parent !== g) { const k = new THREE.Mesh(m.geometry, m.material); k.position.copy(m.position); if (m.parent !== train) k.position.set(0, 0, 0); k.renderOrder = m.renderOrder; g.add(k); } });
  const glow = new THREE.Sprite(train.glow.material.clone()); glow.position.copy(train.glow.position); glow.scale.setScalar(3); g.add(glow); return g;
}
