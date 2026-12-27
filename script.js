(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const scroller = $('.scroller'), stations = $$('.station'), links = $$('.strip a');
  const line = $('.line'), skyline = $('.skyline'), trainBox = $('.train'), status = $('.sr');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  // ---- Draw the train ----
  const W = 580, COACHES = 5;
  const wheel = x => `<g class="wheel"><circle cx="${x}" cy="136" r="13" fill="#12202b"/><path d="M${x - 8} 136h16M${x} 128v16" stroke="#8a979d" stroke-width="3"/></g>`;
  const rider = (x, y, c) => `<g fill="${c}"><circle cx="${x}" cy="${y}" r="7"/><path d="M${x - 12} ${y + 30}v-10q0-11 12-11t12 11v10z"/></g>`;
  const door = (x, who) => `<svg x="${x}" y="24" width="64" height="100" viewBox="0 0 64 100">
    <rect width="64" height="100" fill="#fff0bd"/>
    ${who ? `<g fill="${who}"><circle cx="32" cy="34" r="8"/><path d="M19 100V60q0-15 13-15t13 15v40z"/></g>` : ''}
    <g class="leaf l"><rect width="32" height="100" fill="#eef2f3" stroke="#8a979d" stroke-width="1.5"/><rect x="7" y="12" width="18" height="40" rx="3" fill="#24394a"/><rect y="68" width="32" height="12" fill="#ffc70a"/></g>
    <g class="leaf r"><rect x="32" width="32" height="100" fill="#eef2f3" stroke="#8a979d" stroke-width="1.5"/><rect x="39" y="12" width="18" height="40" rx="3" fill="#24394a"/><rect x="32" y="68" width="32" height="12" fill="#ffc70a"/></g></svg>`;
  const pane = (x, w, inside = '') => `<svg x="${x}" y="34" width="${w}" height="46"><rect width="${w}" height="46" rx="5" fill="#24394a"/>${inside}</svg>`;
  const coach = i => {
    const front = i === COACHES - 1, x = i * W;
    const body = front ? 'M0 18Q0 8 10 8H500Q534 8 551 58L560 102Q562 126 545 126H8Q0 126 0 118Z' : 'M0 18Q0 8 10 8H560Q570 8 570 18V118Q570 126 562 126H8Q0 126 0 118Z';
    const end = front ? 556 : 570;
    return `<g transform="translate(${x})">
      ${i ? '<rect x="-12" y="22" width="14" height="96" fill="#12202b"/>' : ''}
      ${[52, 92, 452, 492].map(wheel).join('')}
      <path d="${body}" fill="#dde3e6"/><path d="M10 8H${front ? 500 : 560}V14H4Z" fill="#a9b5ba"/>
      <rect y="92" width="${end}" height="12" fill="#ffc70a"/>
      ${door(84, i % 2 ? '#b8432f' : '')}${door(252, front ? '#2f6f9e' : '')}${door(420, i % 2 ? '' : '#3c7a4e')}
      ${pane(16, 56, rider(28, 18, '#6d8ba0'))}
      ${pane(160, 80, rider(24, 18, '#d98c5f') + rider(56, 20, '#7fa6bf'))}
      ${front ? `<rect x="324" y="34" width="88" height="46" rx="3" fill="#12100b"/><text class="dest" x="368" y="52" text-anchor="middle">Now at</text><text class="dest" x="368" y="71" text-anchor="middle">Home</text>
        <path d="M502 26H512Q526 32 536 66H502Z" fill="#24394a"/><circle cx="546" cy="112" r="6" fill="#fff0bd"/>`
      : pane(328, 80, rider(40, 18, '#8fae8a')) + pane(498, 56, rider(28, 20, '#c9a24d'))}
    </g>`;
  };
  trainBox.innerHTML = `<svg viewBox="0 0 ${W * COACHES - 14} 150">${Array.from({ length: COACHES }, (_, i) => coach(i)).join('')}</svg>`;
  const [destA, destB] = $$('.dest');

  // ---- Where are we? ----
  let current = 0, raf = 0, anim = 0, settle = 0, target = null, stop = 1;
  const measure = () => { stop = stations[1].offsetLeft - stations[0].offsetLeft; };
  const nameOf = i => stations[i].dataset.name;

  function paint() {
    raf = 0;
    const x = scroller.scrollLeft, p = x / stop;
    line.firstElementChild.style.setProperty('--mx', `${p / (stations.length - 1) * line.clientWidth}px`);
    if (!calm.matches) {
      skyline.style.transform = `translate3d(${-x * .2}px,0,0)`;
      trainBox.style.setProperty('--rot', `${(x * 1.2) % 360}deg`);
    }
    document.body.dataset.time = p > 2.5 ? 'dusk' : 'day';
    links.forEach((a, i) => a.classList.toggle('passed', i < p - .1));
    const near = Math.round(p), off = Math.abs(p - near);
    if (off > .03 && document.body.dataset.state !== 'moving') {
      document.body.dataset.state = 'moving';
    }
    if (document.body.dataset.state === 'moving') {
      destA.textContent = 'Next';
      destB.textContent = nameOf(target ?? (near === current ? Math.max(0, Math.min(stations.length - 1, near + Math.sign(p - near))) : near));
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

  addEventListener('resize', () => { const i = target ?? current; halt(); measure(); scroller.scrollLeft = i * stop; paint(); });

  measure();
  const first = stations.findIndex(s => s.id === location.hash.slice(1));
  if (first > 0) go(first, true);
  paint();
})();
