// Draws the train as two stacked SVGs: wheels (which turn) and coaches (which don't, so they stay cached).
(() => {
  const L = 1160, COACHES = 5, TOTAL = L * COACHES - 10;
  const each = (list, f) => list.map(f).join('');
  const range = n => Array.from({ length: n }, (_, i) => i);

  const defs = `<defs>
    <linearGradient id="steel" x2="0" y2="1"><stop stop-color="#8f9a9f"/><stop offset=".05" stop-color="#f7f9fa"/><stop offset=".13" stop-color="#cbd3d7"/><stop offset=".3" stop-color="#e9edef"/><stop offset=".55" stop-color="#cdd5d9"/><stop offset=".66" stop-color="#9aa6ac"/><stop offset=".7" stop-color="#f1f4f5"/><stop offset=".86" stop-color="#b8c2c7"/><stop offset="1" stop-color="#68747a"/></linearGradient>
    <linearGradient id="leafSteel" x2="0" y2="1"><stop stop-color="#aab4b9"/><stop offset=".06" stop-color="#fafbfc"/><stop offset=".45" stop-color="#d9dfe2"/><stop offset=".64" stop-color="#a9b4b9"/><stop offset=".68" stop-color="#f4f6f7"/><stop offset="1" stop-color="#8b969c"/></linearGradient>
    <linearGradient id="stripe" x2="0" y2="1"><stop stop-color="#ffdf62"/><stop offset=".45" stop-color="#ffc70a"/><stop offset="1" stop-color="#d99a00"/></linearGradient>
    <linearGradient id="roof" x2="0" y2="1"><stop stop-color="#59656b"/><stop offset=".5" stop-color="#a5b0b5"/><stop offset="1" stop-color="#6b777d"/></linearGradient>
    <linearGradient id="cabin" x2="0" y2="1"><stop stop-color="#fffdf2"/><stop offset=".08" stop-color="#fff3cd"/><stop offset=".14" stop-color="#d9d6c6"/><stop offset=".6" stop-color="#b9bcb4"/><stop offset="1" stop-color="#7b837f"/></linearGradient>
    <linearGradient id="sheen" x2="1" y2="1"><stop stop-color="#dff1fa" stop-opacity=".55"/><stop offset=".3" stop-color="#dff1fa" stop-opacity=".1"/><stop offset=".31" stop-color="#dff1fa" stop-opacity=".28"/><stop offset=".46" stop-color="#dff1fa" stop-opacity=".06"/><stop offset=".47" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="screen" x2="1" y2="1"><stop stop-color="#5c7584"/><stop offset=".35" stop-color="#1c2b35"/><stop offset="1" stop-color="#080d11"/></linearGradient>
    <linearGradient id="round"><stop stop-color="#fff" stop-opacity=".2"/><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient>
    <linearGradient id="noseShade"><stop stop-color="#000" stop-opacity="0"/><stop offset=".7" stop-color="#1b2830" stop-opacity=".12"/><stop offset="1" stop-color="#1b2830" stop-opacity=".55"/></linearGradient>
    <linearGradient id="box" x2="0" y2="1"><stop stop-color="#4a555b"/><stop offset=".2" stop-color="#2d363b"/><stop offset="1" stop-color="#12181b"/></linearGradient>
    <radialGradient id="lamp"><stop stop-color="#fff"/><stop offset=".25" stop-color="#fff6d2" stop-opacity=".9"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient>
    <radialGradient id="tyre"><stop stop-color="#5a666c"/><stop offset=".3" stop-color="#39444a"/><stop offset=".72" stop-color="#6f7b81"/><stop offset=".8" stop-color="#d5dcdf"/><stop offset=".9" stop-color="#7f8b91"/><stop offset="1" stop-color="#2a3338"/></radialGradient>
    <pattern id="flutes" width="40" height="8" patternUnits="userSpaceOnUse"><rect width="40" height="8" fill="#c3ccd0"/><rect width="40" height="2" fill="#f8fafa"/><rect y="5" width="40" height="3" fill="#87939a"/></pattern>
    <pattern id="grille" width="7" height="10" patternUnits="userSpaceOnUse"><rect width="7" height="10" fill="#1a2226"/><rect width="2" height="10" fill="#4d595f"/></pattern>
  </defs>`;

  // ---- Passengers: feet at 0,0, about 165 units tall ----
  const TORSO = 'M-9-134C-22-131-27-125-28-111L-31-78-23-76-20-104V-66H20V-104L23-76 31-78 28-111C27-125 22-131 9-134L0-128Z';
  const LEGS = 'M-19-72-16-5H-3L0-56 3-5H16L19-72Z', LONG = 'M-20-84C-25-50-25-24-23-8H23C25-24 25-50 20-84Z';
  function person({ skin = '#a86f4a', hair = '#1b1412', top, bottom = '#2b3440', style = '' }) {
    const has = k => style.includes(k);
    const lower = has('long') ? LONG : LEGS;
    return `${has('hair') ? `<path d="M-14-152C-17-174 17-174 14-152L16-118H-16Z" fill="${hair}"/>` : ''}
      ${has('pack') ? '<rect x="-31" y="-130" width="62" height="54" rx="14" fill="#27313a"/>' : ''}
      <path d="M-14-6H-2V0H-19ZM2-6H14L19 0H2Z" fill="#17120f"/>
      <path d="${lower}" fill="${bottom}"/><path d="${lower}" fill="url(#round)"/>
      <path d="M-5.5-144H5.5V-129L0-124-5.5-129Z" fill="${skin}"/><path d="M-5.5-140H5.5V-134Q0-129-5.5-134Z" opacity=".3"/>
      <path d="${TORSO}" fill="${top}"/><path d="${TORSO}" fill="url(#round)"/>
      <path d="M-20-104V-68M20-104V-68" stroke="#000" stroke-opacity=".28" stroke-width="1.5"/>
      <circle cx="-27" cy="-74" r="4.5" fill="${skin}"/><circle cx="27" cy="-74" r="4.5" fill="${skin}"/>
      ${has('sash') ? `<path d="M-20-128C-6-110 12-88 21-66L10-62C2-88-12-106-25-116Z" fill="#f0b43c"/>` : ''}
      ${has('strap') ? '<path d="M-14-131 18-74" stroke="#33251c" stroke-width="4"/><rect x="12" y="-80" width="22" height="22" rx="3" fill="#5b3f2c"/>' : ''}
      <ellipse cy="-150" rx="10.5" ry="13.5" fill="${skin}"/><ellipse cy="-150" rx="10.5" ry="13.5" fill="url(#round)"/>
      ${has('beard') ? `<path d="M-10-149C-10-134 10-134 10-149Q0-141-10-149Z" fill="${hair}"/>` : ''}
      ${has('turban') ? '<path d="M-13-151C-20-172 20-174 13-151Q0-166-13-151Z" fill="#b3432e"/><path d="M-12-155Q0-172 12-162M-8-165Q3-172 13-157" fill="none" stroke="#7c2919" stroke-width="1.5"/>'
        : `<path d="M-11.5-149C-14-169 14-170 11.5-149C10-158 3-161-3-159-8-158-10-155-11.5-149Z" fill="${hair}"/>`}`;
  }
  const cast = [
    { top: '#d8dfe4', bottom: '#2c3a4d', style: 'pack', skin: '#b27a54' },
    { top: '#b3324f', bottom: '#8c2440', style: 'long hair sash', skin: '#a56b47' },
    { top: '#3d6a8c', bottom: '#c9b48f', style: 'turban beard', skin: '#b07a52' },
    { top: '#d59a3c', bottom: '#304155', style: 'hair strap', skin: '#8c5a3b' },
    { top: '#54705a', bottom: '#22272d', style: 'beard', skin: '#96613f' },
    { top: '#e4d9c3', bottom: '#e4d9c3', style: 'long', skin: '#9c6746' },
    { top: '#4a4f7c', bottom: '#1f2530', style: 'strap', skin: '#c08a62' },
    { top: '#2f8a84', bottom: '#27706c', style: 'long hair', skin: '#b67d57' },
  ];
  const put = (i, x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${person(cast[i % cast.length])}</g>`;

  // ---- Parts ----
  const handles = (from, to) => each(range(Math.floor((to - from) / 26)), i => { const x = from + 14 + i * 26; return `<path d="M${x} 13V22M${x - 5} 32L${x} 22 ${x + 5} 32Z" fill="none" stroke="#f2c53a" stroke-width="2"/>`; });
  const pane = (x, w, people) => `<svg x="${x}" y="72" width="${w}" height="74">
      <rect width="${w}" height="74" rx="9" fill="url(#cabin)"/>
      <rect y="12" width="${w}" height="2" fill="#7f8a8f"/>${handles(0, w)}
      ${people}
      <g fill="#2f6287">${each(range(Math.ceil(w / 44)), i => `<rect x="${i * 44 + 3}" y="58" width="38" height="22" rx="6"/>`)}</g>
      <rect class="tint" width="${w}" height="74" fill="#0d1c26"/>
      <rect width="${w}" height="74" fill="url(#sheen)"/>
      <rect x="1.5" y="1.5" width="${w - 3}" height="71" rx="8" fill="none" stroke="#05090c" stroke-width="3"/>
      <path d="M10 72.5H${w - 10}" stroke="#93a3ab" stroke-width="1.5"/></svg>`;
  const leaf = side => {
    const x = side === 'l' ? 0 : 64;
    return `<g class="leaf ${side}"><rect x="${x}" width="64" height="196" fill="url(#leafSteel)"/>
      <rect x="${x + 11}" y="18" width="42" height="96" rx="9" fill="#05090c"/>
      <svg x="${x + 14}" y="21" width="36" height="90"><rect width="36" height="90" rx="7" fill="url(#cabin)"/><rect class="tint" width="36" height="90" rx="7" fill="#0d1c26"/><rect width="36" height="90" rx="7" fill="url(#sheen)"/></svg>
      <rect x="${x}" y="108" width="64" height="16" fill="url(#stripe)" opacity="0"/>
      <rect x="${x}" y="122" width="64" height="15" fill="url(#stripe)"/>
      <path d="M${x + (side === 'l' ? 40 : 14)} 152l8 14h-16z" fill="#ffc70a" stroke="#17120f" stroke-width="1.5"/>
      <rect x="${side === 'l' ? 60 : 64}" width="4" height="196" fill="#11181c"/></g>`;
  };
  const door = (x, people) => `<rect x="${x - 7}" y="42" width="142" height="208" rx="5" fill="#78848a"/><rect x="${x - 4}" y="45" width="136" height="204" rx="3" fill="#11181c"/>
    <rect x="${x + 44}" y="34" width="40" height="5" rx="2" fill="#ffb22e" class="chime"/>
    <svg x="${x}" y="50" width="128" height="196" viewBox="0 0 128 196">
      <rect width="128" height="196" fill="url(#cabin)"/>
      <rect x="14" y="26" width="100" height="94" rx="8" fill="#22323c"/><rect x="14" y="26" width="100" height="94" rx="8" fill="url(#sheen)" opacity=".7"/>
      <rect y="13" width="128" height="3" fill="#8f9a9f"/><g>${handles(0, 128)}</g>
      <path d="M0 180H128V196H0Z" fill="#59636a"/><path d="M0 180H128" stroke="#ffc70a" stroke-width="3"/>
      <path d="M64 6V182" stroke="#e8edef" stroke-width="5"/><path d="M66 6V182" stroke="#7d898f" stroke-width="1.5"/>
      ${people}
      <path d="M0 0H10V196H0ZM118 0H128V196H118Z" fill="#000" opacity=".28"/>${leaf('l')}${leaf('r')}</svg>`;

  const bogie = x => `<path d="M${x - 84} 250H${x + 84}L${x + 74} 268H${x + 34}L${x + 22} 278H${x - 22}L${x - 34} 268H${x - 74}Z" fill="url(#box)"/>
    ${each([x - 46, x + 46], c => `<rect x="${c - 13}" y="256" width="26" height="24" rx="4" fill="#39444a"/><circle cx="${c}" cy="268" r="7" fill="#808c92"/><circle cx="${c}" cy="268" r="3" fill="#252d31"/>`)}
    ${each([x - 14, x + 2], c => `<path d="M${c} 252h12m-12 5h12m-12 5h12m-12 5h12" stroke="#8b979d" stroke-width="2.5"/>`)}`;
  const ac = x => `<rect x="${x}" y="6" width="210" height="20" rx="5" fill="url(#roof)"/><rect x="${x + 14}" y="11" width="76" height="10" fill="url(#grille)"/><rect x="${x + 120}" y="11" width="76" height="10" fill="url(#grille)"/>`;
  const pantograph = x => `<g fill="none" stroke="#39444a" stroke-linecap="round" stroke-linejoin="round"><path d="M${x - 46} 16H${x + 50}" stroke-width="7"/><path d="M${x + 34} 12 ${x - 40}-18 ${x + 14}-49" stroke-width="5"/><path d="M${x + 20} 12 ${x - 34}-14" stroke-width="2"/><path d="M${x - 14}-50H${x + 42}" stroke-width="5"/><path d="M${x - 14}-50l-8 6M${x + 42}-50l8 6" stroke-width="3"/></g>
    ${each([x - 34, x + 34], c => `<path d="M${c - 6} 12h12v10h-12z" fill="#8c3b2b"/>`)}`;

  function coach(i) {
    const front = i === COACHES - 1, end = front ? 1146 : 1138;
    const body = front ? 'M0 40Q0 26 14 26H984C1052 26 1082 60 1110 122L1140 190C1150 214 1148 248 1126 248H10Q0 248 0 238Z' : 'M0 40Q0 26 14 26H1124Q1138 26 1138 40V238Q1138 248 1128 248H10Q0 248 0 238Z';
    const id = `body${i}`;
    return `<g transform="translate(${i * L})">
      <clipPath id="${id}"><path d="${body}"/></clipPath>
      ${i ? `<rect x="-26" y="40" width="30" height="204" fill="#10171b"/>${each([-22, -14, -6], x => `<rect x="${x}" y="42" width="3" height="200" fill="#3d484e"/>`)}` : ''}
      ${ac(150)}${ac(front ? 700 : 780)}${i % 2 ? pantograph(560) : ''}
      <rect x="300" y="248" width="180" height="24" rx="3" fill="url(#box)"/><rect x="500" y="248" width="120" height="30" rx="3" fill="url(#box)"/><rect x="510" y="256" width="100" height="16" fill="url(#grille)"/><rect x="640" y="248" width="190" height="22" rx="3" fill="url(#box)"/>
      ${bogie(196)}${bogie(948)}
      <path d="${body}" fill="url(#steel)"/>
      <g clip-path="url(#${id})">
        <path d="M0 26H1160V34H0Z" fill="#6b777d" opacity=".55"/><path d="M0 36H1160" stroke="#fff" stroke-width="1.5" opacity=".8"/>
        <rect x="14" y="64" width="${front ? 1010 : 1110}" height="90" rx="14" fill="#0a1014"/><path d="M26 65.5H${front ? 1012 : 1112}" stroke="#58666e" stroke-width="1.5"/>
        <rect y="172" width="1160" height="15" fill="url(#stripe)"/><path d="M0 188.5H1160" stroke="#000" stroke-opacity=".3" stroke-width="1.5"/>
        <rect y="196" width="${front ? 1070 : 1160}" height="40" fill="url(#flutes)"/>
        ${each([160, 304, 496, 640, 832, 976], x => `<path d="M${x} 36V246" stroke="#5f6b71" stroke-width="1" opacity=".55"/><path d="M${x + 1.5} 36V246" stroke="#fff" stroke-width="1" opacity=".6"/>`)}
        ${front ? '<rect x="980" y="26" width="180" height="224" fill="url(#noseShade)"/>' : ''}
      </g>
      ${pane(26, 122, put(i + 5, 42, 172, .86) + put(i + 2, 92, 176, .86))}
      ${pane(314, 82, put(i, 40, 174, .86))}${pane(404, 82, put(i + 3, 34, 172, .86))}
      ${front ? `<rect x="650" y="72" width="172" height="74" rx="6" fill="#070605" stroke="#39444a" stroke-width="3"/><text class="dest" x="736" y="104" text-anchor="middle">Now at</text><text class="dest" x="736" y="135" text-anchor="middle">Home</text>`
        : pane(650, 82, put(i + 6, 46, 174, .86)) + pane(740, 82, put(i + 1, 40, 172, .86))}
      ${front ? `<path d="M1036 44C1062 52 1078 76 1106 140L1112 154H1046Q1030 154 1030 138V52Q1030 43 1036 44Z" fill="url(#screen)"/><path d="M1040 52C1058 60 1068 76 1080 104L1044 128Z" fill="#cfe5f0" opacity=".2"/>
          <path d="M1070 154 1088 104" stroke="#05090c" stroke-width="3"/>
          ${pane(984, 36, '')}
          <rect x="1090" y="196" width="46" height="15" rx="7" fill="#1a2429"/><circle cx="1104" cy="203.5" r="5" fill="#d3392b"/><circle cx="1124" cy="203.5" r="6" fill="#fffbe6"/><circle class="lamp" cx="1126" cy="203.5" r="52" fill="url(#lamp)"/>
          <path d="M1062 236H1142L1124 262H1062Z" fill="url(#box)"/><rect x="1136" y="238" width="30" height="13" rx="3" fill="#2d363b"/>`
        : pane(984, 128, put(i + 4, 40, 173, .86) + put(i + 7, 94, 175, .86))}
      ${door(168, i % 2 ? put(2, 34, 184) : put(1, 36, 184))}
      ${door(504, front ? put(6, 38, 184) + put(7, 96, 180, .95) : '')}
      ${door(840, front ? put(0, 88, 184) : i % 2 ? put(4, 92, 183) : put(3, 32, 184))}
      <text x="${end / 2 - 6}" y="222" class="plate" text-anchor="middle">${i + 1}</text>
    </g>`;
  }

  const wheels = each(range(COACHES), i => each([150, 242, 902, 994], x => `<g class="wheel"><circle cx="${i * L + x}" cy="268" r="27" fill="url(#tyre)"/><path d="M${i * L + x - 13} 268h26M${i * L + x} 255v26" stroke="#1b2327" stroke-width="4"/></g>`));
  const open = c => `<svg class="${c}" viewBox="0 0 ${TOTAL} 300">`;
  document.querySelector('.train').innerHTML = `<i class="wire"></i><i class="under-shadow"></i>
    ${open('wheels')}${defs}${wheels}</svg>${open('coaches')}${each(range(COACHES), coach)}</svg>
    <div class="glints"><i></i></div><i class="beam"></i>`;
})();
