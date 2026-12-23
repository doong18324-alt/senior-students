'use strict';
// 하늘 장면: 시각(0~24)에 따라 하늘색·해·별·강의실 불빛이 바뀝니다. 뒤 능선은 무등산을 단순하게 그린 것입니다.
window.Scene = (() => {
  //      시각  하늘 위   하늘 아래  먼 산     가까운 산  건물      땅
  const K = [
    [0, '#060a1c', '#1b2550', '#141b3d', '#0c1230', '#1a2145', '#070b1f'],
    [5, '#141c46', '#4c4478', '#2a2c5c', '#1b1f45', '#262c58', '#0f1433'],
    [6.6, '#3d63a8', '#ffb995', '#8a7fae', '#54598c', '#7d7ba6', '#3a4270'],
    [9, '#2a70c4', '#b5dcf8', '#86b0d6', '#4f86a8', '#f1f4f8', '#4d8a6a'],
    [15.5, '#2768bb', '#bfe0f7', '#86aed4', '#4b80a3', '#f4f3f0', '#4a8465'],
    [17.4, '#2f4a94', '#ff9d67', '#9a6a94', '#5e4a7c', '#b98a94', '#43375f'],
    [18.6, '#1b2560', '#c9657a', '#5a3f74', '#372c5c', '#4a3f70', '#211c44'],
    [20, '#0a1030', '#33397a', '#222853', '#141a3e', '#242b57', '#0b1029'],
    [24, '#060a1c', '#1b2550', '#141b3d', '#0c1230', '#1a2145', '#070b1f'],
  ];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`; };
  function at(h) {
    h = Math.max(0, Math.min(24, h)); let i = 0; while (i < K.length - 2 && K[i + 1][0] <= h) i++;
    const t = (h - K[i][0]) / (K[i + 1][0] - K[i][0]);
    return K[i].slice(1).map((c, k) => mix(c, K[i + 1][k + 1], t));
  }
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const stars = Array.from({ length: 90 }, () => `<circle cx="${(rnd() * 1600).toFixed(0)}" cy="${(rnd() * 520).toFixed(0)}" r="${(0.7 + rnd() * 1.5).toFixed(1)}" opacity="${(.35 + rnd() * .65).toFixed(2)}"/>`).join('');
  const wins = (() => { // [x, y, w, h, 켜지는 순서]
    const o = [];
    const grid = (x0, y0, nx, ny, w, h, gx, gy) => { for (let r = 0; r < ny; r++) for (let c = 0; c < nx; c++) o.push([x0 + c * (w + gx), y0 + r * (h + gy), w, h, rnd()]); };
    grid(520, 664, 9, 4, 34, 20, 9, 14); grid(944, 706, 7, 3, 34, 18, 9, 14);
    return o;
  })();
  const tree = (x, s) => `<g transform="translate(${x} 838) scale(${s})"><rect x="-2.5" y="-20" width="5" height="22"/><ellipse cx="0" cy="-46" rx="21" ry="31"/></g>`;
  const html = (cls = '') => `<div class="scene ${cls}" aria-hidden="true"><svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">
    <g class="st" fill="#fff">${stars}</g><circle class="sun" r="46"/><path class="moon" fill="#f6efd9" d="M4-24A24 24 0 1 0 23 9 19 19 0 0 1 4-24Z"/>
    <path class="m1" d="M0 640C140 610 230 560 360 548C470 538 540 500 640 470C700 452 742 436 800 440C850 443 880 430 930 436C1000 444 1050 486 1140 512C1260 546 1330 552 1430 590C1500 616 1560 622 1600 630V900H0Z"/>
    <path class="m2" d="M0 720C160 690 260 676 390 640C500 610 590 628 700 652C820 678 940 640 1060 622C1200 602 1330 650 1440 680C1510 700 1560 700 1600 704V900H0Z"/>
    <g class="b"><path d="M500 640H920V840H500Z"/><path d="M920 686H1266V840H920Z" opacity=".9"/><path d="M660 610H760V640H660Z"/></g>
    <g class="w">${wins.map(w => `<rect x="${w[0]}" y="${w[1]}" width="${w[2]}" height="${w[3]}" rx="2"/>`).join('')}</g>
    <rect class="door" x="684" y="798" width="52" height="42" rx="2"/>
    <path class="g" d="M0 838H1600V900H0Z"/><g class="g">${tree(440, 1.1)}${tree(380, .8)}${tree(1310, 1.15)}${tree(1372, .85)}${tree(1440, 1)}${tree(300, 1)}${tree(210, .75)}${tree(1530, .8)}</g>
  </svg></div>`;
  function set(el, h, dx = 0) {
    const s = el.querySelector('.scene') || el, q = c => s.querySelector(c), [top, bot, m1, m2, b, g] = at(h);
    const night = h < 6 ? 1 - Math.max(0, h - 5) : Math.max(0, Math.min(1, (h - 17.6) / 1.8));
    s.style.background = `linear-gradient(${top}, ${bot} 74%)`;
    q('.m1').setAttribute('fill', m1); q('.m2').setAttribute('fill', m2); q('.b').setAttribute('fill', b);
    s.querySelectorAll('.g').forEach(x => x.setAttribute('fill', g));
    q('.st').setAttribute('opacity', night.toFixed(2));
    const k = (h - 6) / 12, sun = q('.sun'), sy = 640 - Math.sin(Math.max(0, Math.min(1, k)) * Math.PI) * 530 + (h > 17.6 ? (h - 17.6) * 170 : 0);
    sun.setAttribute('cx', 430 + dx + k * 960); sun.setAttribute('cy', sy); sun.setAttribute('fill', h > 16.4 || h < 7.5 ? '#ffd9a0' : '#fff6da'); sun.setAttribute('opacity', h > 5.6 && h < 19 ? 1 : 0);
    q('.moon').setAttribute('transform', `translate(1080 ${400 - night * 110})`); q('.moon').setAttribute('opacity', night.toFixed(2)); 
    const lit = h < 6 ? .12 : h > 22 ? .3 : Math.max(0, Math.min(1, (h - 17) / 2.2));
    const off = night > .4 ? '#2d3665' : h > 16.6 || h < 7.6 ? '#6f6590' : '#9fbdd6';
    q('.w').childNodes.forEach((r, i) => r.setAttribute('fill', wins[i] && wins[i][4] < lit * .84 ? (i % 5 ? '#ffd88f' : '#ffe9bd') : off));
    q('.door').setAttribute('fill', lit > .2 ? '#ffe2a6' : off);
  }
  const now = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };

  // 영상 표지 그림
  const sea = () => { const r = [.4, .9, .55, 1, .7, .3, .85, .5, .95, .6, .75, .45, .8, .35]; let x = 600, p = 'M600 540'; r.forEach((v, i) => { const w = 48 + (i % 4) * 16; p += `V${540 - 30 - v * 100}H${x += w}`; });
    return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8785c"/><stop offset="1" stop-color="#ffc793"/></linearGradient></defs><rect width="1600" height="900" fill="url(#sk)"/><circle cx="1090" cy="480" r="185" fill="#fff0cf"/><path d="M1326 540L1346 190L1374 120L1402 190L1422 540Z" fill="#6c2742"/><path d="${p}V540Z" fill="#a4434f"/><rect y="540" width="1600" height="360" fill="#164a60"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M${1090 - (170 - i * 14) * (i % 2 ? 1 : .7)} ${568 + i * 38}H${1090 + (170 - i * 14) * (i % 2 ? .8 : 1)}" stroke="#ffd7a8" stroke-width="9" stroke-linecap="round" opacity="${1 - i * .12}"/>`).join('')}</svg>`; };
  const party = () => { let o = ''; [[-30, 260, 0], [60, 330, -70], [-10, 540, 60]].forEach(([y, s, e], k) => { const pt = t => [1600 * t, y + s * 4 * t * (1 - t) + e * t]; o += `<path d="M${Array.from({ length: 41 }, (_, i) => pt(i / 40).map(v => v.toFixed(0)).join(' ')).join('L')}" fill="none" stroke="#8a5676" stroke-width="4"/>`; for (let i = 1; i < 14; i++) { const [x, yy] = pt((i + k * .3) / 14); o += `<circle cx="${x.toFixed(0)}" cy="${(yy + 22).toFixed(0)}" r="44" fill="#ffc46b" opacity=".12"/><circle cx="${x.toFixed(0)}" cy="${(yy + 22).toFixed(0)}" r="17" fill="${['#ffd27a', '#ffb07a', '#ffeccb'][(i + k) % 3]}"/>`; } });
    return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><rect width="1600" height="900" fill="#34122b"/>${o}</svg>`; };
  return { html, set, now, sea, party };
})();
