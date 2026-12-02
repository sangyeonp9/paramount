/* 진도리 — 귀여운 2D 진돗개(황구) 이모티콘. render(id, t) 로 t(0~1) 시점의 프레임을 그린다. */
const C = {
  line: '#4a3020', fur: '#f2b465', shade: '#dc9548', cream: '#fff5e4', earIn: '#ffd9c2',
  nose: '#2f2522', mouth: '#c9485d', tongue: '#ff8e9b', collar: '#e8453c', tag: '#ffd04a',
  blue: '#8fd0ff', gold: '#ffd24a', red: '#ef5350', green: '#55b46e'
};
const TAU = Math.PI * 2;
const sin = (t, n = 1, ph = 0) => Math.sin(TAU * (n * t + ph));
const abs = Math.abs;
const mirror = d => d.replace(/(-?\d+\.?\d*),(-?\d+\.?\d*)/g, (m, x, y) => `${+(360 - x).toFixed(2)},${y}`);
const P = (d, fill = 'none', sw = 5.5, extra = '') =>
  `<path d="${d}" fill="${fill}" stroke="${C.line}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
const L = (d, sw = 5, col = C.line, extra = '') =>
  `<path d="${d}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;

/* ---------------- 몸 부품 ---------------- */
const HEAD = 'M180,74 C232,74 268,104 270,146 C271,162 266,176 258,186 L269,192 L252,197 ' +
  'C236,210 210,214 180,214 C150,214 124,210 108,197 L91,192 L102,186 C94,176 89,162 90,146 C92,104 128,74 180,74 Z';
const EAR = 'M101,126 C96,94 100,58 110,32 C113,25 120,24 125,30 C142,50 157,72 165,92 Z';
const EAR_IN = 'M113,110 C111,88 114,64 120,48 C122,44 125,44 127,48 C137,63 145,77 150,91 Z';
const BODY = 'M124,192 C110,230 112,266 140,274 C166,280 194,280 220,274 C248,266 250,230 236,192 Z';
const MASK = 'M84,172 C112,166 138,152 158,152 C168,141 192,141 202,152 C222,152 248,166 276,172 L276,224 L84,224 Z';

function mitten(x, y, rot = 0, s = 1, kind = 'paw') {
  let inner = '';
  if (kind === 'paw') inner = L('M-5,-9 L-5,-4', 2.6) + L('M5,-9 L5,-4', 2.6);
  if (kind === 'fist') inner = L('M-9,-2 Q-3,1 2,-2', 2.6) + L('M-7,5 Q-2,8 3,5', 2.6);
  if (kind === 'thumb') inner = P('M-4,-10 C-6,-26 8,-28 8,-12', C.cream, 5) + L('M-8,0 Q0,3 8,0', 2.6);
  if (kind === 'ok') inner = `<circle cx="-2" cy="-12" r="7" fill="${C.cream}" stroke="${C.line}" stroke-width="4"/>` + L('M-8,0 Q0,3 8,0', 2.6);
  return `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s})">` +
    P('M-16,3 C-17,-15 17,-15 16,3 C15,14 -15,14 -16,3 Z', C.cream, 5) + inner + '</g>';
}
function arm(x0, y0, cx, cy, x1, y1) {
  const d = `M${x0},${y0} Q${cx},${cy} ${x1},${y1}`;
  return L(d, 27, C.line) + L(d, 16, C.fur);
}
const pawsDown = () => mitten(157, 267) + mitten(203, 267);

function tail(wag = 0) { // 등 위로 말린 진돗개 꼬리
  const d = 'M226,238 C262,244 292,222 286,192 C281,168 252,166 250,186 C249,198 262,202 268,194';
  return `<g transform="rotate(${wag} 226 238)">` + L(d, 34, C.line) + L(d, 24, C.fur) +
    L('M236,236 C264,238 284,220 280,196', 8, C.cream) + '</g>';
}

/* ---------------- 눈 · 입 ---------------- */
const EYE = [[147, 140], [213, 140]];
function eye(kind, x, y, side, t, o) {
  switch (kind) {
    case 'dot':
      return `<ellipse cx="${x}" cy="${y}" rx="7" ry="8.5" fill="${C.line}"/><circle cx="${x + 2.4}" cy="${y - 3}" r="2.6" fill="#fff"/>`;
    case 'sparkle': {
      const tw = 1 + 0.25 * sin(t, 2, side * 0.25);
      return `<ellipse cx="${x}" cy="${y}" rx="12" ry="14" fill="${C.line}"/>` +
        `<circle cx="${x - 4}" cy="${y - 5}" r="${4.6 * tw}" fill="#fff"/><circle cx="${x + 4.5}" cy="${y + 5}" r="2.3" fill="#fff"/>`;
    }
    case 'happy': return L(`M${x - 11},${y + 4} Q${x},${y - 9} ${x + 11},${y + 4}`, 5.5);
    case 'content': return L(`M${x - 11},${y} Q${x},${y + 8} ${x + 11},${y}`, 5.5);
    case 'wink': return side < 0 ? eye('dot', x, y, side, t, o) : L(`M${x - 11},${y + 3} Q${x},${y - 8} ${x + 11},${y + 3}`, 5.5);
    case 'xx': return side < 0 ? L(`M${x - 9},${y - 9} L${x + 8},${y} L${x - 9},${y + 9}`, 5.5)
                               : L(`M${x + 9},${y - 9} L${x - 8},${y} L${x + 9},${y + 9}`, 5.5);
    case 'teary': {
      const w = 1.5 * sin(t, 3);
      return eye('sparkle', x, y, side, t, o) +
        `<path d="M${x - 11},${y + 8} Q${x},${y + 18 + w} ${x + 11},${y + 8} Q${x},${y + 12} ${x - 11},${y + 8} Z" fill="${C.blue}" stroke="${C.line}" stroke-width="2"/>`;
    }
    case 'shock': return `<ellipse cx="${x}" cy="${y}" rx="12" ry="13.5" fill="#fff" stroke="${C.line}" stroke-width="3.4"/><circle cx="${x}" cy="${y + 1}" r="3.6" fill="${C.line}"/>`;
    case 'blank': return `<circle cx="${x}" cy="${y + 1}" r="3.4" fill="${C.line}"/>`;
    case 'firm': return `<ellipse cx="${x}" cy="${y + 1}" rx="7" ry="7.5" fill="${C.line}"/><circle cx="${x + 2.4}" cy="${y - 1.5}" r="2.4" fill="#fff"/>` +
      L(`M${x - 11},${y - 7} L${x + 11},${y - 7}`, 4.5);
  }
  return '';
}
function brows(kind) {
  const [[lx, ly], [rx]] = EYE;
  if (kind === 'angry') return L(`M${lx - 14},${ly - 24} L${lx + 10},${ly - 14}`, 6) + L(`M${rx + 14},${ly - 24} L${rx - 10},${ly - 14}`, 6);
  if (kind === 'worried') return L(`M${lx - 12},${ly - 16} L${lx + 10},${ly - 24}`, 5.5) + L(`M${rx + 12},${ly - 16} L${rx - 10},${ly - 24}`, 5.5);
  if (kind === 'firm') return L(`M${lx - 12},${ly - 24} L${lx + 10},${ly - 18}`, 6) + L(`M${rx + 12},${ly - 24} L${rx - 10},${ly - 18}`, 6);
  // 기본: 진돗개 눈썹 점
  return `<ellipse cx="${lx - 2}" cy="${ly - 20}" rx="7.5" ry="5" fill="${C.cream}"/><ellipse cx="${rx + 2}" cy="${ly - 20}" rx="7.5" ry="5" fill="${C.cream}"/>`;
}
function mouth(kind) {
  const nose = `<path d="M167,157 Q180,150 193,157 Q191,170 180,171 Q169,170 167,157 Z" fill="${C.nose}" stroke="${C.line}" stroke-width="2.4" stroke-linejoin="round"/>` +
    `<ellipse cx="175" cy="156" rx="4" ry="2.4" fill="#fff" opacity=".8"/>`;
  const stem = L('M180,171 L180,177', 3.6);
  let m = '';
  switch (kind) {
    case 'w': m = stem + L('M165,178 Q172.5,186 180,177 Q187.5,186 195,178', 4); break;
    case 'tongue': m = stem + P('M172,180 Q172,199 180,199 Q188,199 188,180 Z', C.tongue, 3.4) + L('M180,184 L180,193', 2.2, '#e0667a') +
      L('M163,178 Q171.5,187 180,177 Q188.5,187 197,178', 4); break;
    case 'smile': m = P('M163,176 Q180,198 197,176 Q180,180 163,176 Z', C.mouth, 3.6) + `<ellipse cx="180" cy="188" rx="7" ry="3.8" fill="${C.tongue}"/>`; break;
    case 'grin': m = P('M157,175 Q180,210 203,175 Q180,182 157,175 Z', C.mouth, 3.8) + `<ellipse cx="180" cy="194" rx="10" ry="5.5" fill="${C.tongue}"/>`; break;
    case 'flat': m = stem + L('M171,178 L189,178', 4); break;
    case 'o': m = `<ellipse cx="180" cy="184" rx="6.5" ry="8" fill="${C.mouth}" stroke="${C.line}" stroke-width="3.4"/>`; break;
    case 'growl': m = P('M162,180 L198,180 L198,190 L162,190 Z', '#fff', 3.4) + L('M171,180 L171,190', 2.4) + L('M180,180 L180,190', 2.4) + L('M189,180 L189,190', 2.4); break;
    case 'sad': m = stem + L('M168,184 Q174,177 180,180 Q186,177 192,184', 4); break;
    case 'drool': m = stem + L('M165,178 Q172.5,186 180,177 Q187.5,186 195,178', 4) +
      `<path d="M190,182 C188,192 196,198 198,192 C199,188 195,184 190,182 Z" fill="#cfeaff" stroke="${C.line}" stroke-width="2"/>`; break;
    case 'none': m = ''; break;
  }
  return nose + m;
}

/* ---------------- 진도리 조립 ---------------- */
function dog(o, t) {
  const g = Object.assign({ x: 0, y: 0, rot: 0, sx: 1, sy: 1, head: 0, eyes: 'dot', mouth: 'w', brows: '',
    blush: 1, paws: 'down', tail: true, wag: 0, back: '', front: '', face: '', face0: '', ears: 0, earFlap: 0, body: true }, o);
  const eyes = EYE.map(([x, y], i) => eye(g.eyes, x, y, i ? 1 : -1, t, g)).join('');
  const earL = `<g transform="rotate(${-g.ears - g.earFlap} 132 104)">${P(EAR, C.fur)}${P(EAR_IN, C.earIn, 0)}</g>`;
  const earR = `<g transform="rotate(${g.ears + g.earFlap} 228 104)">${P(mirror(EAR), C.fur)}${P(mirror(EAR_IN), C.earIn, 0)}</g>`;
  return `<g transform="translate(${g.x} ${g.y}) translate(180 274) rotate(${g.rot}) scale(${g.sx} ${g.sy}) translate(-180 -274)">
    ${g.tail ? tail(g.wag) : ''}
    ${g.body ? P(BODY, C.fur) + `<path d="M152,198 C146,232 152,262 180,270 C208,262 214,232 208,198 Z" fill="${C.cream}" clip-path="url(#bodyclip)"/>` + P(BODY) +
      L('M126,204 Q180,232 234,204', 12, C.line) + L('M126,204 Q180,232 234,204', 7, C.collar) : ''}
    ${g.back}
    <g transform="rotate(${g.head} 180 206)">
      ${earL}${earR}
      ${P(HEAD, C.fur)}
      <g clip-path="url(#headclip)">
        <path d="${MASK}" fill="${C.cream}"/>
        <path d="M86,104 C110,96 126,104 132,116 C112,118 98,124 86,134 Z" fill="${C.shade}" opacity=".5"/>
        ${g.face0}
      </g>
      ${P(HEAD)}
      <ellipse cx="125" cy="176" rx="16" ry="9" fill="url(#blush)" opacity="${g.blush}"/>
      <ellipse cx="235" cy="176" rx="16" ry="9" fill="url(#blush)" opacity="${g.blush}"/>
      ${brows(g.brows)}${eyes}${mouth(g.mouth)}${g.face}
    </g>
    ${g.body ? `<circle cx="180" cy="226" r="7" fill="${C.tag}" stroke="${C.line}" stroke-width="3"/>` : ''}
    ${g.paws === 'down' ? pawsDown() : (g.paws || '')}
    ${g.front}
  </g>`;
}

const DEFS = `<defs>
  <clipPath id="headclip"><path d="${HEAD}"/></clipPath>
  <clipPath id="bodyclip"><path d="${BODY}"/></clipPath>
  <radialGradient id="blush"><stop offset="0" stop-color="#ff8f9f" stop-opacity=".9"/><stop offset="1" stop-color="#ffa5b2" stop-opacity="0"/></radialGradient>
</defs>`;

/* ---------------- 소품 ---------------- */
function text(s, color, size = 46, y = 324, x = 180) {
  size *= 1.12;
  const base = `x="${x}" y="${y}" text-anchor="middle" font-family="Jua" font-size="${size}" stroke-linejoin="round" paint-order="stroke"`;
  return `<text ${base} fill="${C.line}" stroke="${C.line}" stroke-width="${size * 0.34}">${s}</text>` +
    `<text ${base} fill="${color}" stroke="#fff" stroke-width="${size * 0.2}">${s}</text>`;
}
function small(s, x, y, size = 22, color = '#8a7a6a', rot = 0) {
  return `<text x="${x}" y="${y}" text-anchor="middle" font-family="Jua" font-size="${size}" fill="${color}"
    stroke="#fff" stroke-width="5" paint-order="stroke" transform="rotate(${rot} ${x} ${y})">${s}</text>`;
}
function star(x, y, r, fill = C.gold, rot = 0) {
  const k = r * 0.32;
  return `<path transform="translate(${x} ${y}) rotate(${rot})" d="M0,${-r} Q${k},${-k} ${r},0 Q${k},${k} 0,${r} Q${-k},${k} ${-r},0 Q${-k},${-k} 0,${-r} Z"
    fill="${fill}" stroke="${C.line}" stroke-width="2.6" stroke-linejoin="round"/>`;
}
function heart(x, y, s, fill = '#ff6b8f', rot = 0) {
  return `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0,6 C-14,-4 -10,-16 0,-9 C10,-16 14,-4 0,6 Z"
    fill="${fill}" stroke="${C.line}" stroke-width="${2.4 / s}" stroke-linejoin="round"/>`;
}
function drop(x, y, s = 1, fill = C.blue) {
  return `<path transform="translate(${x} ${y}) scale(${s})" d="M0,-12 C5,-4 8,0 8,4 A8,8 0 0 1 -8,4 C-8,0 -5,-4 0,-12 Z" fill="${fill}" stroke="${C.line}" stroke-width="${2.4 / s}"/>`;
}
function puff(x, y, s, fill = '#eeeeee') {
  return `<path transform="translate(${x} ${y}) scale(${s})" d="M-14,4 C-20,-4 -10,-14 -3,-9 C0,-18 14,-16 13,-6 C22,-6 20,8 10,8 L-10,8 C-14,8 -16,6 -14,4 Z" fill="${fill}" stroke="${C.line}" stroke-width="${2.6 / s}"/>`;
}
function burst(x, y, r, n = 8, col = C.gold, w = 4) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = TAU * i / n, r0 = r * 0.55;
    s += L(`M${x + Math.cos(a) * r0},${y + Math.sin(a) * r0} L${x + Math.cos(a) * r},${y + Math.sin(a) * r}`, w, col);
  }
  return s;
}
function bone(x, y, s = 1, rot = 0) {
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">` +
    P('M-18,-4 L18,-4 C20,-14 32,-12 30,-3 C38,-2 38,10 30,9 C32,18 20,18 18,8 L-18,8 C-20,18 -32,18 -30,9 C-38,10 -38,-2 -30,-3 C-32,-12 -20,-14 -18,-4 Z', '#fff8ec', 3.4 / s) + '</g>';
}
const wagLines = (t) => L(`M300,${196 + 3 * sin(t, 4)} q8,-6 6,-16`, 3.5, '#b08060') + L(`M310,${214 + 3 * sin(t, 4)} q10,-4 10,-14`, 3.5, '#b08060');

function note(x, y, s = 1, col = '#7a8fe0') {
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="6" ry="4.5" fill="${col}" transform="rotate(-20)"/>${L('M5,-1 L5,-20 Q12,-16 14,-10', 3, col)}</g>`;
}
