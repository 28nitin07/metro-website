// The live 3D backdrop. The page scrolls as normal HTML; this camera follows it exactly.
import * as THREE from 'three';
import * as T from './textures.js';
import { softGlow } from './glow.js';
import { merge } from './merge.js';
import { Train } from './train.js';
import { buildPainter, treat } from './paint.js';
import { buildCity } from './city.js';
import { buildStations, FLOOR } from './stations.js';
import { buildCrowd, buildTraffic, buildBirds, buildKites, buildSteam, buildExpress } from './life.js';

const $ = s => document.querySelector(s), html = document.documentElement, body = document.body;
const scroller = $('.scroller'), stations = [...document.querySelectorAll('.station')], names = stations.map(s => s.dataset.name);
const calm = matchMedia('(prefers-reduced-motion: reduce)'), D = 26, EYE = 3, { clamp, smoothstep, lerp } = THREE.MathUtils;
const small = matchMedia('(max-width:760px), (pointer:coarse)').matches;

const canvas = document.createElement('canvas'); canvas.className = 'live'; canvas.setAttribute('aria-hidden', 'true');
const gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.info.autoReset = false;
const remember = v => { try { if (v) sessionStorage.dpr = v; return +sessionStorage.dpr || 9; } catch { return 9; } };          // a slow device keeps the setting it found
let dpr = Math.min(devicePixelRatio || 1, small ? 1.35 : 1.5, remember()), painter = buildPainter(gl, small);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), mirrorCam = new THREE.PerspectiveCamera(); mirrorCam.layers.set(1); camera.layers.enable(1);
scene.fog = new THREE.Fog('#dfe6e2', 40, 420);

// ---- Sky with drifting clouds ----
const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  depthWrite: false, uniforms: { t: { value: 0 }, x: { value: 0 }, asp: { value: 1 }, dusk: { value: 0 }, hz: { value: .25 }, sun: { value: new THREE.Vector2(.5, .4) } },
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader: `varying vec2 u;uniform float t,x,asp,dusk,hz;uniform vec2 sun;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<${small ? 3 : 4};i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
    vec3 L(vec3 c){return pow(c,vec3(2.2));}
    void main(){ float y=clamp((u.y-hz)/(1.-hz),0.,1.);
      vec2 wv=vec2((u.x-.5)*asp+x*.5,y); float warp=fbm(wv*2.2+t*.006); vec2 fl=vec2(cos((warp-.5)*3.4),sin((warp-.5)*3.4)); float stroke=n(vec2(dot(wv,fl)*7.,dot(wv,vec2(-fl.y,fl.x))*62.))-.5; float yy=clamp(y+(warp-.5)*.16+stroke*.09,0.,1.2);
      vec3 day=mix(L(vec3(1.,.85,.66)),L(vec3(.66,.86,.83)),smoothstep(0.,.42,yy)); day=mix(day,L(vec3(.31,.68,.76)),smoothstep(.38,1.05,yy));
      vec3 eve=mix(L(vec3(1.,.83,.42)),L(vec3(1.,.60,.36)),smoothstep(0.,.42,yy)); eve=mix(eve,L(vec3(.93,.52,.46)),smoothstep(.38,1.05,yy));
      vec3 c=mix(day,eve,dusk);
      vec2 so=(u-sun)*vec2(asp,1.); float sr=length(so)+stroke*.012, disc=mix(.27,.30,dusk);
      c=mix(c,mix(L(vec3(1.,.90,.68)),L(vec3(1.,.72,.34)),dusk),(smoothstep(disc*1.62,disc*1.60,sr)*.22+smoothstep(disc*1.32,disc*1.30,sr)*.30)); c=mix(c,mix(L(vec3(1.,.83,.42)),L(vec3(.98,.47,.27)),dusk),smoothstep(disc,disc-.008,sr)*.88); float persp=1./(y*1.5+.32); vec2 q=vec2((u.x-.5)*asp*persp+x,persp*1.9);
      float d=fbm(q*2.1+vec2(t*.03,t*.006)); float e=fbm(q*2.1+vec2(t*.03+.1,t*.006+.12)); float k=smoothstep(.43,.68,d)*smoothstep(.02,.3,y);
      vec3 cl=mix(mix(L(vec3(1.,.97,.89)),L(vec3(.95,.77,.69)),smoothstep(-.02,.03,e-d+.02+stroke*.05)),mix(L(vec3(1.,.86,.62)),L(vec3(.88,.45,.45)),smoothstep(-.02,.03,e-d+.02+stroke*.05)),dusk); c=mix(c,cl,smoothstep(.36,.50,k+stroke*.2)*mix(.62,.42,dusk));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); sky.frustumCulled = false; sky.renderOrder = 10; scene.add(sky);      // drawn after the solid things, so only the sky you can see is painted

// ---- Light ----
const key = new THREE.DirectionalLight('#fff', 3), fill = new THREE.HemisphereLight('#dcecf5', '#8d8068', 1.2), front = new THREE.DirectionalLight('#fff', .5), lamp = new THREE.PointLight('#ffb866', 0, 16, 1.4);
key.castShadow = true; key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); key.shadow.bias = -.0006; key.shadow.normalBias = .03; key.shadow.radius = 3;
for (const l of [key, fill, front, lamp]) { l.layers.enable(1); scene.add(l); } scene.add(key.target, front.target);
const MOODS = {   // key colour, strength, direction | hemisphere sky, ground, strength | front fill | fog colour, near, far | exposure
  day: ['#fff0d8', 3.3, [-9, 15, 13], '#cfe4f0', '#a08f74', 1.25, .45, '#dde4df', 40, 430], under: ['#fff1d6', 1.5, [-2, 16, 7], '#e6dcc4', '#5a5044', .82, .5, '#1a1714', 30, 90], dusk: ['#ffb472', 2.7, [13, 7, 11], '#f3c4a0', '#7d5f55', 1.15, .4, '#f2c494', 34, 330],
};
const mixMood = (a, b, k) => {
  const c = i => new THREE.Color(a[i]).lerp(new THREE.Color(b[i]), k), n = i => lerp(a[i], b[i], k);
  key.color = c(0); key.intensity = n(1); key.userData.dir = a[2].map((v, i) => lerp(v, b[2][i], k)); fill.color = c(3); fill.groundColor = c(4); fill.intensity = n(5); front.intensity = n(6); scene.fog.color = c(7); scene.fog.near = n(8); scene.fog.far = n(9);
};

// ---- Measure the page: buildings must stay below its words ----
const WORDS = 'h1, .intro p, .board, .sign, .hoarding, .bio, .lead, .map, .led, .gates, .posts, .back';
let view, words;
function readPage() {
  const v = view3d(); v.D = D; v.eye = EYE; v.S = v.stop * v.k; v.n = stations.length; v.cam = i => i * v.S + v.W / 2;
  words = stations.map(s => { const o = s.getBoundingClientRect(); return [...s.querySelectorAll(WORDS)].map(e => { const r = e.getBoundingClientRect(), x = (r.left - o.left) * v.k - v.W / 2; return { x0: x - .5, x1: x + r.width * v.k + .5, y0: v.yb + (v.vh - r.bottom) * v.k - .35, y1: v.yb + (v.vh - r.top) * v.k + .3 }; }).filter(r => r.y1 - r.y0 > .7); });
  return v;
}
const roofFor = stops => (x0, x1, z) => { const f = D / (D - z); let top = 1e3; for (const i of stops) { const c = view.cam(i), a = (x0 - c) * f, b = (x1 - c) * f; if (b < -view.W / 2 || a > view.W / 2) continue; for (const w of words[i]) if (b > w.x0 && a < w.x1) top = Math.min(top, EYE + (w.y0 - EYE) / f); } return top; };
// A clear patch of open sky at a stop, for kites: away from the words and the departures board
const taken = i => view.board?.(i) ? [...words[i], view.board(i)] : words[i];
function clearing(i, z, size, side, high = size) { const f = D / (D - z), r = size * f, h = high * f; for (let y = view.top - view.head * view.k - .7 - h; y > 6; y -= .4) for (let q = 0; q < 1; q += .04) { const x = side * view.W * (.46 - q * .9) ; if (Math.abs(x) + r > view.W / 2) continue; if (!taken(i).some(w => x + r > w.x0 && x - r < w.x1 && y + h > w.y0 && y - h < w.y1)) return [view.cam(i) + x / f, EYE + (y - EYE) / f, z]; } return null; }

// Where a kite's string may run without crossing a word. No such line, no kite.
function tether(i, spot, n) {
  if (!spot) return null; const [x, y, z] = spot, f = D / (D - z), c = view.cam(i);
  const clear = pull => [-1.3, 0, 1.3].every(sway => { for (let k = 0; k < 11; k++) { const q = k / 19, sx = (x + sway + (pull - sway) * q - c) * f, sy = EYE + (y - y * q - Math.sin(q * Math.PI) * 1.3 - EYE) * f; if (taken(i).some(w => sx > w.x0 && sx < w.x1 && sy > w.y0 && sy < w.y1)) return false; } return true; });
  const pull = [-9 - n * 2, -5, -2, 0, 3, 7, 12].find(clear); return pull === undefined ? null : [x, y, z, pull];
}

// ---- Departure board: real time, and a real countdown to the next express ----
const PERIOD = 24, pad = document.createElement('canvas'); pad.width = small ? 384 : 768; pad.height = pad.width / 3; const ink = pad.getContext('2d'); ink.scale(pad.width / 768, pad.width / 768); const padT = new THREE.CanvasTexture(pad); padT.colorSpace = THREE.SRGBColorSpace; padT.anisotropy = 8; let said = '', time = '', minute = 0;
const clock = new Intl.DateTimeFormat([], { hour: '2-digit', minute: '2-digit' });
function board(left, here) {
  const m = Math.floor(Date.now() / 6e4); if (m !== minute) { minute = m; time = clock.format(new Date()); }
  const next = names[here + 1] || names[0], key2 = time + left + next; if (key2 === said) return; said = key2; const g = ink;
  g.fillStyle = '#0a0b0b'; g.fillRect(0, 0, 768, 256); g.textBaseline = 'middle'; g.fillStyle = '#1b1d1d'; g.fillRect(0, 127, 768, 3);
  g.fillStyle = '#ffc70a'; g.beginPath(); g.arc(64, 66, 40, 0, 7); g.fill(); g.fillStyle = '#0a0b0b'; g.font = '800 54px "Anek Latin",sans-serif'; g.textAlign = 'center'; g.fillText('N', 64, 72);
  g.font = '700 60px "Anek Latin",sans-serif'; g.textAlign = 'left'; g.fillStyle = '#fff'; g.fillText(next, 128, 72, 330); g.fillText('Express', 128, 198, 330); g.textAlign = 'right'; g.font = '800 62px Doto,monospace'; g.fillStyle = '#8fe388'; g.fillText(time, 742, 70, 300); g.fillStyle = '#ffb52e'; g.fillText(left < 0 ? 'paused' : left ? left + ' s' : 'passing', 742, 196, 300);
  g.fillStyle = '#35b7e8'; g.save(); g.translate(64, 192); g.rotate(Math.PI / 4); g.fillRect(-28, -28, 56, 56); g.restore(); padT.needsUpdate = true;
}

// ---- Build ----
const envs = {}, envFor = k => envs[k] ||= softGlow(k, small ? 32 : 64), breathe = () => new Promise(r => setTimeout(r)), sheets = [...document.querySelectorAll('link[href*="fonts.googleapis"][rel=stylesheet]')], late = ms => new Promise(r => setTimeout(r, ms));
// The page's type decides how tall buildings may be, so wait for it, but never for long.
const fonts = Promise.race([late(2500), Promise.all(sheets.map(l => l.media !== 'print' || new Promise(r => { l.addEventListener('load', r); l.addEventListener('error', r); }))).then(() => document.fonts.ready).then(() => Promise.all(['700 60px "Anek Latin"', '800 60px Doto'].map(f => document.fonts.load(f)))).then(() => { said = ''; }, () => {})]);
const train = new Train(small ? 2 : 3); scene.add(train);
const expresses = [buildExpress(train), buildExpress(train)]; expresses.forEach(e => scene.add(e));
let set = null, mirrorT = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 0 });
function build() {
  if (set) { set.all.forEach(p => { scene.remove(p.root); (p.dispose || (() => p.root.traverse(m => { m.geometry?.dispose?.(); })))(); }); set.boards.forEach(b => scene.remove(b)); }
  view = readPage(); const v = view, d0 = v.cam(0) - v.W * 1.2, d1 = 2 * v.S, e0 = 3 * v.S + v.W * .6, e1 = v.cam(5) + v.W * 1.5;
  // The departures board hangs top right, unless a page's words need the room. Roof lamps hang in the gap between it and the name sign.
  const bw = Math.min(4.6, v.W * .29), bh = bw / 3, bx = v.W / 2 - v.pad - bw, edge = v.top - v.head * v.k - .25, hasBoard = i => !words[i].some(w => w.x1 > bx - .2 && w.y1 - .3 > edge - bh - .4);
  v.board = i => hasBoard(i) && { x0: bx - .5, x1: bx + bw + .5, y0: edge - bh - .8, y1: v.top };
  v.roofGap = i => hasBoard(i) ? [Math.max(-v.W / 2, ...words[i].filter(w => w.x1 < bx && w.y1 > edge - .9).map(w => w.x1)), bx - .1] : null;
  const st = buildStations(v, names, small), day = buildCity(v, false, [0, 1], roofFor([0, 1]), small), dusk = buildCity(v, true, [4, 5], roofFor([4, 5]), small), crowd = buildCrowd(v, small);
  const lanes = [[-19.2, 4.45, 8.5, 9, 1], [-22.2, 4.45, -10, 9, 1], [-26.5, -3, 6, 7], [-29, -3, -7, 8]];
  const cars = buildTraffic(lanes, d0 - 30, d1 + 20, false, small), carsE = buildTraffic(lanes, e0 - 30, e1 + 20, true, small);
  for (const [g, a, b, tone] of [[day.root, d0 - 40, d1 + 20, '#fbf6ea'], [dusk.root, e0 - 20, e1 + 40, '#d9c0ac']]) elevated(g, a, b, tone);
  const flock = (i, n, gap) => { const c = clearing(i, -34, 8.4, 1, 1.6); return c ? buildBirds(c[0], c[1] - 1.1, -34, n) : buildBirds(gap, 11.5, -9, v.tall ? 0 : n); }, birds = flock(0, small ? 7 : 12, .5 * v.S + v.W / 2 + 1), birdsE = flock(5, small ? 6 : 10, v.cam(5) + v.W * 3);
  const kite = (i, z, size, side, n) => tether(i, clearing(i, z, size, side), n), spots = [kite(0, -18, 1.1, 1, 0), kite(0, -30, 1.2, -1, 1), kite(1, -22, 1.1, 1, 2)].filter(Boolean), cols = [['#e8412c', '#ffc70a'], ['#2f9a8f', '#f4efe2'], ['#f2b80c', '#c4286b'], ['#d8325c', '#f4efe2']];
  const kites = buildKites(spots.map((s, i) => [...s, ...cols[i]])), kitesE = buildKites([kite(5, -22, 1.1, 1, 0), kite(5, -30, 1.1, -1, 1)].filter(Boolean).map((s, i) => [...s, ...cols[i + 2]]));
  const steam = buildSteam([[v.cam(0) + v.W * .62, -3, -15], [v.cam(1) - v.W * .7, -3, -17]]);
  const dayG = [day, cars, birds, kites, steam], duskG = [dusk, carsE, birdsE, kitesE], all = [st, crowd, ...dayG, ...duskG]; all.forEach(p => scene.add(p.root));
  const boards = names.map((_, i) => { const g = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: '#121415', roughness: .35, metalness: .3 }), h = bh, z = 4.6, f = D / (D - z); const b = new THREE.Mesh(new THREE.BoxGeometry(bw + .16, h + .16, .16), dark), s = new THREE.Mesh(new THREE.PlaneGeometry(bw, h), treat(new THREE.MeshBasicMaterial({ map: padT, toneMapped: false }), .5)); s.position.z = .09; g.add(b, s); for (const q of [-1, 1]) { const rod = new THREE.Mesh(new THREE.BoxGeometry(.05, 1.6, .05), dark); rod.position.set(q * bw * .38, h / 2 + .8, 0); g.add(rod); } g.scale.setScalar(1 / f); g.position.set(v.cam(i) + (v.W / 2 - v.pad - bw / 2) / f, EYE + (edge - .28 - h / 2 - EYE) / f, z); g.visible = hasBoard(i); scene.add(g); return g; });
  set = { st, crowd, dayG, duskG, all, boards, seen: new Set() }; size();
}
// Flyover and elevated railway in the middle distance
function elevated(g, a, b, tone) {
  const conc = new THREE.MeshStandardMaterial({ map: T.concrete(), color: tone, roughness: 1 }), steel = new THREE.MeshStandardMaterial({ color: '#4d665b', roughness: .7, metalness: .2 }), L = b - a, m = (a + b) / 2, geo = [], st = [];
  const c = (list, w, h, d, x, y, z) => list.push(new THREE.BoxGeometry(w, h, d).toNonIndexed().translate(x, y, z)); c(geo, L, .5, 7.4, m, 4.18, -20.7); for (const z of [-17, -24.3]) c(geo, L, .4, .22, m, 4.62, z);
  c(st, L, .9, 7, m, 5.1, -46); c(st, L, .1, .1, m, 6.6, -42.4); for (let x = a; x < b; x += 15) { c(geo, 1.5, 7.6, 1.6, x, .2, -20.7); c(geo, 3, .8, 5.4, x, 3.6, -20.7); } for (let x = a + 4; x < b; x += 11) { for (const z of [-43, -49]) c(st, .5, 9.4, .5, x, .3, z); c(st, 11, .3, .3, x, 4, -43); } for (let x = a; x < b; x += 2.4) c(st, .08, 1, .08, x, 6.1, -42.4);
  joinInto(geo, conc, g); joinInto(st, steel, g);
}
function joinInto(l, m, g) { const k = new THREE.Mesh(merge(l), m); k.receiveShadow = false; g.add(k); }

function size() {
  gl.setPixelRatio(dpr); gl.setSize(innerWidth, view.vh, false); const w = Math.round(innerWidth * dpr), h = Math.round(view.vh * dpr), f = D / (D - 4.85);
  const band = clamp((EYE + (FLOOR - EYE) * f - view.yb) / view.H + .012, .04, .3); view.band = band; mirrorT.setSize(Math.max(8, w >> 1), Math.max(8, Math.round(h * band) >> 1)); painter.size(w, h); set.st.mirror.image.value = mirrorT.texture; set.st.mirror.size.value.set(w, h); set.st.mirror.band.value = band; sky.material.uniforms.asp.value = w / h;
}
// Window onto the world: the plane of the page never moves, only the eye behind it
function aim(cam, x, ex, ey) {
  const n = 6, far = 700, s = n / D, l = (-view.W / 2 - ex) * s, r = (view.W / 2 - ex) * s, t = (view.top - EYE - ey) * s, b = (view.yb - EYE - ey) * s;
  cam.position.set(x + ex, EYE + ey, D); cam.updateMatrixWorld(); cam.projectionMatrix.makePerspective(l, r, t, b, n, far); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  mirrorCam.position.set(x + ex, 2 * FLOOR - EYE - ey, D); mirrorCam.updateMatrixWorld(); mirrorCam.projectionMatrix.makePerspective(l, r, -b, -(b + (t - b) * view.band), n, far); mirrorCam.projectionMatrixInverse.copy(mirrorCam.projectionMatrix).invert();
}

// Shadow pigment and highlight wash for each part of the line (plain display values, not light)
const rgb = (...c) => new THREE.Color().fromArray(c), ink1 = new THREE.Color(), ink2 = new THREE.Color(), PIGMENT = { day: [rgb(.10, .27, .42), rgb(1.04, 1, .92)], under: [rgb(.07, .25, .33), rgb(1.08, .99, .82)], dusk: [rgb(.33, .10, .34), rgb(1.07, .98, .86)] };

// ---- Run ----
const eye = { x: 0, y: 0, tx: 0, ty: 0 }; let t = 40, last = 0, prevX = null, speed = 0, lead = 0, rolled = 0, slow = 0, count = 0, dirty = true, paused = calm.matches, env = '';
if (!small) addEventListener('pointermove', e => { eye.tx = (e.clientX / innerWidth - .5) * 1.5; eye.ty = -(e.clientY / innerHeight - .5) * .5; }, { passive: true });
// Where the page is in this world. Past the middle of the loop's tunnel we are already on the way into Home, from the left.
const here3d = () => { const x = scroller.scrollLeft * view.k; return x > view.n * view.S ? x - (view.n + 1) * view.S : x; };
function step(dt) {
  const x = here3d(), n = view.n, p = x / view.S, cam = x + view.W / 2; if (prevX === null) prevX = x;
  if (Math.abs(x - prevX) > (n + .5) * view.S) prevX += Math.sign(x - prevX) * (n + 1) * view.S;          // changing ends inside the tunnel is not movement
  const v = clamp((x - prevX) / Math.max(dt, .004), -70, 70); rolled += x - prevX; prevX = x; speed += (v - speed) * Math.min(1, dt * 9); lead += (clamp(speed * .055, -2.2, 2.2) - lead) * Math.min(1, dt * 4);
  if (!paused) { t += dt; eye.x += (eye.tx + Math.sin(t * .21) * .22 - eye.x) * Math.min(1, dt * 2.5); eye.y += (eye.ty + Math.sin(t * .17) * .05 - eye.y) * Math.min(1, dt * 2.5); }
  const under = Math.max(smoothstep(p, 1.36, 1.58) * (1 - smoothstep(p, 3.42, 3.64)), smoothstep(p, n - .64, n - .42), 1 - smoothstep(p, -.63, -.41)), deep = (p > 1.7 && p < 3.3) || p > n - .3 || p < -.7, night = p > 2.5, stopped = body.dataset.state === 'stopped', here = clamp(Math.round(p), 0, names.length - 1);
  painter.mood(ink1.lerpColors(night ? PIGMENT.dusk[0] : PIGMENT.day[0], PIGMENT.under[0], under), ink2.lerpColors(night ? PIGMENT.dusk[1] : PIGMENT.day[1], PIGMENT.under[1], under));
  mixMood(night ? MOODS.dusk : MOODS.day, MOODS.under, under);
  const want = under > .5 ? 'under' : night ? 'dusk' : 'day'; if (want !== env) { env = want; scene.environment = envFor(want); } scene.environmentIntensity = (under > .5 ? .8 : .72) * (.35 + .65 * Math.abs(under * 2 - 1));
  key.target.position.set(cam, 1, 2); key.position.set(cam + key.userData.dir[0] * 2, 1 + key.userData.dir[1] * 2, 2 + key.userData.dir[2] * 2); front.position.set(cam - 8, 19, 30); front.target.position.set(cam, 3, 0);
  // Move the shadow camera in whole shadow pixels, or every shadow edge crawls while the train runs
  const back = new THREE.Vector3(...key.userData.dir).normalize(), right = new THREE.Vector3(0, 1, 0).cross(back).normalize(), upward = back.clone().cross(right), grid = (view.W + 14) / key.shadow.mapSize.x, gridY = 28 / key.shadow.mapSize.y, nudge = new THREE.Vector3();
  for (const [axis, g] of [[right, grid], [upward, gridY]]) { const q = axis.dot(key.target.position); nudge.addScaledVector(axis, Math.round(q / g) * g - q); } key.target.position.add(nudge); key.position.add(nudge);
  const sc = key.shadow.camera, w = view.W / 2 + 7; if (sc.right !== w) { sc.left = -w; sc.right = w; sc.top = 14; sc.bottom = -14; sc.near = 4; sc.far = 80; sc.updateProjectionMatrix(); }
  let near = null, best = 1e9; if (under > .05) for (const l of set.st.lamps) { const q = Math.abs(l[0] - cam); if (l[1] < 8 && q < best) { best = q; near = l; } } if (near) lamp.position.set(near[0], 5.6, 6.2); lamp.intensity = near ? 60 * under * smoothstep(9 - best, 0, 7) : 0;

  const nose = cam + view.W * .5 / (D / (D - 4.5)) * (view.W < 12 ? .84 : .8) + lead; train.position.set(nose, 0, 3); train.say(stopped ? 'Now at' : 'Next', stopped ? names[here] : body.dataset.next || names[here]);
  train.update(dt, t, { stopped, rolled, dark: Math.max(under, night ? .45 : 0), speed }); sky.visible = under < .999 || !deep;
  const u = sky.material.uniforms; u.t.value = t; u.x.value = x * .004; u.dusk.value = night ? 1 : 0; u.hz.value = (EYE + eye.y - view.yb) / view.H; u.sun.value.set(night ? .5 + (4.5 - p) * .2 : .60 - p * .22, night ? .47 : .60);
  const dayOn = p < 2.2, duskOn = p > 2.8; set.dayG.forEach(g => { g.root.visible = dayOn; if (dayOn) g.update?.(t); }); set.duskG.forEach(g => { g.root.visible = duskOn; if (duskOn) g.update?.(t); });
  set.st.under.visible = p > .9 && p < 4.1; set.st.loop.visible = p > n - 1.1 || p < .12; set.st.loop.position.x = p > 2.5 ? 0 : -set.st.LAP; if ((p > 1.05 && p < 3.95) || p > n - .95 || p < -.05) while (T.pending.length) work(T.pending); set.st.mirror.shine.value = lerp(.1, .36, under); set.st.update(t, { moving: !stopped, night: night ? 1 : 0 });
  set.crowd.update(paused ? 0 : dt, t, { cam, trainX: nose, open: train.open, stopped });

  // Express: over the city outdoors, through the centre tracks underground
  const phase = t % PERIOD, run = 5.2; if (stopped || !said) board(paused ? -1 : Math.max(0, Math.ceil(PERIOD - run - phase)), here); const e = expresses[0], f = expresses[1], q = (phase - (PERIOD - run)) / run; e.visible = f.visible = q > 0;
  if (q > 0) { const len = small ? 34 : 50; if (under < .5) { const half = view.W / 2 / (D / (D + 46)); e.position.set(lerp(cam - half - 6, cam + half + len + 6, q), 5.6, -46); } else e.position.set(lerp(2 * view.S + view.W - 30, 3 * view.S + len + 30, q), 0, -5.4); f.visible = false; }
  aim(camera, cam, eye.x, eye.y);
}
function draw() {
  gl.info.reset(); const sh = gl.shadowMap.autoUpdate; sky.visible && (sky.material.visible = true);
  gl.setRenderTarget(mirrorT); gl.clear(); gl.render(scene, mirrorCam); gl.shadowMap.autoUpdate = false; painter.draw(scene, camera, here3d() / view.k / view.vh, t); gl.shadowMap.autoUpdate = sh;
}
const work = list => { const more = list.shift()(); if (Array.isArray(more)) list.unshift(...more); };          // a big job hands back its smaller parts
let chores = [], idle = 0, tried = null, tuned = false, beat = 0, gaps = [], quick = false;
function frame(now) {
  requestAnimationFrame(frame);
  // Many phones refresh 120 times a second. Drawing every other time is a steady 60; chasing all 120 is uneven and heats the phone up.
  if (small && !quick) { gaps.push(now - beat); beat = now; if (gaps.length === 60) { quick = gaps.sort((a, b) => a - b)[15] < 10; gaps = []; } }
  if (quick && now - last < 12) return;
  window.travel?.(now); const dt = Math.min(.05, (now - last) / 1000 || .016), raw = now - last; last = now;
  if (paused && !dirty && here3d() === prevX && Math.abs(train.open - (body.dataset.state === 'stopped' ? 1 : 0)) < .01) { if (chores.length && ++idle % 4 === 0) work(chores); return; } dirty = false;
  step(calm.matches ? 1 : dt); draw();
  const still = body.dataset.state === 'stopped';
  if (still && !window.busy?.() && chores.length) { if (++idle % 2 === 0) { const from = performance.now(); do work(chores); while (chores.length && performance.now() - from < 3); } slow = count = 0; return; }
  // Too slow for this machine? Draw fewer pixels. Only resize while standing at a station: doing it mid-ride would itself be a stutter.
  if (raw < 200 && document.visibilityState === 'visible') { slow += raw; count++; }
  if (count >= 60 && still) {
    const ms = slow / count; slow = count = 0;
    if (tried && ms > tried.ms * .93) { dpr = tried.dpr; tuned = true; tried = null; remember(dpr); size(); }                         // no gain, so something else sets the pace (a battery saver, say)
    else if (ms > 18.5 && dpr > .75 && !tuned) { tried = { ms, dpr }; dpr = Math.max(.75, dpr * .84); remember(dpr); size(); } else tried = null;
  }
}

setInterval(() => { if (paused) dirty = true; }, 15000);          // the clock still keeps time while motion is off
const button = $('.motion');
const label = () => { button.setAttribute('aria-label', paused ? 'Play background motion' : 'Pause background motion'); button.dataset.on = !paused; };
button?.addEventListener('click', () => { paused = !paused; dirty = true; label(); });
calm.addEventListener('change', () => { paused = calm.matches; dirty = true; label(); });

// ---- Start: get the first station on screen, then quietly prepare the rest ----
const seen = { traverse: f => scene.traverseVisible(f), traverseVisible() {} };          // what this station needs, and nothing else
const compile = what => { gl.setRenderTarget(painter.raw); const done = gl.compileAsync(what, camera, scene); gl.setRenderTarget(null); return done; };
// Draw a hidden part of the line into a tiny buffer once, so its shapes are already on the graphics chip when you ride in.
const tiny = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType });
function preload(o) {
  if (!o.parent) return; const undo = []; for (let q = o; q && q !== scene; q = q.parent) { undo.push([q, q.visible]); q.visible = true; }
  const loose = []; o.traverse(m => { if (m.frustumCulled) { m.frustumCulled = false; loose.push(m); } }); const sh = gl.shadowMap.autoUpdate; gl.shadowMap.autoUpdate = false;
  gl.setRenderTarget(tiny); gl.render(scene, camera); gl.setRenderTarget(null); gl.shadowMap.autoUpdate = sh; loose.forEach(m => { m.frustumCulled = true; }); undo.forEach(([q, v]) => { q.visible = v; });
}
function prepare() {
  const parts = [set.st.under, set.st.loop, ...set.crowd.root.children, ...set.duskG.map(g => g.root), ...set.dayG.map(g => g.root), ...set.boards, expresses[0]], maps = new Set();
  chores = T.pending.splice(0);
  chores.push(() => { scene.traverse(o => { for (const m of [o.material].flat()) for (const k in m || {}) if (m[k]?.isTexture && m[k].image) maps.add(m[k]); }); chores.unshift(...[...maps].map(t => () => gl.initTexture(t))); }, ...parts.map(o => () => preload(o)));
}
// Ask every finished shader for its inputs up front. Asking between draws makes the page wait for the graphics chip each time.
const settle = () => gl.info.programs.forEach(p => { p.getUniforms(); p.getAttributes(); });
await breathe(); { const p = scroller.scrollLeft / view3d().stop; scene.environment = envFor(env = p > 1.48 && p < 3.53 ? 'under' : p > 2.5 ? 'dusk' : 'day'); } await breathe();
const early = [...painter.compile(), compile({ traverse: f => train.traverse(f), traverseVisible() {} })];          // these can cook while the fonts arrive
await fonts; build(); await breathe(); let wait = 0; new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(() => { const v = view3d(); if (Math.abs(v.W - view.W) > .01 || v.vh !== view.vh) { build(); if (window.world) prepare(); dirty = true; } }, 180); }).observe(scroller);
canvas.addEventListener('webglcontextlost', () => { canvas.remove(); dispatchEvent(new Event('world-failed')); });
step(.016); await Promise.all([...early, compile(seen)]); gl.setRenderTarget(null); settle(); await breathe();
body.prepend(canvas); step(.016); draw(); label(); button.hidden = false; requestAnimationFrame(() => canvas.classList.add('ready')); requestAnimationFrame(frame);
window.world = { gl, scene, get view() { return view; }, get words() { return words; }, get dpr() { return dpr; }, build, tick(s = 1 / 60, n = 1) { while (n--) step(s); draw(); } };
// The remaining shaders are prepared in the background while the first station is already moving.
// A few milliseconds at a time, so a ride that starts right away stays smooth.
setTimeout(async () => {
  const pause = () => new Promise(r => requestAnimationFrame(() => setTimeout(r))), jobs = []; let since = performance.now();
  const rest = async () => { if (performance.now() - since > 4) { await pause(); since = performance.now(); } };
  for (const o of scene.children.flatMap(c => c.isLight ? [] : c.isMesh || !c.children.length ? [c] : [...c.children])) { jobs.push(compile(o)); await rest(); }
  await Promise.all(jobs); for (const p of [...gl.info.programs]) { p.getUniforms(); p.getAttributes(); await rest(); }
  for (const k of ['under', 'dusk', 'day']) { envFor(k); await rest(); }
  prepare();
}, 120);
