/* 하루 체크 — 할 일 · 습관 체크 PWA
 * 모든 데이터는 이 기기의 localStorage에만 저장됩니다.
 */
(() => {
  'use strict';

  // ---------- icons ----------
  const PATHS = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    habits: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="m8 12 3 3 5-6"/>',
    stats: '<path d="M5 20v-8M12 20V5M19 20v-11"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="m6 12 4 4 8-8"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    flame: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 1 1 2 2 3 2 0-2-1-4 0-6z"/>',
    drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
    run: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    book: '<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
    moon: '<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    leaf: '<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15"/><path d="M5 19 14 10"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  };
  const icon = (name, size = 24, sw = 2) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name] || ''}</svg>`;

  const HABIT_ICONS = ['drop', 'run', 'book', 'moon', 'heart', 'star', 'leaf', 'music', 'sun'];
  const COLORS = {
    blue: ['#7CC4FF', '#2563EB'],
    green: ['#5EE29A', '#16A34A'],
    orange: ['#FFB86B', '#EA580C'],
    pink: ['#FF9AD5', '#DB2777'],
    purple: ['#8B8BFF', '#4F46E5'],
    teal: ['#6EE7DF', '#0D9488'],
  };
  const CATS = ['업무', '개인', '건강', '공부', '기타'];
  const DAYS = ['일', '월', '화', '수', '목', '금', '토'];

  // ---------- dates ----------
  const pad = (n) => String(n).padStart(2, '0');
  const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const today = () => keyOf(new Date());
  const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const prettyDate = (d) => `${d.getMonth() + 1}월 ${d.getDate()}일 ${DAYS[d.getDay()]}요일`;
  const shortDate = (k) => { const d = parseKey(k); return `${d.getMonth() + 1}/${d.getDate()}`; };
  const prettyTime = (t) => {
    if (!t) return '';
    const [h, m] = t.split(':').map(Number);
    return `${h < 12 ? '오전' : '오후'} ${((h + 11) % 12) + 1}:${pad(m)}`;
  };

  // ---------- state ----------
  const STORE = 'harucheck.v1';
  const uid = () => Math.random().toString(36).slice(2, 10);

  const VERSION = 2;
  // A fresh start has no history: no tasks, no habits, nothing marked done.
  function seed() {
    return {
      v: VERSION,
      texts: { appName: '하루 체크', homeTitle: '오늘 할 일', habitTitle: '나의 습관' },
      tasks: [],
      habits: [],
    };
  }

  // Suggestions shown on an empty habits screen (one tap adds, starting today with no history).
  const SUGGESTED = [
    { name: '물 마시기', icon: 'drop', color: 'blue' },
    { name: '운동 30분', icon: 'run', color: 'green' },
    { name: '독서', icon: 'book', color: 'orange' },
    { name: '명상', icon: 'moon', color: 'pink' },
  ];

  // Version 1 (first release, 2026-12-01) filled in fake sample history on first launch:
  // habit check-ins on the days before install and two tasks pre-marked done.
  // Remove only that fake data and keep everything the person entered.
  const V1_RELEASE = '2026-12-01';
  const V1_DONE_SAMPLES = ['아침 스트레칭', '팀 회의 준비'];
  function migrate(s) {
    if ((s.v || 1) >= VERSION) return s;
    (s.habits || []).forEach((h) => {
      h.log = h.log || {};
      Object.keys(h.log).forEach((k) => { if (k < V1_RELEASE) delete h.log[k]; });
      if (!h.createdOn) h.createdOn = V1_RELEASE;
    });
    (s.tasks || []).forEach((t) => {
      // sample tasks were stored as done without a doneOn date; a real check always sets doneOn
      if (t.done && !t.doneOn && V1_DONE_SAMPLES.includes(t.title)) t.done = false;
    });
    s.v = VERSION;
    return s;
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORE);
      if (raw) {
        const s = migrate(JSON.parse(raw));
        const base = seed();
        return { v: VERSION, texts: { ...base.texts, ...(s.texts || {}) }, tasks: s.tasks || [], habits: s.habits || [] };
      }
    } catch (_) { /* fall through */ }
    return seed();
  }
  let state = load();
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (_) { /* storage blocked */ } };

  // ---------- helpers ----------
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, root = document) => root.querySelector(sel);
  const darken = (hex, f) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - f)).toString(16).padStart(2, '0')).join('');
  // gradient fill + colored shadow + darker solid edge (the "thickness" of 3D buttons)
  const grad = (c) => { const [a, b] = COLORS[c] || COLORS.purple; return `background:linear-gradient(180deg,${a},${b});--sh:${b}88;--edge:${darken(b, 0.3)}`; };
  const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- finger-follow 3D tilt ----------
  const MAX_TILT = 12;
  function bindTilt(root) {
    if (reduceMotion) return;
    root.querySelectorAll('.tilt').forEach((el) => {
      let down = false;
      const move = (e) => {
        const r = el.getBoundingClientRect();
        const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) - 0.5;
        const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) - 0.5;
        el.classList.add('tilting');
        el.style.transform = `perspective(700px) rotateX(${(-y * MAX_TILT).toFixed(2)}deg) rotateY(${(x * MAX_TILT).toFixed(2)}deg) scale3d(1.03,1.03,1.03)`;
        el.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(0)}%`);
        el.style.setProperty('--gy', `${((y + 0.5) * 100).toFixed(0)}%`);
      };
      const end = () => { down = false; el.classList.remove('tilting'); el.style.transform = ''; };
      el.addEventListener('pointerdown', (e) => { down = true; move(e); });
      el.addEventListener('pointermove', (e) => { if (down || e.pointerType === 'mouse') move(e); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => el.addEventListener(t, end));
    });
  }

  function streak(h) {
    let d = new Date();
    if (!h.log[keyOf(d)]) d = addDays(d, -1);
    let n = 0;
    while (h.log[keyOf(d)]) { n++; d = addDays(d, -1); }
    return n;
  }

  // Last 7 days of habit check-ins, counting only days on which each habit already existed.
  const since = (h) => h.createdOn || Object.keys(h.log).sort()[0] || today();
  function habitWeek() {
    let hit = 0, total = 0;
    for (let i = 0; i < 7; i++) {
      const dk = keyOf(addDays(new Date(), -i));
      state.habits.forEach((h) => { if (dk >= since(h)) { total++; if (h.log[dk]) hit++; } });
    }
    return { hit, total };
  }

  let toastTimer;
  function toast(msg, undo) {
    const el = $('#toast');
    el.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button">되돌리기</button>' : ''}`;
    el.hidden = false;
    if (undo) el.querySelector('button').onclick = () => { undo(); el.hidden = true; };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3500);
  }

  // ---------- views ----------
  let tab = (location.hash || '#home').slice(1);
  if (!['home', 'habits', 'stats'].includes(tab)) tab = 'home';
  let lastPct = 0;

  // animate = true when a screen opens (cards fly in); false for in-place updates like a check
  function render(animate = false) {
    document.title = state.texts.appName;
    document.querySelectorAll('.tab').forEach((b) => {
      b.classList.toggle('on', b.dataset.tab === tab);
      b.innerHTML = icon(b.dataset.tab, 22, 2.2);
    });
    const v = $('#view');
    v.innerHTML = tab === 'home' ? homeView() : tab === 'habits' ? habitsView() : statsView();
    if (animate && !reduceMotion) {
      v.querySelectorAll('.ring-stage, .tilt').forEach((el, i) => { el.classList.add('enter'); el.style.setProperty('--i', i); });
      v.querySelectorAll('.pillar').forEach((el, j) => { el.classList.add('grow'); el.style.setProperty('--j', j); });
    }
    bindTilt(v);
    if (tab === 'home') requestAnimationFrame(() => requestAnimationFrame(() => {
      v.querySelectorAll('.ring-layer .bar').forEach((bar) => { bar.style.strokeDashoffset = bar.dataset.offset; });
    }));
  }

  function homeView() {
    const k = today();
    const list = state.tasks
      .filter((t) => t.date === k || (t.date < k && !t.done))
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.time || '99').localeCompare(b.time || '99')));
    const done = list.filter((t) => t.done).length;
    const pct = list.length ? Math.round((done / list.length) * 100) : 0;
    // 3D donut: a stack of identical rings pushed back in depth; the top one is the colored face
    const C = 2 * Math.PI * 100;
    const from = C * (1 - lastPct / 100), to = C * (1 - pct / 100);
    lastPct = pct;
    const LAYERS = 12;
    let layers = '';
    for (let i = LAYERS - 1; i >= 0; i--) {
      const top = i === 0;
      layers += `<svg class="ring-layer" viewBox="0 0 240 240" style="transform:translateZ(${(-i * 1.5).toFixed(1)}px)">
        <circle cx="120" cy="120" r="100" fill="none" stroke="${top ? '#E3E5F2' : '#C9CCE0'}" stroke-width="30"/>
        <circle class="bar" cx="120" cy="120" r="100" fill="none" stroke="${top ? 'url(#rg)' : '#3A33B5'}" stroke-width="30" stroke-linecap="round"
          transform="rotate(-90 120 120)" stroke-dasharray="${C}" stroke-dashoffset="${from}" data-offset="${to}" ${pct === 0 ? 'stroke-opacity="0"' : ''}/>
      </svg>`;
    }
    const items = list.map((t) => `
      <div class="task card tilt ${t.done ? 'done' : ''}">
        <button class="check ${t.done ? 'on' : ''}" data-act="toggle-task" data-id="${t.id}" aria-label="${t.done ? '완료 취소' : '완료'}">${t.done ? icon('check', 16, 3) : ''}</button>
        <button class="body" data-act="edit-task" data-id="${t.id}">
          <div class="title">${esc(t.title)}</div>
          <div class="meta">
            ${t.date < k ? `<span class="overdue">${shortDate(t.date)} 미완료</span>` : ''}
            ${t.time ? `<span>${prettyTime(t.time)}</span>` : ''}
            ${t.cat ? `<span class="tag">${esc(t.cat)}</span>` : ''}
          </div>
        </button>
        <span class="pen">${icon('pen', 16)}</span>
      </div>`).join('');
    return `
      <header class="header">
        <div>
          <div class="small">${prettyDate(new Date())} · <span class="editable" data-act="settings" data-focus="appName">${esc(state.texts.appName)}</span></div>
          <h1 class="editable" data-act="settings" data-focus="homeTitle">${esc(state.texts.homeTitle)}</h1>
        </div>
        <div class="actions">
          <button class="clay-btn light" data-act="settings" aria-label="설정">${icon('gear', 20)}</button>
          <button class="clay-btn" data-act="add-task" aria-label="할 일 추가">${icon('plus', 22, 2.5)}</button>
        </div>
      </header>
      <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#A3A3FF"/><stop offset="1" stop-color="#4F46E5"/></linearGradient></defs></svg>
      <div class="ring-stage" role="img" aria-label="진행률 ${pct}%">
        <div class="ring-shadow"></div>
        <div class="ring-float"><div class="ring3d">${layers}</div></div>
        <div class="ring-label"><div class="pct">${pct}%</div><div class="cnt">${list.length}개 중 ${done}개 완료</div></div>
      </div>
      <section class="tasks">${items || '<div class="empty">아직 할 일이 없어요.<br>오른쪽 위 + 버튼으로 첫 할 일을 추가해 보세요.</div>'}</section>
      ${list.length ? '<p class="hint">글씨를 누르면 내용을 고칠 수 있어요</p>' : ''}`;
  }

  function habitsView() {
    const k = today();
    const left = state.habits.filter((h) => !h.log[k]).length;
    const tiles = state.habits.map((h) => {
      const on = !!h.log[k];
      return `
        <div class="tile card tilt">
          <div class="top">
            <button class="badge press" style="${grad(h.color)}" data-act="edit-habit" data-id="${h.id}" aria-label="${esc(h.name)} 수정">${icon(h.icon, 26, 2.2)}</button>
            <button class="check ${on ? 'on' : ''}" data-act="toggle-habit" data-id="${h.id}" aria-label="${on ? '오늘 체크 취소' : '오늘 체크'}">${on ? icon('check', 14, 3) : ''}</button>
          </div>
          <button class="label" data-act="edit-habit" data-id="${h.id}" style="text-align:left">
            <div class="name">${esc(h.name)}</div>
            <div class="streak">${streak(h)}일 연속</div>
          </button>
        </div>`;
    }).join('');
    const { hit, total } = habitWeek();
    const rate = total ? Math.round((hit / total) * 100) : 0;
    const suggestions = state.habits.length ? '' : `
      <p class="suggest-title">이런 습관은 어때요? 누르면 바로 추가돼요</p>
      <div class="chips suggest">${SUGGESTED.map((h, i) => `<button class="chip" data-act="add-suggested" data-i="${i}">${esc(h.name)}</button>`).join('')}</div>`;
    return `
      <header class="header">
        <div>
          <div class="small">${state.habits.length ? (left ? `오늘 ${left}개 남았어요` : '오늘 모두 완료! 🎉') : '습관을 추가해 보세요'}</div>
          <h1 class="editable" data-act="settings" data-focus="habitTitle">${esc(state.texts.habitTitle)}</h1>
        </div>
        <button class="clay-btn" data-act="add-habit" aria-label="습관 추가">${icon('plus', 22, 2.5)}</button>
      </header>
      <section class="grid">
        ${tiles}
        <button class="tile add" data-act="add-habit">${icon('plus', 22)}<span>새 습관</span></button>
      </section>
      ${suggestions}
      ${state.habits.length ? `
      <div class="banner tilt">
        <div class="ico">${icon('flame', 24, 2.2)}</div>
        <div><b>최근 7일 ${rate}% 달성</b><span>습관 이름이나 아이콘을 누르면 고칠 수 있어요</span></div>
      </div>` : ''}`;
  }

  function statsView() {
    const now = new Date();
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = addDays(now, -i);
      const dk = keyOf(d);
      const tasksDone = state.tasks.filter((t) => t.done && (t.doneOn || t.date) === dk).length;
      const habitsDone = state.habits.filter((h) => h.log[dk]).length;
      days.push({ key: dk, label: DAYS[d.getDay()], v: tasksDone + habitsDone, today: i === 0 });
    }
    const max = Math.max(1, ...days.map((d) => d.v));
    const sum = days.reduce((a, d) => a + d.v, 0);
    // average only over days since the person started using the app (within the 7-day window)
    const firstUse = [...state.habits.map(since), ...state.tasks.map((t) => t.date)].sort()[0] || today();
    const activeDays = Math.max(1, days.filter((d) => d.key >= firstUse).length);
    const avg = (sum / activeDays).toFixed(1);
    const startK = keyOf(addDays(now, -6));
    const range = state.tasks.filter((t) => t.date >= startK && t.date <= today());
    const tDone = range.filter((t) => t.done).length;
    const hw = habitWeek();
    const denom = range.length + hw.total;
    const rate = denom ? Math.round(((tDone + hw.hit) / denom) * 100) : 0;
    const best = state.habits.reduce((m, h) => Math.max(m, streak(h)), 0);
    return `
      <header class="header">
        <div><div class="small">최근 7일</div><h1>${rate}% 달성</h1></div>
      </header>
      <section class="chart card tilt">
        <div class="head"><b>하루 완료 개수</b><span>평균 ${avg}개</span></div>
        <div class="bars">
          ${days.map((d) => `<div class="col ${d.today ? 'today' : ''}"><span class="v">${d.v}</span><div class="pillar" style="height:${Math.round(28 + (d.v / max) * 132)}px"></div><span class="d">${d.label}</span></div>`).join('')}
        </div>
      </section>
      <section class="stat-tiles">
        <div class="stat card tilt"><div class="badge" style="${grad('orange')}">${icon('flame', 18, 2.4)}</div><div class="l">최장 연속</div><div class="n">${best}일</div></div>
        <div class="stat card tilt"><div class="badge" style="${grad('green')}">${icon('check', 18, 2.6)}</div><div class="l">완료한 일</div><div class="n">${tDone}개</div></div>
      </section>`;
  }

  // ---------- bottom sheet ----------
  const sheet = $('#sheet');
  function openSheet(html, onMount) {
    $('#sheet-body').innerHTML = html;
    sheet.hidden = false;
    document.body.style.overflow = 'hidden';
    onMount && onMount($('#sheet-body'));
  }
  function closeSheet() { sheet.hidden = true; document.body.style.overflow = ''; }
  sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) closeSheet(); });

  function chipGroup(root, name, onPick) {
    root.querySelectorAll(`[data-group="${name}"]`).forEach((b) => b.addEventListener('click', () => {
      root.querySelectorAll(`[data-group="${name}"]`).forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      onPick && onPick(b.dataset.val);
    }));
  }

  function taskSheet(id) {
    const t = state.tasks.find((x) => x.id === id);
    const k = today(), tmr = keyOf(addDays(new Date(), 1));
    const date = t ? t.date : k;
    const when = date === k ? 'today' : date === tmr ? 'tomorrow' : 'pick';
    const cat = t ? t.cat : '업무';
    const customCat = cat && !CATS.includes(cat) ? cat : '';
    openSheet(`
      <h2>${t ? '할 일 수정' : '새 할 일'}</h2>
      <div class="field"><label for="f-title">내용</label>
        <input id="f-title" class="input" maxlength="60" placeholder="무엇을 할까요?" value="${esc(t ? t.title : '')}" enterkeyhint="done" /></div>
      <div class="field"><label>언제</label>
        <div class="chips">
          <button class="chip ${when === 'today' ? 'on' : ''}" data-group="when" data-val="today">오늘</button>
          <button class="chip ${when === 'tomorrow' ? 'on' : ''}" data-group="when" data-val="tomorrow">내일</button>
          <button class="chip ${when === 'pick' ? 'on' : ''}" data-group="when" data-val="pick">날짜 선택</button>
        </div>
        <input id="f-date" class="input" type="date" value="${date}" style="margin-top:12px;${when === 'pick' ? '' : 'display:none'}" /></div>
      <div class="field"><label for="f-time">몇 시 <span style="font-weight:500;color:var(--sub)">(선택)</span></label>
        <input id="f-time" class="input" type="time" value="${t?.time || ''}" /></div>
      <div class="field"><label>분류</label>
        <div class="chips">
          ${CATS.map((c) => `<button class="chip ${c === cat ? 'on' : ''}" data-group="cat" data-val="${c}">${c}</button>`).join('')}
          <button class="chip ${customCat ? 'on' : ''}" data-group="cat" data-val="__custom">직접 입력</button>
        </div>
        <input id="f-cat" class="input" maxlength="10" placeholder="분류 이름" value="${esc(customCat)}" style="margin-top:12px;${customCat ? '' : 'display:none'}" /></div>
      <div class="btn-row">
        ${t ? '<button class="btn ghost" id="f-del">삭제</button>' : ''}
        <button class="btn" id="f-save">${t ? '저장' : '추가하기'}</button>
      </div>`, (root) => {
      let whenVal = when, catVal = customCat ? '__custom' : cat;
      chipGroup(root, 'when', (v) => { whenVal = v; $('#f-date').style.display = v === 'pick' ? '' : 'none'; });
      chipGroup(root, 'cat', (v) => { catVal = v; $('#f-cat').style.display = v === '__custom' ? '' : 'none'; if (v === '__custom') $('#f-cat').focus(); });
      const title = $('#f-title');
      if (!t) setTimeout(() => title.focus(), 250);
      title.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#f-save').click(); });
      $('#f-save').onclick = () => {
        const text = title.value.trim();
        if (!text) { title.focus(); title.placeholder = '내용을 입력해 주세요'; return; }
        const d = whenVal === 'today' ? k : whenVal === 'tomorrow' ? tmr : ($('#f-date').value || k);
        const c = catVal === '__custom' ? $('#f-cat').value.trim() : catVal;
        const data = { title: text, date: d, time: $('#f-time').value, cat: c };
        if (t) Object.assign(t, data); else state.tasks.push({ id: uid(), done: false, ...data });
        save(); closeSheet(); render();
        toast(t ? '수정했어요' : (d === k ? '할 일을 추가했어요' : `${shortDate(d)}에 추가했어요`));
      };
      if (t) $('#f-del').onclick = () => {
        const idx = state.tasks.indexOf(t);
        state.tasks.splice(idx, 1); save(); closeSheet(); render();
        toast('삭제했어요', () => { state.tasks.splice(idx, 0, t); save(); render(); });
      };
    });
  }

  function habitSheet(id) {
    const h = state.habits.find((x) => x.id === id);
    let ic = h ? h.icon : 'star', col = h ? h.color : 'purple';
    openSheet(`
      <h2>${h ? '습관 수정' : '새 습관'}</h2>
      <div class="field"><label for="f-name">이름</label>
        <input id="f-name" class="input" maxlength="20" placeholder="예: 물 마시기" value="${esc(h ? h.name : '')}" enterkeyhint="done" /></div>
      <div class="field"><label>아이콘</label>
        <div class="chips">${HABIT_ICONS.map((n) => `<button class="iconpick ${n === ic ? 'on' : ''}" data-group="icon" data-val="${n}" aria-label="${n}">${icon(n, 22)}</button>`).join('')}</div></div>
      <div class="field"><label>색상</label>
        <div class="chips">${Object.keys(COLORS).map((c) => `<button class="swatch ${c === col ? 'on' : ''}" style="${grad(c)}" data-group="color" data-val="${c}" aria-label="${c}"></button>`).join('')}</div></div>
      <div class="btn-row">
        ${h ? '<button class="btn ghost" id="f-del">삭제</button>' : ''}
        <button class="btn" id="f-save">${h ? '저장' : '추가하기'}</button>
      </div>`, (root) => {
      chipGroup(root, 'icon', (v) => { ic = v; });
      chipGroup(root, 'color', (v) => { col = v; });
      const name = $('#f-name');
      if (!h) setTimeout(() => name.focus(), 250);
      name.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#f-save').click(); });
      $('#f-save').onclick = () => {
        const text = name.value.trim();
        if (!text) { name.focus(); name.placeholder = '이름을 입력해 주세요'; return; }
        if (h) Object.assign(h, { name: text, icon: ic, color: col });
        else state.habits.push({ id: uid(), name: text, icon: ic, color: col, log: {}, createdOn: today() });
        save(); closeSheet(); render(); toast(h ? '수정했어요' : '습관을 추가했어요');
      };
      if (h) $('#f-del').onclick = () => {
        const idx = state.habits.indexOf(h);
        state.habits.splice(idx, 1); save(); closeSheet(); render();
        toast('삭제했어요', () => { state.habits.splice(idx, 0, h); save(); render(); });
      };
    });
  }

  function settingsSheet(focus) {
    const T = state.texts;
    openSheet(`
      <h2>글씨 바꾸기</h2>
      <div class="field"><label for="s-appName">앱 이름</label>
        <input id="s-appName" class="input" maxlength="20" value="${esc(T.appName)}" /></div>
      <div class="field"><label for="s-homeTitle">홈 화면 제목</label>
        <input id="s-homeTitle" class="input" maxlength="20" value="${esc(T.homeTitle)}" /></div>
      <div class="field"><label for="s-habitTitle">습관 화면 제목</label>
        <input id="s-habitTitle" class="input" maxlength="20" value="${esc(T.habitTitle)}" />
        <p class="small-note">할 일과 습관 이름은 각 항목을 눌러서 고칠 수 있어요.</p></div>
      <div class="btn-row">
        <button class="btn plain" id="s-cancel">닫기</button>
        <button class="btn" id="s-save">저장</button>
      </div>
      <button class="danger-link" id="s-reset">모든 데이터 지우고 처음 상태로</button>`, () => {
      if (focus) setTimeout(() => { const el = $('#s-' + focus); el.focus(); el.select(); }, 250);
      $('#s-cancel').onclick = closeSheet;
      $('#s-save').onclick = () => {
        const base = seed().texts;
        for (const key of ['appName', 'homeTitle', 'habitTitle']) T[key] = $('#s-' + key).value.trim() || base[key];
        save(); closeSheet(); render(); toast('저장했어요');
      };
      $('#s-reset').onclick = () => {
        if (!confirm('할 일, 습관, 글씨 설정이 모두 지워집니다. 계속할까요?')) return;
        state = seed(); save(); closeSheet(); render(); toast('처음 상태로 돌렸어요');
      };
    });
  }

  // ---------- events ----------
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el || el.closest('#sheet')) return;
    const id = el.dataset.id;
    switch (el.dataset.act) {
      case 'toggle-task': {
        const t = state.tasks.find((x) => x.id === id);
        t.done = !t.done; t.doneOn = t.done ? today() : undefined;
        save(); render(); break;
      }
      case 'toggle-habit': {
        const h = state.habits.find((x) => x.id === id);
        const k = today();
        if (h.log[k]) delete h.log[k]; else h.log[k] = true;
        save(); render(); break;
      }
      case 'edit-task': taskSheet(id); break;
      case 'add-task': taskSheet(); break;
      case 'edit-habit': habitSheet(id); break;
      case 'add-habit': habitSheet(); break;
      case 'add-suggested': {
        const sg = SUGGESTED[Number(el.dataset.i)];
        state.habits.push({ id: uid(), ...sg, log: {}, createdOn: today() });
        save(); render(); toast(`'${sg.name}' 습관을 추가했어요`); break;
      }
      case 'settings': settingsSheet(el.dataset.focus); break;
    }
  });

  document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => {
    tab = b.dataset.tab;
    history.replaceState(null, '', '#' + tab);
    render(true);
    window.scrollTo(0, 0);
  }));

  // re-render when the day changes while the app stays open
  let lastDay = today();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && today() !== lastDay) { lastDay = today(); render(); }
  });

  render(true);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
