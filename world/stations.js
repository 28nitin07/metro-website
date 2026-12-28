// Track, platforms and tunnels. Distances are metres; x runs along the line, z toward the viewer.
import * as THREE from 'three';
import { treat } from './paint.js';
import { mural, muralShape, RED, GOLD, CREAM } from './art.js';
import { merge } from './merge.js';
import * as T from './textures.js';

const std = o => new THREE.MeshStandardMaterial(o), at = (g, x, y, z) => g.translate(x, y, z), flat = g => g.index ? g.toNonIndexed() : g;
const cube = (w, h, d, x, y, z) => at(new THREE.BoxGeometry(w, h, d), x, y, z);
const WALL = 0, EDGE = 4.85;
export const FLOOR = 1.1;
export const STYLE = {
  2: { steel: '#1d4a3c', mosaic: ['#1f6a5a', '#f0b323', '#123f52'] },
  3: { steel: '#7a2a22', mosaic: ['#a33a2a', '#f0c25a', '#1f3f63'] },
};

// Flat surface whose texture is measured in metres and whose vertex colours carry the lamp light
function sheet(x0, x1, y0, y1, z, size, shade) {
  const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0, Math.max(1, Math.round((x1 - x0) * 1.5)), 16); at(g, (x0 + x1) / 2, (y0 + y1) / 2, z);
  const p = g.attributes.position, uv = g.attributes.uv, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), s = shade ? shade(x, y) : [1, 1, 1]; uv.setXY(i, x / size[0], y / size[1]); c.set(s, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
const slab = (w, h, d, x, y, z, s = 3) => { const g = cube(w, h, d, x, y, z), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const nx = Math.abs(n.getX(i)) > .5, ny = Math.abs(n.getY(i)) > .5; uv.setXY(i, (nx ? p.getZ(i) : p.getX(i)) / s, (ny ? p.getZ(i) : p.getY(i)) / s); } return g; };

// Riveted I-beam
const RIVET = new THREE.OctahedronGeometry(.03, 0).attributes;
export function beam(x, z, y0, y1, k = 1) {
  const h = y1 - y0, m = (y0 + y1) / 2, g = [cube(.36 * k, h, .045, x, m, z + .17 * k), cube(.36 * k, h, .045, x, m, z - .17 * k), cube(.045, h, .32 * k, x, m, z), cube(.5 * k, .5, .5 * k, x, y0 + .25, z)], rows = Math.max(0, Math.ceil((y1 - .1 - y0 - .8) / .34)), n = RIVET.position.count, spots = new Float32Array(rows * 2 * n * 3), facing = new Float32Array(spots.length);
  for (let i = 0; i < rows * 2; i++) { const dx = x + (i % 2 ? .13 : -.13) * k, dy = y0 + .8 + (i >> 1) * .34, dz = z + .17 * k + .026, p = RIVET.position.array; facing.set(RIVET.normal.array, i * n * 3); for (let q = 0, o = i * n * 3; q < n * 3; q += 3, o += 3) { spots[o] = p[q] + dx; spots[o + 1] = p[q + 1] + dy; spots[o + 2] = p[q + 2] + dz; } }
  return merge([...g, new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(spots, 3)).setAttribute('normal', new THREE.BufferAttribute(facing, 3))]);
}

export function buildStations(view, names, small) {
  const { W, S, D } = view, under0 = view.top - view.head * view.k, CEIL = under0 - 1.37, up = 3 + (under0 - 3.16) / (D / (D - EDGE - .1)) - 10.62;   // roofs hang just below the route strip
  const root = new THREE.Group(), out = new THREE.Group(), under = new THREE.Group(), loop = new THREE.Group(), bins = new Map(), loopBins = new Map(), lamps = [], glows = [], gap = S - W; root.add(out, under, loop);
  const P1 = S + W + gap * .36, P2 = 3 * S + W + gap * .64, N = view.n, LAP = (N + 1) * S, P3 = (N - 1) * S + W + gap * .36, P4 = N * S + W + gap * .5, P0 = P4 - LAP, sf = z => D / (D - z);
  const put = (mat, g, where = under) => { const all = where === loop ? loopBins : bins; let b = all.get(mat); if (!b) all.set(mat, b = { list: [], where }); b.list.push(flat(g)); };
  const M = {
    rail: std({ color: '#aab2b5', metalness: .95, roughness: .3 }), tie: std({ color: '#3c3026', roughness: 1 }), bed: std({ map: T.concrete(), color: '#5d564c', roughness: 1 }), bedIn: std({ map: T.concrete(), color: '#4a443c', roughness: 1 }),
    concrete: std({ map: T.concrete(), color: '#c9c4b8', roughness: .95 }), dark: std({ map: T.concrete(), vertexColors: true, roughness: .95 }), wood: std({ color: '#8a5b36', roughness: .7 }), third: std({ color: '#caa22c', roughness: .6 }),
    tactile: std({ map: T.tactile(), roughness: .62 }), lip: std({ map: T.concrete(), color: '#d8d3c6', roughness: .8 }), pipe: std({ color: '#6f6a5f', metalness: .5, roughness: .55 }), cable: std({ color: '#161412', roughness: .7 }),
    tube: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 3.2, 2.8) }), warm: new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3, 1.7) }),
    green: std({ color: '#24503f', metalness: .25, roughness: .5 }), black: std({ color: '#141617', roughness: .4, metalness: .2 }), brick: std({ map: T.facade(0), color: '#b8a294', roughness: 1 }),
  };
  M.scallopA = std({ color: RED, roughness: .6 }); M.scallopB = std({ color: CREAM, roughness: .6 }); M.scallopC = std({ color: GOLD, roughness: .6 }); M.lampOut = new THREE.MeshBasicMaterial({ color: '#fff3d6' });

  // ---- Track, the whole length ----
  for (const [a, b, bed, g] of [[P0, P1, M.bed, out], [P1, P2, M.bedIn, under], [P2, P3, M.bed, out], [P3, P4, M.bedIn, loop]]) {
    const rails = g === loop ? loop : out;
    put(bed, slab(b - a, .4, 7.4, (a + b) / 2, -.5, 1.4), g);
    for (const z of [2.25, 3.75]) { put(M.rail, cube(b - a, .05, .075, (a + b) / 2, -.03, z), rails); put(M.rail, cube(b - a, .1, .03, (a + b) / 2, -.1, z), rails); }
    put(M.third, cube(b - a, .05, .22, (a + b) / 2, .16, 1.3), rails);
    for (let x = a; x < b; x += .62) put(M.tie, cube(.24, .14, 2.5, x, -.23, 3), rails);
  }

  // ---- Elevated steelwork ----
  for (const [a, b] of [[P0, P1], [P2, P3]]) {
    put(M.green, cube(b - a, 1.5, .1, (a + b) / 2, -.75, -2.3), out); put(M.green, cube(b - a, .08, .3, (a + b) / 2, .03, -2.3), out);
    for (const y of [.62, 1.12]) put(M.green, at(new THREE.CylinderGeometry(.028, .028, b - a, 6).rotateZ(Math.PI / 2), (a + b) / 2, y, -2.2), out);
    for (let x = a; x < b; x += 1.9) put(M.green, cube(.07, 1.15, .07, x, .58, -2.2), out);
  }

  // ---- Platforms ----
  const floorGeo = [], signs = [];
  for (let i = 0; i < view.n; i++) {
    const inside = i === 2 || i === 3, x0 = i * S - .6, x1 = i * S + W + .6, len = x1 - x0, mid = (x0 + x1) / 2, cam = view.cam(i), home = inside ? under : out;
    put(M.concrete, slab(len, 1.3, .3, mid, .38, EDGE + .28), out); put(M.lip, slab(len, .1, .34, mid, FLOOR - .05, EDGE + .15), out);
    const t = new THREE.PlaneGeometry(len, .62).rotateX(-Math.PI / 2); at(t, mid, FLOOR + .002, EDGE + .63); const uv = t.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * len / .62, uv.getY(q)); put(M.tactile, t, out);
    const f = new THREE.PlaneGeometry(len, 9.4).rotateX(-Math.PI / 2); at(f, mid, FLOOR, EDGE + .94 + 4.7); const fp = f.attributes.position, fu = f.attributes.uv; for (let q = 0; q < fu.count; q++) fu.setXY(q, fp.getX(q) / 4.8, fp.getZ(q) / 4.8); floorGeo.push(f);
    for (const e of [x0, x1]) put(M.concrete, slab(.3, 1.3, 9.4, e, .38, EDGE + 5), out);

    const zc = 6.2, half = W / 2 * .965 / sf(zc), steel = inside ? std({ color: STYLE[i].steel, metalness: .2, roughness: .42 }) : M.green, top = inside ? CEIL : 10.7 + up;
    for (const s of [-1, 1]) { put(steel, beam(cam + s * half, zc, FLOOR, top), home); signs.push([cam + s * (half - (small ? .34 : .3)), 3.95, zc + .22, i]); }
    if (inside) {
      const st = STYLE[i], lit = (x, y) => { const d = (CEIL - y) / 5.2, pool = .9 + .1 * Math.cos((x - cam) * Math.PI * 2 / 4.2), k = (.5 + .56 * Math.exp(-d * 1.1)) * pool * (y > CEIL - .5 ? .82 : 1); return [k * 1.02, k, k * .93]; };
      const tile = std({ map: T.tile(), bumpMap: T.tileBump(), bumpScale: 1.2, vertexColors: true, roughness: .26, envMapIntensity: .55 });
      put(tile, sheet(i * S - .05, i * S + W + .05, -.4, CEIL, WALL, [2.4, 2.4], lit)); const band = std({ map: T.mosaic(i, st.mosaic), vertexColors: true, roughness: .34 });
      put(band, sheet(i * S, i * S + W, CEIL - 1.45, CEIL - .6, WALL + .02, [3.4, .85], lit)); put(band, sheet(i * S, i * S + W, 4.0, 4.22, WALL + .02, [.88, .22], lit));
      for (const y of [CEIL - 1.5, CEIL - .55]) put(steel, cube(W, .07, .07, i * S + W / 2, y, WALL + .03));
      for (const e of [i * S + .05, i * S + W - .05]) { put(steel, beam(e, .7, -.3, CEIL)); put(M.concrete, slab(.5, CEIL + .6, .6, e, CEIL / 2 - .2, -.32)); }
      for (let x = i * S + 1.4; x < i * S + W; x += 4.2) { const n = 3.2; put(M.tube, cube(n, .07, .1, x + n / 2, CEIL - .3, 2.6)); put(M.black, cube(n + .2, .07, .34, x + n / 2, CEIL - .22, 2.6)); lamps.push([x + n / 2, CEIL - .3, 2.6]); glows.push([x + n / 2, CEIL - .35, 2.7, 3.4, '#fff0cf', .34, 0]); }
      for (let x = i * S; x < i * S + W + .1; x += W / Math.max(2, Math.round(W / 4.2))) put(steel, cube(.24, .42, 14, x, CEIL - .1, 7));
    } else {
      put(M.green, cube(len + 1, .32, .12, mid, 10.62 + up, EDGE + .1), out); put(M.wood, cube(len + 1, .06, 9, mid, 10.72 + up, EDGE + 4.6), out); put(M.green, cube(len + 1, .05, .26, mid, 10.8 + up, EDGE + .1), out);
      for (let x = x0 - .4, q = 0; x < x1 + .4; x += .34, q++) put([M.scallopA, M.scallopB, M.scallopC, M.scallopB][q % 4], at(new THREE.CylinderGeometry(.13, .13, .05, 12).rotateX(Math.PI / 2), x, 10.44 + up, EDGE + .1), out);
      const near = (D - EDGE - .5) / D, gap = view.roofGap(i), from = gap ? cam + (gap[0] + .6) * near : i * S, room = gap ? (gap[1] - gap[0] - 1.5) * near : W, n = gap ? (room > 0 ? Math.max(1, Math.round(room / 6)) : 0) : Math.max(2, Math.round(W / 6)); for (let q = 0; q < n; q++) { const x = from + room * (q + .5) / n; put(M.black, cube(.03, .42, .03, x, 10.3 + up, EDGE + .5), out); put(M.green, at(new THREE.ConeGeometry(.26, .16, 20, 1, true), x, 10.08 + up, EDGE + .5), out); put(M.warm, at(new THREE.SphereGeometry(.085, 12, 8), x, 10 + up, EDGE + .5), out); glows.push([x, 9.98 + up, EDGE + .5, 1.5, '#ffd68a', .5, 1]); }
      for (const s of [-1, 1]) for (const d of [-1, 1]) put(M.green, at(new THREE.BoxGeometry(1.5, .1, .1).rotateZ(d * .8), cam + s * half + d * .5, 10.1 + up, zc), out);
    }
  }

  // ---- Tunnels ----
  const concreteLit = (x, y) => { const u = ((x % 3.6) + 3.6) % 3.6 - 1.8, d = Math.hypot(u, (y - 6.4) * .8), k = .1 + 1.15 * Math.exp(-d * d * .34); return [k * 1.2, k * .92, k * .58]; };
  // The last three close the loop from Contact back to Home. That part is built once and moved to whichever end you are at.
  for (const [a, b, open, where, art0] of [[P1, 2 * S, 0, under, 'peacock'], [2 * S + W, 3 * S, 1, under], [3 * S + W, P2, 0, under, 'sunrise'], [P3, N * S, 0, loop], [N * S, N * S + W, 1, loop], [N * S + W, P4, 0, loop, 'sunrise']]) {
    const z = open ? -11 : WALL, ext = open ? (where === loop ? Math.min(14, gap * .4) : 14) : 0;                  // the far wall runs on behind the near ones, but never out into daylight
     put(M.dark, sheet(a - ext, b + ext, -.7, CEIL + 4, z, [5, 5], concreteLit), where);
    const wide = Math.min(b - a - .9, (CEIL - 4.6) * muralShape), art = art0 && wide > 2.4, side = art0 === 'peacock' ? .2 : -.2;
    if (art) { const g = new THREE.PlaneGeometry(wide, wide / muralShape), hue = treat(new THREE.MeshBasicMaterial({ map: mural(art0) }), .5); const m = new THREE.Mesh(g, hue); m.position.set((a + b) / 2 + side, CEIL - .35 - wide / muralShape / 2, .06); m.layers.enable(1); where.add(m); }
    for (const [y, r, m] of art ? [] : [[8.6, .16, M.pipe], [8.1, .09, M.pipe], [5.2, .05, M.cable], [5.04, .05, M.cable], [4.88, .05, M.cable]]) put(m, at(new THREE.CylinderGeometry(r, r, b - a + ext * 2, 8).rotateZ(Math.PI / 2), (a + b) / 2, y, z + .25), where);
    for (let x = Math.ceil((a - ext * .85) / 3.6) * 3.6; x < b + ext * .85; x += 3.6) { if (!art) put(M.warm, cube(.5, .1, .12, x + 1.8, 6.4, z + .3), where); if (!open && !art) lamps.push([x + 1.8, 6.4, .8], ...where === loop ? [[x + 1.8 - LAP, 6.4, .8]] : []); if (!art) glows.push([x + 1.8, 6.4, z + .4, 2.6, '#ffb75e', .7, 0, where]); }
    const steel = M.columns ||= std({ color: '#3a4a44', metalness: .3, roughness: .6 });
    for (let x = a + 1.2; x < b - .6 && !art; x += 2.9) { put(steel, beam(x, .75, -.3, CEIL), where); if (open) for (const q of [-3.2, -7.4]) put(steel, beam(x + .4, q, -.3, CEIL), where); }
    for (let x = a + gap * .2; x < b - .6; x += 4.6) put(steel, beam(x, 5.7, -.4, CEIL, 1.1), where);
    if (open) { put(M.bedIn, slab(b - a + ext * 2, .4, 12, (a + b) / 2, -.5, -5.4), where); for (const c of [-1.4, -5.4]) for (const s of [-.75, .75]) put(M.rail, cube(b - a + ext * 2, .1, .075, (a + b) / 2, -.05, c + s), where === loop ? loop : out); }
  }
  for (const [a, b, where] of [[P1, P2, under], [P3, P4, loop]]) put(M.bedIn, slab(b - a, 1, 28, (a + b) / 2, CEIL + .55, 0), where);       // ceiling slab
  // Portals: brick retaining walls where the line dives under the street
  for (const [x, s] of [[P1, 1], [P2, -1], [P3, 1], [P0, -1]]) {
    put(M.concrete, slab(1.3, 24, 9.6, x + s * .65, 8.6, -4.2), out); put(M.concrete, slab(1.3, 14, 14, x + s * .65, 13, 6), out); put(M.lip, slab(1.7, .5, 9.8, x + s * .6, 5.95, -4.2), out); put(M.lip, slab(1.7, .5, 14, x + s * .6, 5.95, 7), out);
    put(M.brick, slab(.5, 24, 7, x - s * .1, 8.6, -5.4, 12), out);
  }

  // ---- Station plates on the columns ----
  const plate = i => T.paint('plate' + names[i], 512, 192, (g, w, h) => { g.fillStyle = '#0c0d0e'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(0, 14, w, 6); g.font = '700 96px "Anek Latin",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(names[i], w / 2, h / 2 + 22, w - 40); }, { repeat: false });
  for (const [x, y, z, i] of signs) { const m = new THREE.Mesh(new THREE.BoxGeometry(small ? .62 : .95, small ? .24 : .36, .03), [M.black, M.black, M.black, M.black, treat(new THREE.MeshBasicMaterial({ map: plate(i) }), .5), M.black]); m.position.set(x, y, z); m.layers.enable(1); (i === 2 || i === 3 ? under : out).add(m); }

  // ---- Signals: green while the train runs, red while it waits ----
  const signals = Array.from({ length: N }, (_, i) => {
    const x = i * S + W + gap * .16, z = .55; put(M.black, cube(.09, 5.2, .09, x, 2.2, z), out); put(M.black, cube(.42, 1.1, .3, x, 4.75, z + .1), out);
    return [[5.02, '#ff3a22'], [4.5, '#35ff8a']].map(([y, c]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(.12, 20), new THREE.MeshBasicMaterial({ color: c })), g = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.soft(), color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); m.position.set(x, y, z + .27); g.position.set(x, y, z + .3); g.scale.setScalar(1.1); out.add(m, g); return [m, g, new THREE.Color(c)]; });
  });

  for (const [mat, { list, where }] of [...bins, ...loopBins]) {
    const m = new THREE.Mesh(merge(list), mat); m.receiveShadow = true; if (mat !== M.concrete && mat !== M.lip) m.layers.enable(1); where.add(m);
  }

  // ---- Glows ----
  const halo = glows.map(([x, y, z, s, c, o, dayOnly, where = dayOnly ? out : under]) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.soft(), color: c, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); q.position.set(x, y, z); q.scale.setScalar(s); q.userData = { o, dayOnly, seed: x * 7.3 }; where.add(q); return q; });

  // ---- Polished platform floor with a true mirror image underneath ----
  const mirror = { image: { value: null }, size: { value: new THREE.Vector2(1, 1) }, band: { value: .1 }, shine: { value: .3 } };
  const fm = std({ map: T.floor(), roughness: .92 });
  fm.onBeforeCompile = s => { Object.assign(s.uniforms, { mImage: mirror.image, mSize: mirror.size, mBand: mirror.band, mShine: mirror.shine });
    s.fragmentShader = 'uniform sampler2D mImage;uniform vec2 mSize;uniform float mBand;uniform float mShine;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      vec2 mu=gl_FragCoord.xy/mSize; mu.y=1.-mu.y/mBand; vec3 mc=vec3(0.); float grit=diffuseColor.g;
      for(int i=0;i<7;i++){float k=float(i)-3.;mc+=texture2D(mImage,mu+vec2((grit-.2)*.006+k*.0007,k*.016)).rgb;}
      outgoingLight=mix(outgoingLight,mc/7.,mShine*(.55+grit*1.4)); #include <opaque_fragment>`.replace(' #include', '\n#include')); };
  const floor = new THREE.Mesh(merge(floorGeo.map(flat)), fm); floor.receiveShadow = true; root.add(floor);

  return {
    root, out, under, loop, LAP, lamps, mirror, P1, P2,
    update(t, { moving, night }) {
      signals.forEach(pair => pair.forEach(([m, g, c], i) => { const on = (i === 1) === moving; m.material.color.copy(c).multiplyScalar(on ? 2.4 : .12); g.material.opacity = on ? .85 : 0; }));
      halo.forEach(q => { const { o, dayOnly, seed } = q.userData; const flick = Math.sin(seed) > .82 && Math.sin(t * 31 + seed) * Math.sin(t * 7.3 + seed) > .72 ? .35 : 1; q.material.opacity = o * (dayOnly ? .25 + night : flick); });
    },
    dispose() { root.traverse(m => { m.geometry?.dispose?.(); [m.material].flat().forEach(q => q?.dispose?.()); }); },
  };
}
