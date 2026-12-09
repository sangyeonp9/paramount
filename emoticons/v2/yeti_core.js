/* 뭉티 — 털북숭이 설인(예티) 오리지널 캐릭터. 레트로 평면 일러스트 느낌, 삐죽삐죽 털 외곽선. */
const Y = { body: '#fdfdfb', out: '#5f5459', speck: '#e4dfe3', face: '#f3c6a0', feet: '#8fcbd3', ink: '#2f2a2e',
  mouth: '#b9405a', tongue: '#ff8e9b', snow: '#ffffff', snowSh: '#cfe3f2', cheek: '#ff9fae' };
const Q = (d, fill = 'none', sw = 4.2, col = Y.out, extra = '') =>
  `<path d="${d}" fill="${fill}" stroke="${col}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
const K = (d, sw = 4.5, col = Y.ink) => L(d, sw, col);

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* 삐죽삐죽 털 외곽선 */
function fur(cx, cy, rx, ry, n = 34, amp = 12, seed = 1, widen = 0.14) {
  // 몽글몽글한 털뭉치: 크기가 제각각인 둥근 결을 이어 붙여 손으로 그린 듯한 외곽선을 만든다.
  const r = rng(seed), m = Math.max(7, Math.round(n * 0.5));
  const at = a => { const w = 1 + widen * Math.max(0, Math.sin(a)); return [rx * w * Math.cos(a), ry * Math.sin(a)]; };
  const angs = []; for (let i = 0; i < m; i++) angs.push((i + (r() - .5) * .45) / m * TAU);
  const P0 = angs.map(a => { const [x, y] = at(a); return [cx + x, cy + y]; });
  let d = `M${P0[0][0].toFixed(1)},${P0[0][1].toFixed(1)} `;
  for (let i = 0; i < m; i++) {
    const a0 = angs[i], a1 = i + 1 < m ? angs[i + 1] : angs[0] + TAU, am = (a0 + a1) / 2 + (r() - .5) * .12;
    const [bx, by] = at(am), R = Math.hypot(bx, by), k = 1 + (amp * 1.7 * (0.55 + 0.75 * r())) / R;
    const q = P0[(i + 1) % m], f = v => v.toFixed(1);
    if (r() < .38 && m >= 12) { // 가끔 끝이 살짝 뾰족하게 삐친 털
      const tk = 1 + (k - 1) * 1.05, tx = cx + bx * tk, ty = cy + by * tk, p = P0[i];
      const c1 = [(p[0] + tx) / 2 + bx * .06, (p[1] + ty) / 2 + by * .06], c2 = [(q[0] + tx) / 2 + bx * .06, (q[1] + ty) / 2 + by * .06];
      d += `Q${f(c1[0])},${f(c1[1])} ${f(tx)},${f(ty)} Q${f(c2[0])},${f(c2[1])} ${f(q[0])},${f(q[1])} `;
    } else d += `Q${f(cx + bx * k)},${f(cy + by * k)} ${f(q[0])},${f(q[1])} `;
  }
  return d + 'Z';
}
const SPECK = (() => { const r = rng(42), a = []; for (let i = 0; i < 34; i++) { const q = Math.sqrt(r()) * .82, th = r() * TAU; a.push([q * Math.cos(th), q * Math.sin(th), 1.4 + r() * 2]); } return a; })();
function snowflake(x, y, s = 1, rot = 0) {
  let d = ''; for (let i = 0; i < 3; i++) { const a = i * 60; d += `<path transform="rotate(${a})" d="M0,-9 L0,9 M-3,-6 L0,-3 L3,-6 M-3,6 L0,3 L3,6"/>`; }
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" fill="none" stroke="#a9cbe6" stroke-width="2.4" stroke-linecap="round">${d}</g>`;
}
const flakes = (t, n = 6) => { let s = ''; for (let i = 0; i < n; i++) { const u = (t + i / n) % 1; s += snowflake(30 + (i * 61) % 300 + 8 * sin(u, 2), -10 + 120 * u, .8 + (i % 3) * .2, u * 180); } return s; };

/* ---------------- 뭉티 ---------------- */
function eyeY(kind, x, y, side, t) {
  switch (kind) {
    case 'dot': return `<ellipse cx="${x}" cy="${y}" rx="4.8" ry="6" fill="${Y.ink}"/><circle cx="${x + 1.6}" cy="${y - 2}" r="1.7" fill="#fff"/>`;
    case 'closed': return K(`M${x - 9},${y} Q${x},${y + 7} ${x + 9},${y}`, 4);
    case 'happy': return K(`M${x - 9},${y + 3} Q${x},${y - 8} ${x + 9},${y + 3}`, 4.5);
    case 'line': return K(`M${x - 8},${y + 1} L${x + 8},${y + 1}`, 4.2);
    case 'wide': return `<circle cx="${x}" cy="${y}" r="10" fill="#fff" stroke="${Y.ink}" stroke-width="3"/><circle cx="${x}" cy="${y + 1}" r="3.4" fill="${Y.ink}"/>`;
    case 'sparkle': return `<ellipse cx="${x}" cy="${y}" rx="9" ry="10.5" fill="${Y.ink}"/><circle cx="${x - 3}" cy="${y - 4}" r="${3.4 * (1 + .2 * sin(t, 2, side * .25))}" fill="#fff"/><circle cx="${x + 3.4}" cy="${y + 4}" r="1.6" fill="#fff"/>`;
    case 'xx': return side < 0 ? K(`M${x - 7},${y - 7} L${x + 6},${y} L${x - 7},${y + 7}`, 4.2) : K(`M${x + 7},${y - 7} L${x - 6},${y} L${x + 7},${y + 7}`, 4.2);
    case 'wink': return side < 0 ? eyeY('dot', x, y, side, t) : K(`M${x - 8},${y + 2} Q${x},${y - 7} ${x + 8},${y + 2}`, 4.2);
    case 'tight': return side < 0 ? K(`M${x - 8},${y - 7} L${x + 6},${y} L${x - 8},${y + 7}`, 4.4) : K(`M${x + 8},${y - 7} L${x - 6},${y} L${x + 8},${y + 7}`, 4.4);
    case 'cry': return K(`M${x - 9},${y - 2} Q${x},${y + 6} ${x + 9},${y - 2}`, 4.4);
    case 'teary': return eyeY('sparkle', x, y, side, t) + `<path d="M${x - 8},${y + 7} Q${x},${y + 15 + sin(t, 3)} ${x + 8},${y + 7} Z" fill="#9fd4ff" stroke="${Y.ink}" stroke-width="1.6"/>`;
  }
  return '';
}
function mouthY(kind, t) {
  const y = 162;
  switch (kind) {
    case 'smile': return K(`M168,${y} Q180,${y + 11} 192,${y}`, 4);
    case 'grin': return `<path d="M163,${y - 2} Q180,${y + 22} 197,${y - 2} Z" fill="${Y.mouth}" stroke="${Y.ink}" stroke-width="3.4" stroke-linejoin="round"/><ellipse cx="180" cy="${y + 9}" rx="7" ry="3.6" fill="${Y.tongue}"/>`;
    case 'roar': {
      let teeth = ''; for (let i = 0; i < 5; i++) teeth += `M${160 + i * 8},${y - 4} L${164 + i * 8},${y + 4} L${168 + i * 8},${y - 4} `;
      return `<path d="M156,${y - 6} Q180,${y - 10} 204,${y - 6} Q206,${y + 22} 180,${y + 24} Q154,${y + 22} 156,${y - 6} Z" fill="${Y.mouth}" stroke="${Y.ink}" stroke-width="3.4" stroke-linejoin="round"/>` +
        `<path d="${teeth}" fill="#fff" stroke="${Y.ink}" stroke-width="1.6" stroke-linejoin="round"/>` +
        `<path d="M166,${y + 20} L170,${y + 12} L174,${y + 20} M186,${y + 20} L190,${y + 12} L194,${y + 20}" fill="#fff" stroke="${Y.ink}" stroke-width="1.6" stroke-linejoin="round"/>`;
    }
    case 'o': return `<ellipse cx="180" cy="${y + 4}" rx="7" ry="9" fill="${Y.mouth}" stroke="${Y.ink}" stroke-width="3"/>`;
    case 'flat': return K(`M171,${y + 2} L189,${y + 2}`, 4);
    case 'wavy': return K(`M164,${y + 3} q4,-4 8,0 t8,0 t8,0 t8,0`, 3.6);
    case 'tongue': return K(`M168,${y} Q180,${y + 10} 192,${y}`, 4) + `<path d="M176,${y + 4} Q176,${y + 18} 182,${y + 18} Q188,${y + 18} 187,${y + 4} Z" fill="${Y.tongue}" stroke="${Y.ink}" stroke-width="2.6"/>`;
    case 'sad': return K(`M168,${y + 6} Q180,${y - 4} 192,${y + 6}`, 4);
    case 'kiss': return K(`M178,${y - 4} q9,3 1,7 q9,3 -1,8`, 4);
    case 'wail': return `<path d="M164,${y + 14} Q166,${y - 4} 180,${y - 4} Q194,${y - 4} 196,${y + 14} Q180,${y + 8} 164,${y + 14} Z" fill="${Y.mouth}" stroke="${Y.ink}" stroke-width="3.4" stroke-linejoin="round"/>`;
    case 'chatter': return `<rect x="166" y="${y - 3}" width="28" height="12" rx="4" fill="#fff" stroke="${Y.ink}" stroke-width="3"/>` + K(`M173,${y - 3} L173,${y + 9} M180,${y - 3} L180,${y + 9} M187,${y - 3} L187,${y + 9}`, 2);
    case 'none': return '';
  }
  return '';
}
function armY(x, y, ang, hand = true, len = 1) {
  return `<g transform="translate(${x} ${y}) rotate(${ang})">` + Q(fur(0, 26 * len, 17, 30 * len, 12, 6, 7 + Math.round(x)), Y.body, 3.2) +
    (hand ? `<ellipse cx="0" cy="${54 * len}" rx="12" ry="10" fill="${Y.face}" stroke="${Y.out}" stroke-width="3"/>` : '') + '</g>';
}
function yeti(o, t) {
  const g = Object.assign({ x: 0, y: 0, rot: 0, sx: 1, sy: 1, eyes: 'dot', mouth: 'smile', brows: '', blush: .8, amp: 12,
    arms: 'down', feet: 'down', faceDX: 0, faceDY: 0, back: false, front: '', behind: '', face: '', tint: '' }, o);
  const B = fur(180, 160, 92, 106, 36, g.amp, 3);
  let feet = '';
  if (g.feet === 'down') feet = [150, 210].map(fx => `<ellipse cx="${fx}" cy="270" rx="26" ry="12" fill="${Y.feet}" stroke="${Y.out}" stroke-width="3"/>` +
    K(`M${fx - 8},264 L${fx - 8},270 M${fx + 2},263 L${fx + 2},269`, 2.4, '#5e9aa3')).join('');
  else feet = g.feet;
  let arms = g.arms === 'down' ? armY(98, 168, 24) + armY(262, 168, -24) : g.arms;
  let speck = SPECK.map(([u, v, r]) => `<circle cx="${(180 + u * 88).toFixed(1)}" cy="${(170 + v * 98).toFixed(1)}" r="${r.toFixed(1)}" fill="${Y.speck}"/>`).join('');
  const fy = 136 + g.faceDY;
  let face = '';
  if (!g.back) {
    face = `<g transform="translate(${g.faceDX} ${g.faceDY})">
      <ellipse cx="180" cy="142" rx="46" ry="36" fill="${Y.face}"/>
      ${g.tint}
      <ellipse cx="148" cy="156" rx="9" ry="5" fill="${Y.cheek}" opacity="${g.blush}"/><ellipse cx="212" cy="156" rx="9" ry="5" fill="${Y.cheek}" opacity="${g.blush}"/>
      ${eyeY(g.eyes, 164, 140, -1, t)}${eyeY(g.eyes, 196, 140, 1, t)}
      ${g.brows === 'angry' ? K('M152,124 L172,131', 5) + K('M208,124 L188,131', 5) : ''}
      ${g.brows === 'worried' ? K('M154,130 L172,124', 4.5) + K('M206,130 L188,124', 4.5) : ''}
      ${g.brows === 'firm' ? K('M154,124 L172,128', 5) + K('M206,124 L188,128', 5) : ''}
      ${mouthY(g.mouth, t)}
      ${Q('M130,121 Q136,98 180,95 Q224,98 230,121 Q220,111 211,124 Q203,108 192,121 Q182,106 172,121 Q160,108 150,124 Q142,111 130,121 Z', Y.body, 3.4)}
      ${g.face}</g>`;
  } else {
    face = K('M150,110 Q180,122 210,110', 3, Y.speck) + K('M160,130 Q180,138 200,130', 3, Y.speck);
  }
  return `<g transform="translate(180 50) scale(.84) translate(-180 -50)"><g transform="translate(${g.x} ${g.y}) translate(180 272) rotate(${g.rot}) scale(${g.sx} ${g.sy}) translate(-180 -272)">
    ${g.behind}${feet}
    ${Q(B, Y.body, 3.6)}
    <g clip-path="url(#bodyclipY)"><ellipse cx="206" cy="196" rx="104" ry="118" fill="#ece6ec"/><ellipse cx="184" cy="180" rx="100" ry="112" fill="${Y.body}"/></g>
    ${face}${arms}${g.front}
  </g></g>`;
}
const DEFSY = `<defs><clipPath id="bodyclipY"><path d="${fur(180, 160, 92, 106, 36, 12, 3)}"/></clipPath></defs>`;
