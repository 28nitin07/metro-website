(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const scroller = $('.scroller'), stations = $$('.station'), links = $$('.strip a');
  const line = $('.line'), glints = $('.glints i'), trainBox = $('.train'), status = $('.sr');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const [destA, destB] = $$('.dest');
  const root = document.documentElement, live = () => root.classList.contains('is-3d');     // 3D world, or the drawn one as a fallback

  // How the page maps onto the 3D world, in metres. world/main.js uses the same numbers.
  window.view3d = () => {
    const vh = scroller.clientHeight, vw = scroller.clientWidth, H = vw / vh < .8 ? 20 : vh <= 680 ? 21 : vh <= 760 ? 19 : 15, k = H / vh, yb = -.8 * H / 15;
    return { vh, vw, H, W: vw * k, k, yb, tall: vw < vh, top: yb + H, stop: stations[1].offsetLeft - stations[0].offsetLeft, head: $('.strip').offsetHeight, pad: parseFloat(getComputedStyle($('.inner')).paddingLeft) * k };
  };
  // Words end above the road traffic outdoors, and above the train below ground.
  const fit = () => { if (!live()) { root.style.removeProperty('--foot'); return; } const v = view3d(); const above = m => `${Math.ceil((m - v.yb) / v.k)}px`; root.style.setProperty('--foot', above(4.8)); root.style.setProperty('--foot-under', above(4.1)); };

  // ---- Where are we? ----
  let current = 0, raf = 0, anim = 0, settle = 0, target = null, stop = 1;
  const measure = () => { stop = stations[1].offsetLeft - stations[0].offsetLeft; };
  const nameOf = i => stations[i].dataset.name;

  function paint() {
    raf = 0;
    const x = scroller.scrollLeft, p = x / stop;
    line.firstElementChild.style.setProperty('--mx', `${p / (stations.length - 1) * line.clientWidth}px`);
    if (!live() && !calm.matches) {
      trainBox.style.setProperty('--rot', `${(x * 3.4) % 360}deg`);
      glints.style.transform = `translate3d(${-(x % 420)}px,0,0)`;
    }
    if (!live()) scenery.move(calm.matches ? Math.round(p) * stop : x);
    document.body.dataset.time = p > 2.5 ? 'dusk' : 'day';
    document.body.dataset.zone = p > 1.45 && p < 3.5 ? 'under' : p >= 3.5 ? 'dusk' : 'day';
    links.forEach((a, i) => a.classList.toggle('passed', i < p - .1));
    const near = Math.round(p), off = Math.abs(p - near);
    if (off > .03 && document.body.dataset.state !== 'moving') {
      document.body.dataset.state = 'moving';
    }
    if (document.body.dataset.state === 'moving') {
      destA.textContent = 'Next';
      document.body.dataset.next = destB.textContent = nameOf(target ?? (near === current ? Math.max(0, Math.min(stations.length - 1, near + Math.sign(p - near))) : near));
    }
    clearTimeout(settle);
    settle = setTimeout(arrive, 110);
  }

  function arrive() {
    if (anim) return;
    const p = scroller.scrollLeft / stop, i = Math.round(p);
    if (Math.abs(p - i) > .03) return;
    document.body.dataset.state = 'stopped';
    destA.textContent = 'Now at'; destB.textContent = nameOf(i);
    if (i === current) return;
    current = i;
    links.forEach((a, n) => n === i ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    document.title = i ? `${nameOf(i)} | Nitin` : 'Nitin';
    status.textContent = `Arrived at ${nameOf(i)}`;
    if (location.hash.slice(1) !== stations[i].id) history.replaceState(null, '', '#' + stations[i].id);
  }

  // ---- Travel ----
  function halt() {
    if (!anim) return;
    cancelAnimationFrame(anim); anim = 0; target = null;
    scroller.style.scrollSnapType = '';
  }
  function go(i, instant) {
    i = Math.max(0, Math.min(stations.length - 1, i));
    halt();
    const from = scroller.scrollLeft, to = i * stop, dist = Math.abs(to - from) / stop;
    if (dist < .001) return;
    if (instant || calm.matches) { scroller.scrollLeft = to; return; }
    target = i;
    scroller.style.scrollSnapType = 'none';
    const ms = Math.min(2200, 1000 + 300 * dist), t0 = performance.now();
    const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
    const step = now => {
      const t = Math.min(1, Math.max(0, (now - t0) / ms));
      scroller.scrollLeft = from + (to - from) * ease(t);
      if (t < 1) { anim = requestAnimationFrame(step); return; }
      halt(); paint();
    };
    anim = requestAnimationFrame(step);
  }
  const base = () => target ?? Math.round(scroller.scrollLeft / stop);

  scroller.addEventListener('scroll', () => { raf ||= requestAnimationFrame(paint); }, { passive: true });
  scroller.addEventListener('touchstart', halt, { passive: true });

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
    const i = { ArrowRight: base() + 1, ArrowLeft: base() - 1, Home: 0, End: stations.length - 1 }[e.key];
    if (i === undefined) return;
    e.preventDefault(); go(i);
  });

  // A vertical wheel moves one station per gesture; sideways trackpad scrolling stays native.
  let sum = 0, spent = false, quiet = 0;
  scroller.addEventListener('wheel', e => {
    if (e.ctrlKey) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { halt(); return; }
    clearTimeout(quiet);
    quiet = setTimeout(() => { sum = 0; spent = false; }, 140);
    const box = e.target.closest('.inner');
    if (box && !anim && !spent) {
      const room = e.deltaY > 0 ? box.scrollHeight - box.clientHeight - box.scrollTop : box.scrollTop;
      if (room > 1) return;
    }
    e.preventDefault();
    if (anim || spent) return;
    sum += e.deltaY * (e.deltaMode ? 30 : 1);
    if (Math.abs(sum) > 30) { spent = true; go(base() + Math.sign(sum)); }
  }, { passive: false });

  // Tabbing into another station's links takes you there.
  scroller.addEventListener('focusin', e => {
    const i = stations.indexOf(e.target.closest('.station'));
    if (i >= 0 && target === null && i !== base()) go(i);
  });

  addEventListener('resize', () => { const i = target ?? current; halt(); fit(); measure(); scroller.scrollLeft = i * stop; if (!live()) scenery.resized(() => scroller.scrollLeft); paint(); });

  // No WebGL, or the 3D files did not arrive: use the drawn scenery instead.
  const drawn = () => { root.classList.remove('is-3d'); fit(); measure(); scroller.scrollLeft = current * stop; scenery.build(); document.fonts.ready.then(() => { scenery.build(); paint(); }); };
  fit(); measure();
  if (live()) {
    import('./world/main.js').catch(e => { console.warn('3D backdrop unavailable, using the drawn one.', e); drawn(); });
    addEventListener('world-failed', drawn);
  } else drawn();
  const first = stations.findIndex(s => s.id === location.hash.slice(1));
  if (first > 0) go(first, true);
  paint();
})();
