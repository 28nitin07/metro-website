(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const scroller = $('.scroller'), stations = $$('.station'), links = $$('.strip a');
  const line = $('.line'), trainBox = $('.train'), status = $('.sr'), put = (k, v) => { if (document.body.dataset[k] !== v) document.body.dataset[k] = v; };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  let glints = null, dest = [];                                                              // parts of the drawn train, only there when it is in use
  const show = (a, b) => { if (dest[0]) { dest[0].textContent = a; dest[1].textContent = b; } };
  const root = document.documentElement, live = () => root.classList.contains('is-3d');     // 3D world, or the drawn one as a fallback

  // How the page maps onto the 3D world, in metres. world/main.js uses the same numbers.
  window.view3d = () => {
    const vh = scroller.clientHeight, vw = scroller.clientWidth, small = vw / vh < .8 && vh < 900, H = small ? Math.min(25, 20 + (900 - vh) / 60) : vw / vh < .8 ? 20 : vh <= 480 ? 24 : vh <= 680 ? 21 : vh <= 760 ? 19 : 15, k = H / vh, yb = -(small || vh <= 480 ? .62 : .8) * H / 15;       // short screens show a smaller train, so the words get the room
    return { vh, vw, H, W: vw * k, k, yb, tall: vw < vh, top: yb + H, stop: stations[1].offsetLeft - stations[0].offsetLeft, head: $('.strip').offsetHeight, pad: parseFloat(getComputedStyle($('.inner')).paddingLeft) * k };
  };
  // Words end above the road traffic outdoors, and above the train below ground.
  const fit = () => { if (!live()) { root.style.removeProperty('--foot'); return; } const v = view3d(); const above = m => `${Math.ceil((m - v.yb) / v.k)}px`; root.style.setProperty('--foot', above(4.8)); root.style.setProperty('--foot-under', above(4.1)); };

  // A page with more on it than fits fades out at the bottom edge until you scroll to the end.
  const inners = [...document.querySelectorAll('.inner')], hint = b => b.toggleAttribute('data-more', b.scrollHeight - b.clientHeight - b.scrollTop > 6);
  inners.forEach(b => { b.addEventListener('scroll', () => hint(b), { passive: true }); const watch = new ResizeObserver(() => hint(b)); [b, ...b.children].forEach(e => watch.observe(e)); });

  // ---- Where are we? ----
  let current = 0, raf = 0, ride = null, drag = null, settle = 0, target = null, stop = 1, lineW = 1, edge = 0, pace = 0, lastX = 0, lastT = 0;
  const measure = () => { stop = stations[1].offsetLeft - stations[0].offsetLeft; lineW = line.clientWidth; edge = (innerWidth - lineW) / 2 + 30; };

  // The line is a loop. After the last station the page has one more stop of tunnel, then Home again: `LAP` stops from the start.
  // Home itself is moved there for the ride, and on arrival everything shifts back by one lap in the same frame, unseen.
  const N = stations.length, LAP = N + 1;
  const nameOf = i => stations[i < 0 || i >= N ? 0 : i].dataset.name;
  let moved = '', queue = null;
  const placeHome = p => { const t = p > N - .5 ? `translateX(${LAP * stop}px)` : ''; if (t !== moved) stations[0].style.transform = moved = t; };
  const land = () => { if (scroller.scrollLeft < (LAP - .03) * stop) return; placeHome(0); scroller.scrollLeft = 0; lastX -= LAP * stop; };
  const nearest = (p, start) => p <= N - 1 ? Math.round(p) : p - N + 1 > (p < start ? 1.8 : .2) ? LAP : N - 1;       // there is nowhere to stop in the tunnel, so keep going the way you were

  function paint() {
    raf = 0;
    const at = scroller.scrollLeft / stop, p = at > N ? at - LAP : at, x = p * stop;       // in the second half of the loop's tunnel, count from Home
    placeHome(at);
    line.firstElementChild.style.setProperty('--mx', `${p < 0 ? p * edge : p > N - 1 ? lineW + (p - N + 1) * edge : p / (N - 1) * lineW}px`);
    if (glints && !live() && !calm.matches) {
      trainBox.style.setProperty('--rot', `${(x * 3.4) % 360}deg`);
      glints.style.transform = `translate3d(${-(x % 420)}px,0,0)`;
    }
    if (!live() && window.scenery) scenery.move(calm.matches ? Math.round(p) * stop : x);
    put('time', p > 2.5 ? 'dusk' : 'day');
    put('zone', (p > 1.45 && p < 3.5) || p > N - .55 || p < -.5 ? 'under' : p >= 3.5 ? 'dusk' : 'day');
    links.forEach((a, i) => a.classList.toggle('passed', i < p - .1));
    const near = Math.round(p), off = Math.abs(p - near);
    if (off > .03) put('state', 'moving');
    if (document.body.dataset.state === 'moving') {
      const next = nameOf(target ?? (near === current && (near || p > 0) ? near + Math.sign(p - near) : near));
      if (document.body.dataset.next !== next) { put('next', next); show('Next', next); }
    }
    clearTimeout(settle);
    settle = setTimeout(arrive, 110);
  }

  function arrive() {
    if (ride || drag) return;
    land();
    const p = scroller.scrollLeft / stop, i = Math.round(p);
    if (i === N) { go(nearest(p, 0)); return; }
    if (Math.abs(p - i) > .03) return;
    put('state', 'stopped'); document.body.dataset.next = ''; show('Now at', nameOf(i));
    if (location.hash.slice(1) !== stations[i].id && (i !== current || location.hash)) history.replaceState(null, '', '#' + stations[i].id);
    if (i === current) return;
    current = i;
    links.forEach((a, n) => n === i ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    document.title = i ? `${nameOf(i)} | Nitin` : 'Nitin';
    status.textContent = `Arrived at ${nameOf(i)}`;
  }

  // ---- Travel ----
  // Pulls away, cruises, then brakes, like a train. The top speed is about half of what a standard easing curve reaches,
  // which is what keeps the scenery readable between stations.
  const UP = .3, DOWN = .4, ramp = u => u * u * u - u * u * u * u / 2, AREA = 1 - (UP + DOWN) / 2;
  const cruise = u => (u < UP ? UP * ramp(u / UP) : u < 1 - DOWN ? u - UP / 2 : AREA - DOWN * ramp((1 - u) / DOWN)) / AREA;
  const glide = u => 1 - (1 - u) ** 3;

  // One clock moves the page. The 3D world calls this right before it draws, so words and scenery share every frame.
  window.travel = now => {
    if (ride) {
      ride.at += Math.min(50, Math.max(0, now - ride.last)); ride.last = now;                          // after a hiccup, carry on from here instead of leaping ahead
      const u = Math.min(1, ride.at / ride.ms);
      scroller.scrollLeft = ride.from + (ride.to - ride.from) * ride.ease(u) + ride.v * ride.ms * u * (1 - u) ** 3;      // keeps the speed it already had
      const after = queue; if (u === 1) { halt(); land(); }
      paint();
      if (u === 1 && after) go(after);
    } else if (drag?.on) { const x = scroller.scrollLeft, d = drag.x - x; scroller.scrollLeft = drag.id === 'wheel' && Math.abs(d) > 1 ? x + d * (1 - Math.exp(-Math.min(50, now - lastT) / 45)) : drag.x; paint(); }
    const x = scroller.scrollLeft; if (now > lastT) { if (now - lastT < 100) pace += ((x - lastX) / (now - lastT) - pace) * .5; else pace = 0; lastX = x; lastT = now; }
  };
  window.busy = () => !!(ride || drag);
  let loop = 0;
  const run = () => { if (!loop) loop = requestAnimationFrame(function tick(now) { loop = 0; if (window.world) return; travel(now); if (ride || drag?.on) loop = requestAnimationFrame(tick); }); };

  function halt() {
    if (!ride) return;
    ride = target = queue = null;
    scroller.style.scrollSnapType = '';
  }
  function go(i, how) {
    const from = scroller.scrollLeft, jump = how === 'now' || calm.matches;
    if (i !== LAP) i = Math.max(0, Math.min(N - 1, i));
    if (jump) i %= LAP;
    else if (i === 0 && LAP * stop - from < from) i = LAP;                                 // onward is the shorter way home
    else if (target === LAP && i > 0 && i < N - 1) { queue = i; return; }                  // already going round: finish the loop, then carry on
    const to = i * stop, far = Math.abs(to - from) / stop, v = ride || how === 'fling' ? pace : 0;
    halt();
    if (far < .001 || jump) { scroller.style.scrollSnapType = ''; scroller.scrollLeft = to; paint(); return; }
    target = i;
    scroller.style.scrollSnapType = 'none';
    const flung = how === 'fling' && v * (to - from) > 0 && Math.abs(v) > .25;
    ride = flung ? { from, to, v: 0, ease: glide, ms: Math.max(380, Math.min(950 * Math.max(1, far), 3 * Math.abs(to - from) / Math.abs(v))) }
      : { from, to, v, ease: cruise, ms: how === 'fling' ? 450 + 650 * far : Math.min(3850, 1150 + 550 * far) };
    ride.at = 0; ride.last = v ? lastT : performance.now();          // already rolling: carry on from the last frame, without a pause
    run();
  }
  const base = () => target ?? Math.round(scroller.scrollLeft / stop);
  const step = way => { const b = base(), i = b + way; go(b === LAP ? (way > 0 ? 1 : N - 1) : i === N ? LAP : i); };

  scroller.addEventListener('scroll', () => { raf ||= requestAnimationFrame(paint); }, { passive: true });

  // Swipes: the page follows the finger, then rolls on to a station. (Up-and-down scrolling stays with the browser.)
  const letGo = () => {
    const { from, x, home } = drag, p = scroller.scrollLeft / stop, start = from / stop, way = Math.abs(pace) > .1 ? pace : p - start; drag = null;
    if (Math.abs(x - from) < 6) go(home);                                                            // only a tap: carry on to where we were heading
    else if (Math.abs(p - start) < .12 && Math.abs(pace) < .3) go(nearest(p, start), 'fling');
    else { const i = way > 0 ? Math.min(Math.floor(p), Math.floor(start + .02)) + 1 : Math.max(Math.ceil(p), Math.ceil(start - .02)) - 1; go(i === N ? (way > 0 ? LAP : N - 1) : i, 'fling'); }
  };
  scroller.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || !e.isPrimary) return;
    const home = target ?? Math.round(scroller.scrollLeft / stop), moving = !!ride, x = scroller.scrollLeft; halt();      // read the position first: snapping comes back on with halt()
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, from: x, x, on: moving, home }; if (moving) scroller.style.scrollSnapType = 'none';
  });
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = drag.x0 - e.clientX;
    if (!drag.on) { if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - drag.y0)) return; drag.on = true; drag.x0 = e.clientX; scroller.style.scrollSnapType = 'none'; run(); return; }
    drag.x = drag.from + dx; run();
  });
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, e => { if (!drag || e.pointerId !== drag.id) return; if (drag.on) letGo(); else drag = null; });

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const i = stations.findIndex(s => s.id === a.hash.slice(1));
    if (i < 0) return;
    e.preventDefault();
    if (location.hash !== a.hash) history.pushState(null, '', a.hash);
    go(i);
  });
  addEventListener('popstate', () => go(Math.max(0, stations.findIndex(s => s.id === location.hash.slice(1)))));

  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const move = { ArrowRight: () => step(1), ArrowLeft: () => step(-1), Home: () => go(0), End: () => go(N - 1) }[e.key];
    if (!move) return;
    e.preventDefault(); move();
  });

  // A vertical wheel moves one station per gesture; sideways trackpad scrolling moves the page freely, then settles.
  let sum = 0, spent = false, quiet = 0, rest = 0;
  scroller.addEventListener('wheel', e => {
    if (e.ctrlKey) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      e.preventDefault(); if (drag && drag.id !== 'wheel') return;
      if (!drag) { if (ride && Math.abs(e.deltaX) < 12) return; const x = scroller.scrollLeft, home = target ?? Math.round(x / stop); halt(); scroller.style.scrollSnapType = 'none'; drag = { id: 'wheel', on: true, from: x, x, home }; }
      drag.x = Math.max(0, Math.min(LAP * stop, drag.x + e.deltaX * (e.deltaMode ? 30 : 1))); run();
      clearTimeout(rest); rest = setTimeout(() => { if (drag?.id !== 'wheel') return; const i = nearest(scroller.scrollLeft / stop, drag.from / stop); drag = null; go(i, 'fling'); }, 90);
      return;
    }
    if (drag) { e.preventDefault(); return; }
    clearTimeout(quiet);
    quiet = setTimeout(() => { sum = 0; spent = false; }, 140);
    const box = e.target.closest('.inner');
    if (box && !ride && !spent) {
      const room = e.deltaY > 0 ? box.scrollHeight - box.clientHeight - box.scrollTop : box.scrollTop;
      if (room > 1) return;
    }
    e.preventDefault();
    if (ride || spent) return;
    sum += e.deltaY * (e.deltaMode ? 30 : 1);
    if (Math.abs(sum) > 30) { spent = true; step(Math.sign(sum)); }
  }, { passive: false });

  // Tabbing into another station's links takes you there.
  scroller.addEventListener('focusin', e => {
    const i = stations.indexOf(e.target.closest('.station'));
    if (i >= 0 && target === null && i !== base()) go(i);
  });

  addEventListener('resize', () => { const i = (target ?? current) % LAP; halt(); fit(); measure(); scroller.scrollLeft = i * stop; if (!live()) window.scenery?.resized(() => scroller.scrollLeft); paint(); });

  // No WebGL, or the 3D files did not arrive: use the drawn scenery instead.
  const load = src => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = no; document.head.append(e); });
  const drawn = async () => {
    root.classList.remove('is-3d'); window.world = null; fit(); measure(); scroller.scrollLeft = current * stop;
    if (!window.scenery) await Promise.all([load('train.js'), load('scenery.js')]);
    glints = $('.glints i'); dest = $$('.dest'); show('Now at', nameOf(current));
    scenery.build(); paint(); document.fonts.ready.then(() => { scenery.build(); paint(); });
  };
  root.classList.add('rides');                      // from here on, sideways swipes are ours (see style.css)
  fit(); measure();
  if (live()) {
    import('./world/main.js').catch(e => { console.warn('3D backdrop unavailable, using the drawn one.', e); drawn(); });
    addEventListener('world-failed', drawn);
  } else drawn();
  const first = stations.findIndex(s => s.id === location.hash.slice(1));
  if (first > 0) go(first, 'now');
  paint();
})();
