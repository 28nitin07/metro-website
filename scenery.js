// Paints Delhi onto canvases once, then only slides them, so travel stays smooth.
window.scenery = (() => {
  const sky = document.querySelector('.sky');
  const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const across = (c, x0, x1, stops) => { const g = c.createLinearGradient(x0, 0, x1, 0); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
  const downward = (c, y0, y1, stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
  const box = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
  const poly = (c, pts, f) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.fillStyle = f; c.fill(); };
  const arch = (c, x, base, w, h) => { c.beginPath(); c.moveTo(x - w / 2, base); c.lineTo(x - w / 2, base - h * .58); c.quadraticCurveTo(x - w / 2, base - h * .86, x, base - h); c.quadraticCurveTo(x + w / 2, base - h * .86, x + w / 2, base - h * .58); c.lineTo(x + w / 2, base); c.closePath(); };

  const RED = ['#d99a70', '#e2a87c', '#c27a52', '#8d4d33'], MARBLE = ['#f4ede2', '#fffaf0', '#d8cdbf', '#a4988c'], STONE = ['#e6cfa9', '#f2dfbd', '#d3b586', '#a5875c'];

  // ---- Landmarks. h is height in px; base is ground level. ----
  function qutub(c, x, base, h) {
    const cut = [0, .4, .575, .705, .83, .955], r = f => h * (.092 - .073 * Math.pow(f, .82));
    for (let s = 0; s < 5; s++) {
      const y0 = base - h * cut[s], y1 = base - h * cut[s + 1], a = r(cut[s]), b = r(cut[s + 1]) * 1.04;
      poly(c, [[x - a, y0], [x + a, y0], [x + b, y1], [x - b, y1]], across(c, x - a, x + a, s > 2 ? MARBLE : RED));
      for (let i = 1; i < 14; i++) {                                    // fluting
        const k = -Math.cos(i / 14 * Math.PI);
        c.strokeStyle = i % 2 ? 'rgba(70,28,14,.34)' : 'rgba(255,226,196,.3)'; c.lineWidth = Math.max(.6, h * .0028);
        c.beginPath(); c.moveTo(x + a * k, y0); c.lineTo(x + b * k, y1); c.stroke();
      }
      const bands = s ? 2 : 4;                                          // carved inscription bands
      for (let i = 1; i <= bands; i++) {
        const f = i / (bands + 1), y = y0 + (y1 - y0) * f, w = a + (b - a) * f;
        box(c, x - w, y, w * 2, h * .009, 'rgba(98,42,22,.4)'); box(c, x - w, y - h * .003, w * 2, h * .003, 'rgba(255,232,205,.5)');
      }
      if (s < 4) {                                                      // corbelled balcony
        const w = b * 1.42;
        poly(c, [[x - b, y1 + h * .028], [x + b, y1 + h * .028], [x + w, y1 + h * .006], [x - w, y1 + h * .006]], across(c, x - w, x + w, ['#a7623f', '#b9704a', '#8a4a30', '#5b2d1d']));
        box(c, x - w, y1 - h * .009, w * 2, h * .016, across(c, x - w, x + w, RED));
        c.strokeStyle = 'rgba(90,40,24,.7)'; c.lineWidth = Math.max(.5, h * .002);
        for (let i = 0; i <= 12; i++) { const px = x - w + w * 2 * i / 12; c.beginPath(); c.moveTo(px, y1 - h * .009); c.lineTo(px, y1 - h * .022); c.stroke(); }
        c.beginPath(); c.moveTo(x - w, y1 - h * .022); c.lineTo(x + w, y1 - h * .022); c.stroke();
      }
    }
    const t = base - h * .955, w = r(.955);
    c.beginPath(); c.ellipse(x, t, w, h * .022, 0, Math.PI, 0); c.fillStyle = across(c, x - w, x + w, RED); c.fill();
    box(c, x - h * .002, t - h * .045, h * .004, h * .03, '#6a5a50');
  }

  function indiaGate(c, x, base, h) {
    const w = h * .66, L = x - w / 2, face = across(c, L, L + w, STONE), dark = 'rgba(92,64,34,.45)';
    box(c, L - w * .06, base - h * .05, w * 1.12, h * .05, face); box(c, L, base - h * .74, w, h * .7, face);
    box(c, L - w * .035, base - h * .1, w * 1.07, h * .025, face);
    box(c, L - w * .05, base - h * .765, w * 1.1, h * .03, face); box(c, L - w * .03, base - h * .735, w * 1.06, h * .012, dark);
    box(c, L + w * .03, base - h * .9, w * .94, h * .135, face); box(c, L - w * .01, base - h * .915, w * 1.02, h * .02, face); box(c, L + w * .02, base - h * .895, w * .96, h * .008, dark);
    box(c, L + w * .14, base - h * .955, w * .72, h * .042, face); box(c, L + w * .24, base - h * .985, w * .52, h * .032, face);
    c.beginPath(); c.ellipse(x, base - h * .985, w * .17, h * .018, 0, Math.PI, 0); c.fillStyle = face; c.fill();
    for (const s of [-1, 1]) {                                          // recessed side panels
      const px = x + s * w * .375;
      box(c, px - w * .062, base - h * .6, w * .124, h * .4, 'rgba(120,86,48,.22)'); box(c, px - w * .062, base - h * .6, w * .012, h * .4, dark);
      c.beginPath(); c.arc(px, base - h * .665, w * .045, 0, 7); c.strokeStyle = dark; c.lineWidth = h * .006; c.stroke();
    }
    for (let y = .12; y < .72; y += .035) box(c, L, base - h * y, w, Math.max(.5, h * .0016), 'rgba(92,64,34,.18)');
    c.fillStyle = 'rgba(80,54,28,.8)'; c.font = `700 ${h * .06}px "Anek Latin",sans-serif`; c.textAlign = 'center'; c.fillText('INDIA', x, base - h * .81);
    const round = (rw, rh) => { c.beginPath(); c.moveTo(x - rw, base); c.lineTo(x - rw, base - rh + rw); c.arc(x, base - rh + rw, rw, Math.PI, 0); c.lineTo(x + rw, base); c.closePath(); };
    round(w * .235, h * .605); c.fillStyle = '#f2dfbd'; c.fill(); round(w * .215, h * .585); c.fillStyle = across(c, x - w * .2, x + w * .2, ['#6b4d2c', '#a5875c', '#c9ab7c', '#a08055']); c.fill();
    c.save(); c.globalCompositeOperation = 'destination-out'; c.translate(-w * .035, 0); round(w * .165, h * .555); c.fill(); c.restore();
  }

  function lotus(c, x, base, h) {
    const petal = (px, w, ph, lean, tone) => {
      const tip = [px + lean, base - ph];
      for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(px, base); c.lineTo(px + s * w * .42, base); c.bezierCurveTo(px + s * w * .62, base - ph * .45, tip[0] + s * w * .2, base - ph * .8, ...tip); c.quadraticCurveTo(px + lean * .4, base - ph * .5, px, base); c.closePath();
        c.fillStyle = downward(c, base - ph, base, s < 0 ? ['#ffffff', tone[0], tone[1]] : [tone[0], tone[1], tone[2]]); c.fill();
      }
      c.strokeStyle = 'rgba(70,88,100,.35)'; c.lineWidth = Math.max(.5, h * .004);
      for (let i = 1; i < 6; i++) { const f = i / 6.5; c.beginPath(); c.moveTo(px - w * .46 * (1 - f * .7) + lean * f, base - ph * f); c.quadraticCurveTo(px + lean * f, base - ph * f - h * .03, px + w * .46 * (1 - f * .7) + lean * f, base - ph * f); c.stroke(); }
    };
    const A = ['#e9eef0', '#cdd6db', '#a3b0b8'], B = ['#f4f6f6', '#dce3e6', '#b0bcc3'];
    [[-.42, .7, -.03], [.42, .7, .03], [-.2, .9, -.01], [.2, .9, .01], [0, 1, 0]].forEach(([d, t, l]) => petal(x + h * d, h * .5, h * t, h * l, A));
    [[-.72, .48, -.12], [.72, .48, .12], [-.38, .62, -.05], [.38, .62, .05], [0, .68, 0]].forEach(([d, t, l]) => petal(x + h * d, h * .52, h * t, h * l, B));
    [[-1, .3, -.2], [1, .3, .2], [-.6, .36, -.08], [.6, .36, .08], [-.2, .38, 0], [.2, .38, 0]].forEach(([d, t, l]) => petal(x + h * d, h * .46, h * t, h * l, B));
    box(c, x - h * 1.35, base - h * .035, h * 2.7, h * .035, '#c3a78c');
  }

  function tomb(c, x, base, h) {
    const w = h * 1.35, wall = downward(c, base - h * .62, base, ['#d18a62', '#b9694a', '#8f4a34']);
    box(c, x - w * .78, base - h * .16, w * 1.56, h * .16, downward(c, base - h * .16, base, ['#c57b57', '#8a4632']));
    for (let i = 0; i < 17; i++) { arch(c, x - w * .73 + i * w * 1.46 / 16, base, w * .055, h * .12); c.fillStyle = '#54271b'; c.fill(); }
    box(c, x - w * .78, base - h * .172, w * 1.56, h * .014, '#efd9c4');
    const b = base - h * .17;
    box(c, x - w * .47, b - h * .3, w * .94, h * .3, wall); box(c, x - w * .2, b - h * .37, w * .4, h * .37, wall);
    box(c, x - w * .47, b - h * .312, w * .27, h * .014, '#f3e4d3'); box(c, x + w * .2, b - h * .312, w * .27, h * .014, '#f3e4d3'); box(c, x - w * .21, b - h * .384, w * .42, h * .016, '#f3e4d3');
    const bay = (px, aw, ah) => { arch(c, px, b, aw * 1.24, ah * 1.12); c.fillStyle = '#f0dfcd'; c.fill(); arch(c, px, b, aw * 1.1, ah * 1.05); c.fillStyle = '#b9694a'; c.fill(); arch(c, px, b, aw, ah); c.fillStyle = downward(c, b - ah, b, ['#3d1a12', '#74382a']); c.fill(); };
    bay(x, w * .2, h * .3); for (const s of [-1, 1]) { bay(x + s * w * .275, w * .075, h * .2); bay(x + s * w * .4, w * .075, h * .2); }
    for (const s of [-1, 1]) {                                          // chhatris
      const px = x + s * w * .34, y = b - h * .31; box(c, px - w * .055, y - h * .015, w * .11, h * .015, '#e8d2bd');
      for (let i = 0; i < 4; i++) box(c, px - w * .048 + i * w * .03, y - h * .075, w * .007, h * .062, '#a65a3f');
      c.beginPath(); c.ellipse(px, y - h * .075, w * .055, h * .052, 0, Math.PI, 0); c.fillStyle = across(c, px - w * .05, px + w * .05, MARBLE); c.fill();
    }
    const d = b - h * .37, R = h * .19;
    box(c, x - R * .82, d - h * .085, R * 1.64, h * .09, across(c, x - R, x + R, ['#d9a27f', '#e0b08d', '#a9654a'])); box(c, x - R * .9, d - h * .092, R * 1.8, h * .012, '#f3e4d3');
    c.beginPath(); c.moveTo(x - R * .84, d - h * .09); c.bezierCurveTo(x - R * 1.28, d - h * .24, x - R * .6, d - h * .34, x, d - h * .39); c.bezierCurveTo(x + R * .6, d - h * .34, x + R * 1.28, d - h * .24, x + R * .84, d - h * .09); c.closePath();
    const g = c.createRadialGradient(x - R * .4, d - h * .27, R * .05, x, d - h * .2, R * 1.35); ['#ffffff', '#f4eee4', '#cfc5b8', '#94887c'].forEach((s, i) => g.addColorStop(i / 3, s)); c.fillStyle = g; c.fill();
    box(c, x - h * .003, d - h * .455, h * .006, h * .07, '#b78b3a'); c.beginPath(); c.arc(x, d - h * .405, h * .009, 0, 7); c.fillStyle = '#d2a64c'; c.fill();
  }

  // ---- Everyday Delhi ----
  const PLASTER = ['#d9c7a8', '#cfa98a', '#c98f77', '#b8bfb9', '#d8d3c5', '#a96f56', '#bcae93', '#9fb0b5'];
  function building(c, r, x, base, w, h, dusk) {
    const col = PLASTER[r() * PLASTER.length | 0], top = base - h, floor = 15, n = Math.floor(h / floor), bays = Math.max(2, Math.round(w / 15)), bw = w / bays;
    box(c, x, top, w, h, col); box(c, x, top, w, h, across(c, x, x + w, ['rgba(255,244,220,.25)', 'rgba(0,0,0,0)', 'rgba(38,30,30,.3)']));
    for (let i = 0; i < 5; i++) box(c, x + r() * w, top, 1 + r() * 3, h * (.2 + r() * .5), 'rgba(50,40,34,.09)');   // rain streaks
    const balcony = r() < .5, side = r() * bays | 0;
    for (let f = 0; f < n; f++) {
      const y = top + 5 + f * floor; box(c, x, y + 12, w, 1, 'rgba(40,30,26,.25)');
      for (let b = 0; b < bays; b++) {
        const px = x + b * bw + bw * .22, ww = bw * .56, lit = dusk && r() < .5;
        box(c, px - .8, y - .8, ww + 1.6, 9.6, 'rgba(255,250,238,.55)'); box(c, px, y, ww, 8, lit ? ['#ffd98a', '#ffc062', '#fff0c0'][r() * 3 | 0] : downward(c, y, y + 8, ['#2b3b45', '#5f7682']));
        box(c, px + ww / 2 - .4, y, .8, 8, 'rgba(240,236,226,.7)'); box(c, px - 1.5, y - 2, ww + 3, 1.4, 'rgba(60,46,38,.5)');
        if (r() < .2) { box(c, px + ww * .4, y + 6, 6, 4.5, '#e4e2da'); box(c, px + ww * .4 + 1, y + 7, 2.6, 2.6, '#7b7f80'); }
        if (balcony && (b === side || b === side + 1)) { box(c, x + b * bw, y + 9, bw, 2, '#a5988a'); for (let k = 0; k < bw; k += 2.2) box(c, x + b * bw + k, y + 4, .7, 5, 'rgba(52,44,42,.75)'); box(c, x + b * bw, y + 4, bw, .8, 'rgba(52,44,42,.85)'); if (r() < .5) for (let k = 1; k < bw - 3; k += 4) box(c, x + b * bw + k, y + 4.5, 3, 4, ['#c04b3f', '#f1ede2', '#3f77a0', '#e0a93d'][r() * 4 | 0]); }
      }
    }
    box(c, x - 1.5, top - 3, w + 3, 4, '#c6b8a2'); box(c, x - 1.5, top + 1, w + 3, 1.5, 'rgba(50,38,32,.35)');
    if (r() < .6) { const mw = w * .32, mx = x + r() * (w - mw); box(c, mx, top - 15, mw, 12, col); box(c, mx + mw * .6, top - 15, mw * .4, 12, 'rgba(40,30,30,.25)'); box(c, mx - 1, top - 16.5, mw + 2, 2, '#b7aa96'); }
    for (let i = r() * 3 | 0; i--;) {                                    // rooftop water tanks
      const tx = x + 4 + r() * Math.max(2, w - 18), black = r() < .7;
      box(c, tx + 1, top - 7, 1.2, 5, '#5a4c44'); box(c, tx + 8, top - 7, 1.2, 5, '#5a4c44');
      box(c, tx, top - 17, 10.5, 11, across(c, tx, tx + 10.5, black ? ['#4c5256', '#24292c', '#101315'] : ['#f3f1ea', '#cfcdc6', '#8f8e89'])); for (let k = 0; k < 3; k++) box(c, tx, top - 15 + k * 3, 10.5, .7, 'rgba(255,255,255,.18)'); box(c, tx + 3, top - 18.5, 4.5, 2, '#2d3235');
    }
    if (r() < .4) { c.strokeStyle = '#4b4643'; c.lineWidth = 1; const ax = x + r() * w; c.beginPath(); c.moveTo(ax, top - 3); c.lineTo(ax, top - 24); c.moveTo(ax - 5, top - 21); c.lineTo(ax + 5, top - 21); c.moveTo(ax - 4, top - 18); c.lineTo(ax + 4, top - 18); c.stroke(); }
  }
  function tree(c, r, x, base, size) {
    c.strokeStyle = '#4a382b'; c.lineCap = 'round';
    for (const [dx, lw] of [[0, .09], [-.24, .05], [.26, .05]]) { c.lineWidth = size * lw; c.beginPath(); c.moveTo(x, base); c.quadraticCurveTo(x, base - size * .4, x + dx * size, base - size * .72); c.stroke(); }
    const tone = 88 + r() * 24, puffs = Array.from({ length: 7 }, () => [x + (r() - .5) * size * .85, base - size * (.62 + r() * .5), size * (.2 + r() * .14)]);
    for (let pass = 0; pass < 3; pass++) for (const [px, py, pr] of puffs) for (let i = 0; i < 120; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * pr, up = pass * .28, lx = px + Math.cos(a) * d - pass * pr * .1, ly = py + Math.sin(a) * d * .82 - up * pr;
      c.fillStyle = `hsl(${tone - 14 + r() * 16},${17 + r() * 13}%,${15 + pass * 9 + r() * 8}%)`; c.beginPath(); c.ellipse(lx, ly, size * (.012 + r() * .014), size * (.008 + r() * .009), a, 0, 7); c.fill();
    }
  }

  // ---- Layers. Slower layers sit further away. ----
  const SPEED = { far: .12, mid: .4, tower: .6, near: .72 };
  const layers = [];
  let vw = 0, vh = 0, stop = 1, blocks = [];
  const BASE = 12;                                                      // layers sit this far above the bottom edge

  // Where the words are, so nothing is painted behind them.
  const WORDS = 'h1, .intro p, .board, .sign, .hoarding, .bio, .lead, .gates, .posts, .back';
  function readPage() {
    blocks = [];
    document.querySelectorAll('.station').forEach((st, i) => {
      if (st.classList.contains('on-dark')) return;
      const o = st.getBoundingClientRect();
      st.querySelectorAll(WORDS).forEach(el => { const b = el.getBoundingClientRect(); blocks.push({ i, dusk: i > 2, x0: b.left - o.left, x1: b.right - o.left, bottom: b.bottom - o.top }); });
    });
  }
  // Tallest thing that fits between x0 and x1 of a layer without touching any words.
  function room(name, dusk, pad, x0, x1) {
    let h = Infinity;
    for (const b of blocks) if (b.dusk === dusk) {
      const shift = pad + (b.i - (dusk ? 4 : 0)) * stop * SPEED[name];
      if (b.x1 + shift + 18 > x0 && b.x0 + shift - 18 < x1) h = Math.min(h, vh - BASE - b.bottom - 16);
    }
    return Math.max(0, h);
  }
  // Outlines as [half width, height], in fractions of a monument's height.
  const SHAPE = { qutub: [[.11, 1]], indiaGate: [[.38, 1]], lotus: [[1.36, .4], [.8, .75], [.4, 1]], tomb: [[1.06, .5], [.27, 1]] };
  // Put a monument near `want`, moving it sideways if that lets it stand taller.
  function monument(c, name, draw, taken, dusk, pad, want, tall, from, to) {
    const shape = SHAPE[draw.name], least = document.querySelector('.train').offsetHeight * 1.5;
    let best = null;
    for (let x = from; x <= to; x += vw * .02) for (let h = tall; h >= least; h -= tall * .04) {
      const half = shape[0][0] * h;
      if (taken.some(t => x + half > t[0] && x - half < t[1])) continue;
      if (!shape.every(([w, t]) => room(name, dusk, pad, x - w * h, x + w * h) >= t * h)) continue;
      const score = h / tall - Math.abs(x - want) / vw * .7;
      if (!best || score > best.score) best = { x, h, half, score };
      break;
    }
    if (!best) return;
    taken.push([best.x - best.half - 14, best.x + best.half + 14]); draw(c, best.x, Math.ceil(vh * .62), best.h);
  }
  function layer(time, name, heightPct, haze, draw) {
    const dusk = time === 'dusk', travel = stop * (dusk ? 1.1 : 1.8) * SPEED[name], pad = dusk ? travel : 0;
    const w = Math.ceil(vw + travel + (dusk ? stop * SPEED[name] : 0) + 40), h = Math.ceil(vh * heightPct), dpr = Math.min(devicePixelRatio || 1, 2, 8000 / w);
    const cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.width = w * dpr; cv.height = h * dpr; cv.className = `layer ${time}`; cv.dataset.name = name; cv.style.cssText = `width:${w}px;height:${h}px`;
    c.scale(dpr, dpr); draw(c, w, h, pad, dusk);
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = downward(c, 0, h, haze); c.fillRect(0, 0, w, h);
    sky.append(cv); layers.push({ cv, speed: SPEED[name], origin: dusk ? stop * 4 : 0, pad });
  }
  // Rooftop tanks and aerials add up to 26px, so leave room for them too.
  const plot = (c, r, name, pad, x, base, bw, h, dusk) => building(c, r, x, base, bw, Math.max(24, Math.min(h, room(name, dusk, pad, x, x + bw) - 26)), dusk);
  function street(c, r, name, pad, w, base, lo, hi, dusk, gap = 0) { for (let x = -20; x < w;) { const bw = 38 + r() * 58; plot(c, r, name, pad, x, base, bw, lo + r() * (hi - lo), dusk); x += bw + r() * gap; } }

  function build() {
    vw = sky.clientWidth; vh = sky.clientHeight;
    const st = document.querySelectorAll('.station'); stop = st[1].offsetLeft - st[0].offsetLeft;
    readPage();
    layers.splice(0).forEach(l => l.cv.remove());
    const from = stop * 1.1 * SPEED.mid, sunRoom = Math.min(...[from, from + stop * SPEED.mid].map(x => room('mid', true, from, x + vw * .36, x + vw * .62)));      // Blog and Contact share one sunset
    sky.style.setProperty('--sun', `${Math.max(70, Math.min(vh * .26, 220, (sunRoom - vh * .2) / .95))}px`);
    for (const time of ['day', 'dusk']) {
      const r = seeded(time === 'day' ? 7 : 23), day = time === 'day';
      layer(time, 'far', .4, day ? ['rgba(196,217,226,.74)', 'rgba(226,227,218,.9)'] : ['rgba(214,138,92,.66)', 'rgba(250,196,134,.86)'], (c, w, h, p, dusk) => {
        street(c, r, 'far', p, w, h, h * .5, h * .7, dusk, 26);
        for (let x = 120; x < w; x += 260 + r() * 340) plot(c, r, 'far', p, x, h, 34 + r() * 26, h * (.76 + r() * .14), dusk);
      });
      layer(time, 'mid', .62, day ? ['rgba(204,220,226,.38)', 'rgba(224,225,216,.56)'] : ['rgba(150,74,48,.34)', 'rgba(240,160,100,.55)'], (c, w, h, p, dusk) => {
        const at = f => p + vw * f, second = stop * SPEED.mid, taken = [];
        const put = (draw, want, tall, from, to) => monument(c, 'mid', draw, taken, dusk, p, want, vh * tall, from, to);
        street(c, r, 'mid', p, w, h, vh * .19, vh * .27, dusk, 90);
        if (day) {
          put(indiaGate, at(.68), .46, at(.08), at(.9));
          put(tomb, second + vw * .84, .42, second + vw * .4, second + vw * .95); put(lotus, second + vw * .4, .36, second + vw * .1, second + vw * .95);
        } else { const end = f => at(f) + second; put(qutub, end(.91), .56, end(.5), end(.95)); put(indiaGate, end(.68), .4, end(.4), end(.9)); put(tomb, at(.7), .42, at(.08), at(.9)); }
      });
      // Closer than the other monuments, so it can stand tall at Home and be gone by About.
      if (day) layer(time, 'tower', .62, ['rgba(204,220,226,.3)', 'rgba(224,225,216,.46)'], c => monument(c, 'tower', qutub, [], false, 0, vw * .91, vh * .6, vw * .6, vw * .95));
      layer(time, 'near', .34, day ? ['rgba(222,228,220,.3)', 'rgba(226,226,212,.42)'] : ['rgba(92,38,24,.42)', 'rgba(140,66,38,.5)'], (c, w, h, p, dusk) => {
        for (let x = 30; x < w; x += 190 + r() * 260) plot(c, r, 'near', p, x, h, 70 + r() * 50, vh * (.17 + r() * .07), dusk);
        for (let x = -10; x < w; x += 60 + r() * 190) { const size = vh * (.17 + r() * .055); tree(c, r, x, h, Math.min(size, Math.max(vh * .1, room('near', dusk, p, x - size * .85, x + size * .85) / 1.55))); }
      });
    }
  }
  let timer = 0;
  return {
    build, move(x) { for (const l of layers) l.cv.style.transform = `translate3d(${-(l.pad + (x - l.origin) * l.speed)}px,0,0)`; },
    resized(x) { clearTimeout(timer); if (sky.clientWidth === vw && sky.clientHeight === vh) return; timer = setTimeout(() => { build(); this.move(x()); }, 200); },
  };
})();
