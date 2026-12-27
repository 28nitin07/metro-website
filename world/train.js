// The train: real openings in a steel shell, a lit interior you can see into, sliding doors.
import * as THREE from 'three';
import { treat } from './paint.js';
import { TEAL } from './art.js';
import { merge } from './merge.js';
import * as T from './textures.js';
import { Person, clothInside } from './people.js';

const L = 16, PITCH = 16.5, CAB = 2.9, FRONT = 13.95, DOORS = [2.9, 8, 13.1], DW = 1.4;
const WINDOWS = [[.45, 1.95], [3.95, 5.35], [5.55, 6.95], [9.05, 10.45], [10.65, 12.05], [14.05, 15.55]];
export const NOSE_TO_DOORS = DOORS.map(d => d - FRONT - CAB);
const std = o => new THREE.MeshStandardMaterial(o);
const at = (g, x, y, z) => g.translate(x, y, z);
const join = merge;

function rounded(path, x0, y0, x1, y1, r) {
  path.moveTo(x0 + r, y0); path.lineTo(x1 - r, y0); path.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0); path.lineTo(x1, y1 - r); path.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2);
  path.lineTo(x0 + r, y1); path.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI); path.lineTo(x0, y0 + r); path.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5); return path;
}
const metresToUv = g => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / L, (p.getY(i) - .72) / 2.4); return g; };
function sidePanel(front) {
  const len = front ? FRONT : L, s = new THREE.Shape(); s.moveTo(0, .72); s.lineTo(len, .72); s.lineTo(len, 3.12); s.lineTo(0, 3.12); s.closePath();
  for (const d of DOORS) s.holes.push(rounded(new THREE.Path(), d - DW / 2, 1.1, d + DW / 2, 3.04, .07));
  WINDOWS.forEach(([a, b], i) => { if (!(front && i > 3)) s.holes.push(rounded(new THREE.Path(), a, 1.98, b, 2.86, .11)); });
  return metresToUv(new THREE.ExtrudeGeometry(s, { depth: .07, bevelEnabled: false, curveSegments: 5 }));
}
function roof(len) {
  const pos = [], idx = [], N = 22; for (const x of [0, len]) for (let i = 0; i <= N; i++) { const a = i / N * Math.PI, c = Math.cos(a), s = Math.sin(a); pos.push(x, 3.08 + .66 * Math.pow(s, .72), 1.5 * Math.sign(c) * Math.pow(Math.abs(c), .5)); }
  for (let i = 0; i < N; i++) idx.push(i, i + 1, i + N + 1, i + 1, i + N + 2, i + N + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function cab() {                                                       // bullet-shaped loft, painted from the side
  const S = 34, N = 40, pos = [], uv = [], idx = [];
  for (let j = 0; j <= S; j++) {
    const s = 1 - Math.pow(1 - j / S, 1.8), top = .98 + 2.76 * Math.pow(1 - Math.pow(s, 2.5), .62), wide = 1.5 * Math.pow(1 - Math.pow(s, 4.4), .3), eave = Math.min(3.08, .72 + (top - .72) * .82);
    for (let i = 0; i <= N; i++) {
      const t = i / N; let y, z;
      if (t < .3) { y = .66 + (eave - .66) * t / .3; z = wide; } else if (t > .7) { y = .66 + (eave - .66) * (1 - t) / .3; z = -wide; }
      else { const a = (t - .3) / .4 * Math.PI, c = Math.cos(a); y = eave + (top - eave) * Math.pow(Math.sin(a), .72); z = wide * Math.sign(c) * Math.pow(Math.abs(c), .5); }
      const x = s * CAB; pos.push(x, y, z); uv.push(x / 2.9, (y - .55) / 3.2);
    }
  }
  for (let j = 0; j < S; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export class Train extends THREE.Group {
  constructor(coaches = 3) {
    super();
    const M = {
      steel: std({ map: T.steel(), roughnessMap: T.steelRough(), metalnessMap: T.steelRough(), bumpMap: T.steelBump(), bumpScale: 1.4, roughness: 1, metalness: 1, envMapIntensity: 1.15 }),
      nose: std({ map: T.nose(), roughnessMap: T.noseRough(), metalnessMap: T.noseRough(), roughness: 1, metalness: 1, envMapIntensity: 1.25, side: THREE.DoubleSide }),
      roof: std({ color: '#1d8088', metalness: .1, roughness: .45, side: THREE.DoubleSide }), dark: std({ color: '#1b1f21', metalness: .4, roughness: .7 }), frame: std({ color: '#33393b', metalness: .6, roughness: .55 }),
      glass: std({ color: '#0a151b', transparent: true, opacity: .34, roughness: .04, metalness: .1, envMapIntensity: 1.7, depthWrite: false }),
      leaf: std({ color: TEAL, metalness: .05, roughness: .4 }), yellow: std({ color: '#f3b400', roughness: .4, metalness: .1 }), rubber: std({ color: '#0c0e0f', roughness: .8 }),
      wall: std({ color: '#d5d3c6', emissive: '#b9ae90', emissiveIntensity: .62, roughness: .5 }), floor: std({ color: '#4d5254', emissive: '#4a4535', emissiveIntensity: .5, roughness: .4 }), ceiling: new THREE.MeshBasicMaterial({ color: '#d8d0bb' }),
      tube: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.9, 2.35) }), seat: std({ color: '#1f5f94', emissive: '#1f5f94', emissiveIntensity: .35, roughness: .45 }), pole: std({ color: '#e6eaeb', metalness: 1, roughness: .14, emissive: '#55503f', emissiveIntensity: .5 }),
      wheel: std({ color: '#777f82', metalness: .9, roughness: .4 }),
    };
    this.inside = [M.wall, M.floor, M.seat, M.pole];
    const by = {}, add = (m, g) => (by[m] ||= []).push(g), leaves = { l: { leaf: [], yellow: [], rubber: [], glass: [] }, r: { leaf: [], yellow: [], rubber: [], glass: [] } };
    const riders = []; this.wheels = []; const r = T.rng(41);
    for (let c = 0; c < coaches; c++) {
      const front = c === 0, x = -(FRONT + CAB) - c * PITCH, len = front ? FRONT : L, mid = x + len / 2;
      add('steel', at(sidePanel(front), x, 0, 1.43)); add('steel', at(sidePanel(front).rotateY(Math.PI), x + len, 0, -1.43)); add('roof', at(roof(len), x, 0, 0));
      if (front) add('nose', at(cab(), x + len, 0, 0)); else add('dark', at(new THREE.BoxGeometry(.6, 2.3, 2.5), x + L + .25, 2.05, 0));
      add('dark', at(new THREE.BoxGeometry(.06, 2.5, 2.9), x + .03, 2, 0));
      for (const px of [2.6, 9.4]) { add('roof', at(new THREE.BoxGeometry(3.6, .3, 1.7), x + px + .6, 3.82, 0)); add('dark', at(new THREE.BoxGeometry(1.2, .16, 1.74), x + px, 3.84, 0)); add('dark', at(new THREE.BoxGeometry(1.2, .16, 1.74), x + px + 1.3, 3.84, 0)); }
      add('floor', at(new THREE.BoxGeometry(len, .1, 2.86), mid, 1.05, 0)); add('ceiling', at(new THREE.BoxGeometry(len, .05, 2.8), mid, 3.12, 0));
      for (const z of [-.55, .55]) add('tube', at(new THREE.BoxGeometry(len - .5, .05, .16), mid, 3.075, z));
      add('glass', at(new THREE.PlaneGeometry(len - .1, 1), mid, 2.42, 1.44)); add('wall', at(new THREE.BoxGeometry(len, .86, .05), mid, 1.55, -1.38));
      WINDOWS.forEach(([a, b], i) => { if (front && i > 3) return; if (r() < .9) { const w = b - a; add('seat', at(new THREE.BoxGeometry(w, .1, .48), x + (a + b) / 2, 1.55, -1.1)); add('seat', at(new THREE.BoxGeometry(w, .55, .08), x + (a + b) / 2, 1.86, -1.32)); add('seat', at(new THREE.BoxGeometry(w, .52, .07), x + (a + b) / 2, 1.82, 1.32)); }
        for (const z of [-1.02, 1.02]) if (r() < .62) { const m = new THREE.Matrix4().makeRotationY(z < 0 ? 0 : Math.PI).setPosition(x + a + .4 + r() * (b - a - .8), .74, z); riders.push(Person.frozen(r() * 8 | 0, m, true)); } });
      for (const d of DOORS) {
        for (const s of [-.62, .62]) add('pole', at(new THREE.CylinderGeometry(.02, .02, 1.98, 8), x + d + s, 2.1, .3)); if (r() < .7) { const m = new THREE.Matrix4().makeRotationY(r() * 6.28).setPosition(x + d + (r() - .5) * 1.5, 1.1, -.45 + r() * .4); riders.push(Person.frozen(r() * 8 | 0, m, false)); }
        for (const [k, s] of [['l', -1], ['r', 1]]) {
          const q = leaves[k], cx = x + d + s * DW / 4, w = DW / 2, sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, 1.94); sh.lineTo(-w / 2, 1.94); sh.closePath(); sh.holes.push(rounded(new THREE.Path(), -w / 2 + .13, .86, w / 2 - .13, 1.76, .09));
          q.leaf.push(at(new THREE.ExtrudeGeometry(sh, { depth: .045, bevelEnabled: false, curveSegments: 4 }), cx, 1.1, 1.385)); q.yellow.push(at(new THREE.BoxGeometry(w, .13, .012), cx, 1.715, 1.437)); q.rubber.push(at(new THREE.BoxGeometry(.03, 1.94, .06), x + d + s * .014, 2.07, 1.41)); q.glass.push(at(new THREE.PlaneGeometry(w - .2, .96), cx, 2.41, 1.4));
        }
        add('tube', at(new THREE.BoxGeometry(.34, .035, .02), x + d, 3.085, 1.51));
      }
      add('pole', at(new THREE.CylinderGeometry(.018, .018, len - .6, 6).rotateZ(Math.PI / 2), mid, 2.86, .62)); add('pole', at(new THREE.CylinderGeometry(.018, .018, len - .6, 6).rotateZ(Math.PI / 2), mid, 2.86, -.62));
      for (let h = .5; h < len - .4; h += .52) for (const z of [-.62, .62]) add('yellow', at(new THREE.TorusGeometry(.065, .014, 3, 8), x + h, 2.7, z));
      for (const b of front ? [2.9, 12.6] : [2.9, 13.1]) {
        add('frame', at(new THREE.BoxGeometry(3, .2, .16), x + b, .52, 1.12)); add('frame', at(new THREE.BoxGeometry(.7, .34, 2.2), x + b, .55, 0));
        for (const s of [-1, 1]) { add('frame', at(new THREE.BoxGeometry(.42, .34, .2), x + b + s * 1, .46, 1.16)); for (let k = 0; k < 4; k++) add('pole', at(new THREE.TorusGeometry(.085, .02, 5, 12).rotateX(Math.PI / 2), x + b + s * .28, .5 + k * .055, 1.16)); this.wheels.push([x + b + s, .43]); }
      }
      for (const [bx, w, h] of [[5.6, 1.5, .42], [7.4, 1.6, .5], [9.3, 1.4, .36], [10.7, .9, .46]]) add('dark', at(new THREE.BoxGeometry(w, h, 2.3), x + bx, .72 - h / 2, 0));
    }
    const OUTSIDE = new Set([M.steel, M.nose, M.roof, M.dark, M.leaf, M.frame, M.rubber]);          // the only parts that need shadows and reflections
    const mesh = (g, m, parent = this) => { const k = new THREE.Mesh(g, m), shell = OUTSIDE.has(m); if (shell || m === M.glass || m === M.wall) k.layers.enable(1); k.castShadow = shell; k.receiveShadow = true; parent.add(k); return k; };
    for (const k in by) mesh(join(by[k]), M[k]).renderOrder = k === 'glass' ? 3 : 0;
    if (riders.length) mesh(merge(riders), clothInside);
    this.doors = ['l', 'r'].map(k => { const g = new THREE.Group(); for (const m in leaves[k]) mesh(join(leaves[k][m]), M[m], g).renderOrder = m === 'glass' ? 4 : 0; this.add(g); return g; });
    const wheel = join([new THREE.CylinderGeometry(.42, .42, .13, 28).rotateX(Math.PI / 2), at(new THREE.CylinderGeometry(.47, .47, .04, 28).rotateX(Math.PI / 2), 0, 0, -.07), at(new THREE.BoxGeometry(.6, .07, .02), 0, 0, .075), at(new THREE.BoxGeometry(.07, .6, .02), 0, 0, .075)]);
    this.rolling = new THREE.InstancedMesh(wheel, M.wheel, this.wheels.length); this.rolling.frustumCulled = false; this.rolling.layers.enable(1); this.add(this.rolling);

    // Side display
    const c = document.createElement('canvas'); c.width = 448; c.height = 288; this.pad = c.getContext('2d'); this.led = new THREE.CanvasTexture(c); this.led.colorSpace = THREE.SRGBColorSpace;
    const frame = mesh(new THREE.BoxGeometry(1.5, .98, .06), M.rubber); frame.position.set(-(FRONT + CAB) + 11.35, 2.42, 1.51); const face = mesh(new THREE.PlaneGeometry(1.4, .9), treat(new THREE.MeshBasicMaterial({ map: this.led, toneMapped: false }), .5)); face.position.set(-(FRONT + CAB) + 11.35, 2.42, 1.545);
    // Headlights
    const lamp = join([-.86, .86].map(z => at(new THREE.SphereGeometry(.1, 16, 10).scale(.7, .8, 1.5), -.52, 1.3, z))); mesh(lamp, new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5.4, 4.2) }));
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.soft(), color: '#ffe9b8', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); this.glow.position.set(-.4, 1.3, 1.2); this.glow.scale.setScalar(2); this.add(this.glow);
    const cone = new THREE.ConeGeometry(2.1, 15, 32, 1, true).rotateZ(Math.PI / 2).translate(7.3, 1.3, .3);
    this.beam = new THREE.Mesh(cone, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying float a;varying float e;void main(){a=clamp(1.-position.x/15.,0.,1.);vec4 v=modelViewMatrix*vec4(position,1.);e=pow(abs(normalize(normalMatrix*normal).z),2.);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float a;varying float e;uniform float k;void main(){gl_FragColor=vec4(vec3(1.,.9,.68)*a*a*e*k,1.);}' })); this.add(this.beam);
    this.open = 0; this.said = ''; this.m4 = new THREE.Matrix4();
  }
  say(a, b) {
    if (this.said === a + b) return; this.said = a + b; const g = this.pad; g.fillStyle = '#070604'; g.fillRect(0, 0, 448, 288); g.textAlign = 'center'; g.fillStyle = '#ffb02a'; g.shadowColor = '#ff8a00'; g.shadowBlur = 14;
    g.font = '800 88px Doto, monospace'; g.fillText(a, 224, 116, 420); g.fillText(b, 224, 224, 420); g.shadowBlur = 0; g.fillStyle = 'rgba(0,0,0,.32)'; for (let i = 0; i < 448; i += 5) g.fillRect(i, 0, 1.4, 288); for (let i = 0; i < 288; i += 5) g.fillRect(0, i, 448, 1.4); this.led.needsUpdate = true;
  }
  update(dt, t, { stopped, rolled, dark, speed }) {
    this.open += (stopped - this.open) * Math.min(1, dt * 4.2); this.doors[0].position.x = -this.open * .66; this.doors[1].position.x = this.open * .66;
    this.wheels.forEach(([x, y], i) => { this.m4.makeRotationZ(-rolled / .42).setPosition(x, y, 1.02); this.rolling.setMatrixAt(i, this.m4); }); this.rolling.instanceMatrix.needsUpdate = true;
    const sway = Math.min(1, Math.abs(speed) / 14); this.position.y = Math.sin(t * 13) * .008 * sway; this.rotation.x = Math.sin(t * 4.3) * .005 * sway;
    this.beam.material.uniforms.k.value = .05 + dark * .3; this.glow.material.opacity = .4 + dark * .5; clothInside.emissiveIntensity = .05;
  }
}
