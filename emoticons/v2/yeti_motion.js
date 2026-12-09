/* 뭉티 모션팩 — 대사 없이 동작만으로 감정을 전하는 16종 */
const W = s => `<g transform="translate(180 50) scale(.84) translate(-180 -50)">${s}</g>`; // 뭉티 좌표계(축소 전)로 소품 그리기
const ease = u => u * u * (3 - 2 * u);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const shadow = (s = 1, x = 180) => W(`<ellipse cx="${x}" cy="284" rx="${84 * s}" ry="${11 * s}" fill="#c9d6e6" opacity=".7"/>`);
const foot = (fx, lift = 0) => `<ellipse cx="${fx}" cy="${270 - lift}" rx="26" ry="12" fill="${Y.feet}" stroke="${Y.out}" stroke-width="3"/>`;
const fist = (x, y, r = 12) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .85}" fill="${Y.face}" stroke="${Y.out}" stroke-width="3"/>`;
const lines = (x, y, a, n = 3, len = 16, col = '#ffb22e') => { let s = ''; for (let i = 0; i < n; i++) { const th = (a + (i - (n - 1) / 2) * 32) * Math.PI / 180;
  s += L(`M${x + 22 * Math.cos(th)},${y + 22 * Math.sin(th)} l${len * Math.cos(th)},${len * Math.sin(th)}`, 5, col); } return s; };
const confetti = (t, n = 18) => { const cols = ['#ff6b8f', '#ffd24a', '#5ec8f2', '#7be08a', '#b18cff']; let s = '';
  for (let i = 0; i < n; i++) { const u = (t + i / n * 1.7) % 1, x = (i * 53) % 340 + 10 + 10 * sin(u, 2, i * .1);
    s += `<rect x="${-5}" y="${-3}" width="10" height="6" rx="1.5" fill="${cols[i % 5]}" transform="translate(${x} ${-20 + 320 * u}) rotate(${u * 720 + i * 40})"/>`; } return s; };

const STICKERS = {
  m01_bounce: t => { // 통통 점프
    let y = 0, sx = 1, sy = 1, arms;
    if (t < .2) { const k = Math.sin(Math.PI * t / .2); sx = 1 + .12 * k; sy = 1 - .16 * k; arms = armY(98, 168, 40) + armY(262, 168, -40); }
    else { const v = (t - .2) / .8; y = -78 * 4 * v * (1 - v); const st = 1 - abs(2 * v - 1); sx = 1 - .05 * st; sy = 1 + .07 * st; arms = armY(98, 160, 140 + 20 * st) + armY(262, 160, -140 - 20 * st); }
    const h = -y / 78;
    return shadow(1 - .45 * h) + yeti({ y, sx, sy, eyes: t < .2 ? 'closed' : 'happy', mouth: 'grin', blush: 1, arms }, t) +
      (h > .5 ? star(54, 70, 9) + star(306, 90, 11) : '');
  },
  m02_fingerheart: t => { // 손하트
    const p = (t * 2) % 1, pop = ease(clamp(p / .5));
    let hs = ''; for (let i = 0; i < 4; i++) { const u = (t + i / 4) % 1; hs += heart(70 + (i * 71) % 220 + 10 * sin(u, 2), 140 - 110 * u, .5 + .5 * u, i % 2 ? '#ff8fab' : '#ff5c84', -15 + i * 10); }
    const big = W(`<g transform="translate(${180 + 110 * pop} ${200 - 150 * pop}) scale(${.5 + 1.6 * pop}) rotate(${12 * pop})" opacity="${1 - .7 * clamp((p - .6) / .4)}">` + heart(0, 0, 1, '#ff4f7b') + '</g>');
    return hs + yeti({ rot: 3 * sin(t, 2), eyes: 'wink', mouth: 'smile', blush: 1,
      arms: armY(98, 170, -62, true, 1.32) + armY(262, 170, 62, true, 1.32) }, t) + big;
  },
  m03_nod: t => { // 끄덕끄덕
    const k = abs(sin(t, 2));
    const mark = `<g transform="translate(300 64) scale(${.9 + .15 * k})"><circle r="30" fill="none" stroke="#3fae6a" stroke-width="9"/></g>`;
    return yeti({ faceDY: 14 * k, sy: 1 - .04 * k, eyes: 'closed', mouth: 'smile', blush: 1,
      arms: armY(98, 168, 24 + 6 * k) + armY(262, 168, -24 - 6 * k) }, t) + mark + lines(64, 82, 200, 3, 14, '#9ab7d8');
  },
  m04_no: t => { // 도리도리 + 팔 X
    const s = sin(t, 3);
    const mark = `<g transform="translate(300 62) rotate(${8 * s})">` + L('M-24,-24 L24,24 M24,-24 L-24,24', 10, '#ef5350') + '</g>';
    return yeti({ faceDX: 16 * s, rot: 3 * s, eyes: 'tight', mouth: 'flat', blush: .5, brows: 'firm',
      arms: armY(98, 176, -48, true, 1.25) + armY(262, 176, 48, true, 1.25) }, t) + mark;
  },
  m05_cry: t => { // 폭풍 오열
    const j = 2 * sin(t, 8);
    let tears = ''; for (const side of [-1, 1]) { const ex = 180 + 16 * side;
      tears += `<path d="M${ex + 4 * side},140 C${ex + 50 * side},120 ${ex + 80 * side},170 ${ex + 92 * side},282" fill="none" stroke="#7fc6ff" stroke-width="14" stroke-linecap="round" opacity=".95"/>`;
      tears += `<path d="M${ex + 4 * side},140 C${ex + 50 * side},120 ${ex + 80 * side},170 ${ex + 92 * side},282" fill="none" stroke="#d6efff" stroke-width="4" stroke-linecap="round" stroke-dasharray="10 18" stroke-dashoffset="${-56 * t * 2}"/>`;
      for (let i = 0; i < 3; i++) { const u = (t * 2 + i / 3) % 1; tears += `<circle cx="${ex + 92 * side + 26 * u * side}" cy="${280 - 30 * u + 60 * u * u}" r="${5 - 3 * u}" fill="#9fd4ff"/>`; } }
    const puddle = `<ellipse cx="180" cy="284" rx="${150 + 6 * sin(t, 2)}" ry="16" fill="#bfe3fb" stroke="#8ec3e6" stroke-width="3"/>`;
    return W(puddle) + yeti({ x: j, eyes: 'cry', mouth: 'wail', brows: 'worried', blush: 1, sy: 1 - .02 * abs(sin(t, 4)),
      arms: armY(98, 168, 30 + 8 * sin(t, 4)) + armY(262, 168, -30 - 8 * sin(t, 4)), front: tears }, t);
  },
  m06_lol: t => { // 데굴데굴 빵 터짐
    const rot = 360 * t, b = 6 * abs(sin(t, 2));
    let tr = ''; for (let i = 0; i < 4; i++) { const u = (t * 2 + i / 4) % 1, a = i * 90 + 45; tr += drop(180 + Math.cos(a) * 120 * (.6 + .5 * u), 160 + Math.sin(a) * 110 * (.6 + .5 * u), .7); }
    return shadow(.9) + `<g transform="translate(0 ${-b})">` + `<g transform="rotate(${rot} 180 155)">` +
      yeti({ eyes: 'tight', mouth: 'grin', blush: 1, arms: armY(98, 168, -40, true, 1.1) + armY(262, 168, 40, true, 1.1), feet: foot(150, 30) + foot(210, 30) }, t) + '</g></g>' + tr;
  },
  m07_dance: t => { // 엉덩이 춤
    const s = sin(t, 2), c = sin(t, 2, .25);
    return note(60 + 6 * s, 80 - 10 * abs(c), 1.1, '#7a8fe0') + note(300 - 6 * s, 70 - 10 * abs(s), 1, '#ff8fab') +
      yeti({ x: 18 * s, rot: 10 * s, eyes: 'happy', mouth: 'grin', blush: 1,
        arms: armY(98, 160, 140 + 30 * s) + armY(262, 160, -140 + 30 * s), feet: foot(150, 14 * Math.max(0, s)) + foot(210, 14 * Math.max(0, -s)) }, t);
  },
  m08_clap: t => { // 박수 짝짝
    const c = Math.pow(abs(sin(t, 2)), .6), a = -50 - 34 * c;
    return yeti({ y: -6 * c, eyes: 'happy', mouth: 'grin', blush: 1,
      arms: armY(98, 168, a, true, 1.36) + armY(262, 168, -a, true, 1.36) }, t) +
      (c > .85 ? W(lines(180, 196, -90, 3, 18) + lines(180, 196, 90, 3, 14)) : '') + star(60, 74, 10 * c + 3) + star(300, 74, 10 * c + 3);
  },
  m09_thumbsup: t => { // 엄지척
    const p = 1 + .08 * abs(sin(t, 2));
    const thumb = `<g transform="translate(300 106) scale(${p})">` + fist(0, 0, 15) +
      `<rect x="-6" y="-34" width="13" height="26" rx="6.5" fill="${Y.face}" stroke="${Y.out}" stroke-width="3"/>` + K('M-12,-4 L10,-4 M-12,4 L10,4', 1.8, '#c99a78') + '</g>';
    return burst(300, 92, 52 + 6 * sin(t, 2), 10, '#ffd24a', 5) +
      yeti({ eyes: 'wink', mouth: 'grin', blush: 1, rot: -3 + 2 * sin(t, 2), arms: armY(98, 168, 24) + armY(262, 160, -140, false) + thumb }, t) +
      star(64, 64, 10 + 4 * abs(sin(t, 2))) + star(40, 120, 7);
  },
  m10_shiver: t => { // 덜덜덜
    const j = 4 * sin(t, 16);
    const tint = `<ellipse cx="180" cy="128" rx="46" ry="22" fill="#9fc6ff" opacity=".55"/>`;
    let sh = ''; for (const s of [-1, 1]) sh += L(`M${180 + 126 * s},${110 + j} q${8 * s},12 0,24 t0,24 t0,24`, 4, '#8fb6e6');
    return flakes(t, 7) + sh + yeti({ x: j, eyes: 'line', mouth: (t * 8 | 0) % 2 ? 'chatter' : 'flat', blush: .2, brows: 'worried', tint, amp: 13 + 2 * sin(t, 8),
      arms: armY(98, 168, -58, true, 1.25) + armY(262, 168, 58, true, 1.25),
      face: drop(222, 118, .6, '#9fd4ff') }, t);
  },
  m11_shy: t => { // 부끄부끄
    const s = sin(t, 2);
    let hs = ''; for (let i = 0; i < 3; i++) { const u = (t + i / 3) % 1; hs += heart(92 + i * 88, 92 - 50 * u, .5 + .3 * u, '#ff9fb8'); }
    const blush = `<ellipse cx="146" cy="154" rx="17" ry="10" fill="#ff7f9a"/><ellipse cx="214" cy="154" rx="17" ry="10" fill="#ff7f9a"/>`;
    return hs + yeti({ rot: 7 * s, x: 6 * s, eyes: 'closed', mouth: 'wavy', blush: 0, tint: blush,
      arms: armY(98, 168, -100, true, .98) + armY(262, 168, 100, true, .98), feet: foot(150, 6 * Math.max(0, s)) + foot(210, 6 * Math.max(0, -s)) }, t) +
      L('M60,60 q10,-10 20,0', 4, '#ff9fb8') + L('M282,52 q10,-10 20,0', 4, '#ff9fb8');
  },
  m12_faint: t => { // 털썩 기절
    const f = ease(clamp((t - .25) / .2));
    const lying = f >= 1;
    const g = (t - .45) / .55;
    const soul = lying ? W(`<g transform="translate(${78 + 18 * sin(g, 1)} ${150 - 110 * g})" opacity="${1 - .6 * g}"><path d="M-16,10 C-18,-22 18,-22 16,10 Q10,4 6,12 Q0,4 -6,12 Q-10,4 -16,10 Z" fill="#eef6ff" stroke="${Y.out}" stroke-width="2.4"/><circle cx="-5" cy="-4" r="2.2" fill="${Y.ink}"/><circle cx="5" cy="-4" r="2.2" fill="${Y.ink}"/></g>`) : '';
    return yeti({ rot: -88 * f, x: 96 * f, y: -72 * f, eyes: t < .25 ? 'wide' : (lying ? 'xx' : 'wide'), mouth: lying ? 'tongue' : 'o', brows: t < .25 ? 'worried' : '', blush: .3,
      arms: t < .25 ? armY(98, 160, 120) + armY(262, 160, -120) : armY(98, 168, 70) + armY(262, 168, -70) }, t) + soul +
      (t < .25 ? small('!', 290, 70, 54, '#ff6a2b') : '') + (lying ? W(lines(56, 190, -90, 3, 14, '#c0c8d6')) : '');
  },
  m13_kiss: t => { // 손키스 쪽
    const a = t < .3 ? 0 : ease(clamp((t - .3) / .25));
    const hu = clamp((t - .35) / .65);
    const hrt = t < .35 ? '' : `<g transform="translate(${210 + 110 * hu} ${150 - 100 * hu}) scale(${.5 + 1.2 * hu}) rotate(${15 * sin(hu, 2)})">` + heart(0, 0, 1, '#ff4f7b') + '</g>';
    return yeti({ eyes: 'closed', mouth: t < .4 ? 'kiss' : 'smile', blush: 1, rot: -4 * a,
      arms: armY(98, 168, 24) + armY(262, 168, -96 - 60 * a, true, 1.32 - .3 * a) }, t) + hrt +
      (t > .3 && t < .5 ? small('♪', 236, 120, 22, '#ff8fab') : '');
  },
  m14_peek: t => { // 빼꼼
    const v = t < .5 ? ease(clamp(t / .3)) : 1 - ease(clamp((t - .7) / .3));
    const look = t > .3 && t < .7 ? sin((t - .3) / .4, 1) * 6 : 0;
    const wall = `<rect x="236" y="-80" width="160" height="380" fill="#cfe3f2" stroke="${Y.out}" stroke-width="4"/>` +
      `<path d="M236,-80 L236,300" stroke="#b5cfe6" stroke-width="10"/>` + `<rect x="252" y="-80" width="10" height="380" fill="#e3effa"/>`;
    const hand = `<ellipse cx="${240 - 4 * v}" cy="${150}" rx="12" ry="10" fill="${Y.face}" stroke="${Y.out}" stroke-width="3" opacity="${v > .3 ? 1 : 0}"/>`;
    return W(`<ellipse cx="300" cy="286" rx="80" ry="10" fill="#c9d6e6" opacity=".6"/>`) +
      yeti({ x: 150 - 82 * v, rot: -14 * v, faceDX: look, eyes: 'dot', mouth: 'none', blush: .9, arms: '' }, t) + W(wall + hand) +
      (v > .9 ? small('?', 120, 80, 40, '#7b6ee0') : '');
  },
  m15_run: t => { // 우다다 제자리 달리기
    const s = sin(t, 4), b = 6 * abs(s);
    let dust = ''; for (let i = 0; i < 4; i++) { const u = (t * 2 + i / 4) % 1; dust += puff(110 + (i % 2 ? 140 : 0) + (i % 2 ? 30 : -30) * u, 300 - 10 * u, .4 + .5 * u, `rgba(220,228,238,${1 - u})`); }
    let sp = ''; for (let i = 0; i < 3; i++) sp += L(`M${24 + 8 * ((t * 4 + i * .3) % 1)},${110 + i * 40} l26,0`, 4, '#b8c6d8') + L(`M${336 - 8 * ((t * 4 + i * .3) % 1)},${110 + i * 40} l-26,0`, 4, '#b8c6d8');
    return dust + sp + yeti({ y: -b, eyes: 'dot', brows: 'firm', mouth: 'grin', blush: .8, rot: 2 * s,
      arms: armY(98, 168, 30 + 50 * s) + armY(262, 168, -30 + 50 * s), feet: foot(150, 26 * Math.max(0, s)) + foot(210, 26 * Math.max(0, -s)),
      face: drop(236, 112, .7) }, t);
  },
  m16_party: t => { // 빵빠레 축하
    const v = abs(sin(t, 1)), y = -40 * v;
    return confetti(t) + shadow(1 - .3 * v) + yeti({ y, eyes: 'sparkle', mouth: 'grin', blush: 1, sy: 1 + .04 * v,
      arms: armY(98, 160, 150 + 12 * sin(t, 2)) + armY(262, 160, -150 - 12 * sin(t, 2)) }, t) +
      burst(56, 60, 30 + 8 * v, 8, '#ffd24a', 5) + burst(304, 60, 30 + 8 * (1 - v), 8, '#ff8fab', 5);
  }
};
