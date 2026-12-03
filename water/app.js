/* 띠아네 물마시기 — 원터치 수분 기록 PWA */
(function () {
  'use strict';

  var KEY = 'ddianeWater.v1';
  var DEFAULT_GOAL = 1500;
  var DEFAULT_KCAL = 1800;
  /* 저장 데이터 판 — 올릴 때마다 load()에서 필요한 이전 값만 새 기본값으로 옮긴다 */
  var MIG = 2;

  /* 빠른 버튼 3종 — 용량은 설정에서 바꿀 수 있고 state.presets 에 저장된다 */
  var PRESETS = [
    { id: 'cup',     emoji: '🥤', label: '한 컵',  ml: 150 },
    { id: 'glass',   emoji: '💧', label: '한 잔',  ml: 200 },
    { id: 'tumbler', emoji: '🫗', label: '텀블러', ml: 500 }
  ];

  /* ───────── 상태 ───────── */
  var state = load();
  var lastAction = null;      // {kind:'add'|'del', key, entry}
  var undoTimer = null;
  var toastTimer = null;
  var calCursor = startOfMonth(new Date());
  var selectedKey = todayKey();
  var lastToday = todayKey();

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      var o = raw ? JSON.parse(raw) : null;
      if (!o || typeof o !== 'object') o = {};
      var presets = readPresets(o.presets);
      var from = Number(o.mig) || 1;

      /* v2: '한 컵' 기본값 120 → 150. 예전 기본값(120)을 그대로 쓰던 기기만 옮기고,
         다른 값으로 직접 바꾼 기기의 설정은 건드리지 않는다. 물 기록은 그대로 둔다. */
      if (from < 2 && presets.cup === 120) presets.cup = 150;

      var st = {
        goal: clampGoal(Number(o.goal) || DEFAULT_GOAL),
        days: (o.days && typeof o.days === 'object') ? o.days : {},
        supps: readSupps(o.supps),
        presets: presets,
        kcal: clampKcal(Number(o.kcal)),
        gem: (typeof o.gem === 'string') ? o.gem : '',
        autoai: !!o.autoai,
        mig: MIG
      };

      /* 옮긴 값은 바로 저장 — 나중에 120으로 되돌려도 다시 바뀌지 않게 */
      if (from < MIG) {
        try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e2) { /* 저장 실패는 무시 */ }
      }
      return st;
    } catch (e) {
      return { goal: DEFAULT_GOAL, days: {}, supps: defaultSupps(), presets: defaultPresets(), kcal: DEFAULT_KCAL, gem: '', autoai: false, mig: MIG };
    }
  }

  /* 빠른 버튼 용량(ml) — 저장값이 없거나 이상하면 코드 기본값을 쓴다 */
  function defaultPresets() {
    var m = {};
    PRESETS.forEach(function (p) { m[p.id] = p.ml; });
    return m;
  }
  function clampMl(n) {
    if (!n || isNaN(n)) return 0;
    return Math.min(1000, Math.max(10, Math.round(n / 10) * 10));
  }
  function readPresets(raw) {
    var out = defaultPresets();
    if (!raw || typeof raw !== 'object') return out;
    Object.keys(out).forEach(function (id) {
      var v = clampMl(Number(raw[id]));
      if (v) out[id] = v;
    });
    return out;
  }
  function mlOf(p) {
    var v = clampMl(Number(state.presets && state.presets[p.id]));
    return v || p.ml;
  }

  /* 영양제 목록 정리 — 저장된 값이 없을 때만 기본 9종을 넣는다(사용자가 다 지운 빈 목록은 유지) */
  function readSupps(raw) {
    if (!Array.isArray(raw)) return defaultSupps();
    var seen = {};
    var list = raw.filter(function (x) {
      return x && typeof x === 'object' && typeof x.name === 'string' && x.name.trim();
    }).map(function (x) {
      var id = String(x.id || newId());
      if (seen[id]) id = newId();
      seen[id] = 1;
      return {
        id: id,
        emoji: String(x.emoji || '💊'),
        name: String(x.name).trim().slice(0, 20),
        time: /^\d{1,2}:\d{2}$/.test(String(x.time || '')) ? padTime(x.time) : '',
        meal: String(x.meal || '').slice(0, 10)
      };
    });

    /* 이전 버전(시간대 없던 기본 목록)에서 쓰던 기록 승계 */
    var byName = {};
    defaultSupps().forEach(function (d) { byName[d.name] = d; });
    list.forEach(function (s) {
      if (!s.time && !s.meal && byName[s.name]) {
        var d = byName[s.name];
        s.time = d.time; s.meal = d.meal;
        if (d.emoji) s.emoji = d.emoji;
      }
    });

    /* 예전 기본 구성 그대로면 새 기본 목록(8종)으로 올림 */
    var names = list.map(function (s) { return s.name; }).sort().join('|');
    var oldSets = [
      ['락토핏 유산균', '바이텍스', '센트룸 우먼 더블업', '프로메가 오메가3'],
      ['락토핏 유산균', '바이텍스', '센트룸 우먼 더블업', '프로메가 오메가3', '비타민C 메가도스 3000'],
      ['락토핏 유산균', '바이텍스', '비타민C 3000 (1차)', '센트룸 우먼 더블업',
       '프로메가 오메가3', '비타민C 3000 (2차)', '비타민C 3000 (3차)']
    ];
    for (var i = 0; i < oldSets.length; i++) {
      if (list.length === oldSets[i].length && names === oldSets[i].slice().sort().join('|')) return defaultSupps();
    }

    /* 마그네슘(21:00) 신규 — 예전 기본 8종을 그대로 쓰던 기기에는 마그네슘만 덧붙인다.
       목록을 직접 고친 기기는 건드리지 않고 ‘＋ 영양제 추가’로 넣게 둔다.
       복용 기록(state.days[날짜].s)은 영양제 id 로 남으므로 그대로 살아 있다. */
    var BASE8 = ['락토핏 유산균', '바이텍스 (1차)', '비타민C 3000 (1차)', '센트룸 우먼 더블업',
                 '프로메가 오메가3', '비타민C 3000 (2차)', '바이텍스 (2차)', '비타민C 3000 (3차)'];
    if (names === BASE8.slice().sort().join('|')) {
      defaultSupps().forEach(function (d) {
        if (d.id === 's_mag') list.push({ id: d.id, emoji: d.emoji, name: d.name, time: d.time, meal: d.meal });
      });
    }
    return list;
  }

  function padTime(t) {
    var p = String(t).replace('.', ':').split(':');
    var h = Math.max(0, Math.min(23, Number(p[0]) || 0));
    var m = Math.max(0, Math.min(59, Number(p[1]) || 0));
    return pad(h) + ':' + pad(m);
  }
  /* 카드 옆 시간 태그: '08:30 공복' / 시간이 없으면 '아침 식후' */
  function suppTag(sp) {
    if (sp.time && sp.meal) return sp.time + ' ' + sp.meal;
    if (sp.time) return sp.time;
    return sp.meal || '';
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { /* 저장 공간이 가득 찬 경우 조용히 넘어감 */ }
  }

  function clampGoal(n) {
    if (!n || isNaN(n)) return DEFAULT_GOAL;
    return Math.min(3000, Math.max(1000, Math.round(n / 100) * 100));
  }

  /* ───────── 날짜 도우미 ───────── */
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayKey() { return ymd(new Date()); }
  function parseKey(k) {
    var p = String(k).split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }
  function startOfMonth(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
  function daysInMonth(d) { return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); }
  function fmtTime(t) {
    var d = new Date(t), h = d.getHours(), m = d.getMinutes();
    var ap = h < 12 ? '오전' : '오후';
    var hh = h % 12; if (hh === 0) hh = 12;
    return ap + ' ' + hh + ':' + pad(m);
  }
  function fmtNum(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* ───────── 날짜별 데이터 ───────── */
  function dayOf(key) {
    var d = state.days[key];
    if (!d) return null;
    if (Array.isArray(d)) { d = { g: state.goal, e: d }; state.days[key] = d; }  // 옛 형식 대비
    if (!Array.isArray(d.e)) d.e = [];
    if (!Array.isArray(d.m)) d.m = [];               // 식단 [{id,slot,name,kcal,c,p,f,t,img}]
    if (!d.s || typeof d.s !== 'object') d.s = {};   // 영양제 체크 { 영양제id: 먹은 시각 }
    if (!d.g) d.g = state.goal;
    return d;
  }
  function entriesOf(key) {
    var d = dayOf(key);
    return d ? d.e.slice().sort(function (a, b) { return a.t - b.t; }) : [];
  }
  function totalOf(key) {
    var d = dayOf(key);
    if (!d) return 0;
    return d.e.reduce(function (s, x) { return s + (Number(x.ml) || 0); }, 0);
  }
  function goalOf(key) {
    var d = dayOf(key);
    return (d && d.g) ? d.g : state.goal;
  }
  function pctOf(key) {
    var g = goalOf(key);
    if (!g) return 0;
    return Math.round(totalOf(key) / g * 100);
  }
  function isDone(key) { return pctOf(key) >= 100; }

  /* ───────── 오늘 렌더 ───────── */
  var el = {
    gauge: document.getElementById('gauge'),
    hint: document.getElementById('gaugeHint'),
    water: document.getElementById('water'),
    pctNum: document.getElementById('pctNum'),
    mlNow: document.getElementById('mlNow'),
    mlGoal: document.getElementById('mlGoal'),
    goalState: document.getElementById('goalState'),
    streakChip: document.getElementById('streakChip'),
    dropChip: document.getElementById('dropChip'),
    qgrid: document.getElementById('qgrid'),
    undoBar: document.getElementById('undoBar'),
    undoText: document.getElementById('undoText'),
    timeline: document.getElementById('timeline'),
    todayCount: document.getElementById('todayCount'),
    gaugeCard: document.getElementById('gaugeCard')
  };

  function buildQuickButtons() {
    el.qgrid.innerHTML = '';
    PRESETS.forEach(function (p) {
      var ml = mlOf(p);
      var b = document.createElement('button');
      b.className = 'qbtn' + (ml >= 250 ? ' big' : '');
      b.setAttribute('data-ml', ml);
      b.setAttribute('data-pid', p.id);
      b.setAttribute('aria-label', p.label + ' ' + ml + 'ml 기록');
      b.innerHTML = '<span class="qe">' + p.emoji + '</span>' +
        '<span class="qt"><span class="ql">' + p.label + '</span>' +
        '<span class="qm">' + ml + 'ml</span></span>';
      b.addEventListener('click', function () { addWater(ml, p.emoji, p.label); });
      el.qgrid.appendChild(b);
    });
  }

  function renderToday() {
    var k = todayKey();
    var list = entriesOf(k);
    var total = totalOf(k);
    var goal = goalOf(k);
    var pct = Math.round(total / goal * 100);

    el.water.style.height = Math.min(100, total / goal * 100) + '%';
    el.pctNum.textContent = pct;
    el.mlNow.textContent = fmtNum(total);
    el.mlGoal.textContent = fmtNum(goal);
    el.hint.hidden = total > 0;
    el.hint.textContent = '첫 잔을 톡 눌러 보세요';

    if (total >= goal) {
      el.goalState.textContent = '🎉 오늘 목표 달성! 물 만세';
      el.goalState.classList.add('done');
      el.gaugeCard.classList.add('doneflag');
    } else {
      var left = goal - total;
      el.goalState.textContent = '아직 ' + fmtNum(left) + 'ml 남았어요';
      el.goalState.classList.remove('done');
      el.gaugeCard.classList.remove('doneflag');
    }

    el.streakChip.textContent = '🔥 ' + currentStreak() + '일 연속';
    el.dropChip.textContent = '💧 ' + list.length + '잔';
    el.todayCount.textContent = list.length + '잔';

    renderSupps();
    renderMealMini();

    /* 타임라인 */
    el.timeline.innerHTML = '';
    if (!list.length) {
      el.timeline.innerHTML =
        '<div class="empty"><b>아직 마신 물이 없어요</b>' +
        '<span>위 버튼을 한 번만 톡 누르면<br>바로 기록돼요 💧</span></div>';
    } else {
      list.slice().reverse().forEach(function (e) {
        el.timeline.appendChild(rowFor(e, k));
      });
    }
    save();
  }

  function emojiFor(ml) {
    if (ml >= 500) return '🫗';
    if (ml >= 250) return '💧';
    if (ml >= 200) return '🥤';
    return '💦';
  }

  function rowFor(e, key) {
    var row = document.createElement('div');
    row.className = 'trow';
    var em = document.createElement('span');
    em.className = 'tem';
    em.textContent = e.em || emojiFor(e.ml);
    var mid = document.createElement('div');
    mid.className = 'tmid';
    var ml = document.createElement('span');
    ml.className = 'tml';
    ml.textContent = fmtNum(e.ml) + 'ml';
    var tm = document.createElement('span');
    tm.className = 'tmt';
    tm.textContent = fmtTime(e.t);
    var btn = document.createElement('button');
    btn.className = 'tdel';
    btn.setAttribute('aria-label', fmtTime(e.t) + ' ' + e.ml + 'ml 기록 삭제');
    btn.textContent = '✕';
    btn.addEventListener('click', function () { removeEntry(key, e.t); });
    mid.appendChild(ml); mid.appendChild(tm);
    row.appendChild(em); row.appendChild(mid); row.appendChild(btn);
    return row;
  }

  /* ───────── 추가 / 취소 ───────── */
  function addWater(ml, emoji, label) {
    var k = todayKey();
    var d = dayOf(k);
    if (!d) { d = { g: state.goal, e: [] }; state.days[k] = d; }
    var before = totalOf(k);
    var entry = { t: Date.now(), ml: ml, em: emoji || emojiFor(ml) };
    d.e.push(entry);
    lastAction = { kind: 'add', key: k, entry: entry };
    var after = before + ml;

    renderToday();
    showUndo(emoji + ' ' + label + ' ' + ml + 'ml 기록!');
    if (selectedKey === k) renderCal();

    if (before < d.g && after >= d.g) {
      celebrate();
      toast('🎉 오늘 목표 ' + fmtNum(d.g) + 'ml 달성!');
    } else if (before >= d.g) {
      /* 이미 달성한 뒤 더 마심 */
    } else {
      var left = d.g - after;
      if (left > 0 && left <= 300) toast('조금만 더! ' + fmtNum(left) + 'ml 남았어요');
    }
  }

  function removeEntry(key, t) {
    var d = dayOf(key);
    if (!d) return;
    var idx = -1;
    for (var i = 0; i < d.e.length; i++) { if (d.e[i].t === t) { idx = i; break; } }
    if (idx < 0) return;
    var entry = d.e.splice(idx, 1)[0];
    lastAction = { kind: 'del', key: key, entry: entry };
    renderToday();
    if (selectedKey === key) renderCal();
    showUndo('기록을 지웠어요');
  }

  function undo() {
    if (!lastAction) return;
    var a = lastAction;
    var d = dayOf(a.key);
    if (a.kind === 'add') {
      if (d) {
        for (var i = d.e.length - 1; i >= 0; i--) {
          if (d.e[i].t === a.entry.t) { d.e.splice(i, 1); break; }
        }
        if (!d.e.length) { /* 기록 없는 빈 날은 그대로 둠 */ }
      }
      toast('방금 기록을 취소했어요');
    } else {
      if (!d) { d = { g: state.goal, e: [] }; state.days[a.key] = d; }
      if (!d.e.some(function (x) { return x.t === a.entry.t; })) d.e.push(a.entry);
      toast('기록을 되살렸어요');
    }
    lastAction = null;
    hideUndo();
    renderToday();
    if (selectedKey === a.key) renderCal();
  }

  function showUndo(msg) {
    el.undoText.textContent = msg;
    el.undoBar.hidden = false;
    clearTimeout(undoTimer);
    undoTimer = setTimeout(hideUndo, 9000);
  }
  function hideUndo() {
    clearTimeout(undoTimer);
    el.undoBar.hidden = true;
  }

  function celebrate() {
    el.gaugeCard.classList.add('celebrate');
    setTimeout(function () { el.gaugeCard.classList.remove('celebrate'); }, 2200);
    /* 물방울 축하 */
    for (var i = 0; i < 10; i++) {
      (function (i) {
        var s = document.createElement('span');
        s.className = 'confetti';
        s.style.left = (8 + Math.random() * 84) + '%';
        s.style.background = i % 2 ? '#5FD3F3' : '#8FE4FA';
        s.style.animationDelay = (Math.random() * 0.35) + 's';
        s.style.width = s.style.height = (6 + Math.random() * 7) + 'px';
        el.gaugeCard.appendChild(s);
        setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 2100);
      })(i);
    }
  }

  /* ───────── 스트릭 ───────── */
  function currentStreak() {
    var d = new Date();
    var n = 0;
    if (!isDone(ymd(d))) d.setDate(d.getDate() - 1);   // 오늘 아직이면 어제부터
    var guard = 0;
    while (isDone(ymd(d)) && guard++ < 4000) {
      n++;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }

  function bestStreak() {
    var keys = Object.keys(state.days).filter(isDone).sort();
    if (!keys.length) return 0;
    var best = 1, run = 1;
    for (var i = 1; i < keys.length; i++) {
      var prev = parseKey(keys[i - 1]);
      prev.setDate(prev.getDate() + 1);
      if (ymd(prev) === keys[i]) { run++; } else { run = 1; }
      if (run > best) best = run;
    }
    return best;
  }

  /* ───────── 달력 ───────── */
  var cal = {
    title: document.getElementById('calTitle'),
    grid: document.getElementById('calGrid'),
    prev: document.getElementById('calPrev'),
    next: document.getElementById('calNext'),
    cur: document.getElementById('curStreak'),
    best: document.getElementById('bestStreak'),
    monthDone: document.getElementById('monthDone'),
    detail: document.getElementById('dayDetail')
  };

  function renderCal() {
    var y = calCursor.getFullYear(), m = calCursor.getMonth();
    cal.title.textContent = y + '년 ' + (m + 1) + '월';
    cal.grid.innerHTML = '';
    var first = new Date(y, m, 1).getDay();
    var total = daysInMonth(calCursor);
    var doneCount = 0;

    for (var i = 0; i < first; i++) {
      var b = document.createElement('div');
      b.className = 'cell blank';
      cal.grid.appendChild(b);
    }

    var tk = todayKey();
    for (var day = 1; day <= total; day++) {
      (function (day) {
        var key = y + '-' + pad(m + 1) + '-' + pad(day);
        var pct = pctOf(key);
        var has = totalOf(key) > 0;
        if (pct >= 100) doneCount++;
        var c = document.createElement('button');
        var lvl = !has ? 'l0' : (pct >= 100 ? 'l3' : (pct >= 50 ? 'l2' : 'l1'));
        c.className = 'cell ' + lvl + (key === tk ? ' today' : '') + (key === selectedKey ? ' sel' : '');
        c.innerHTML = '<span class="dnum">' + day + '</span>' + cellDots(key);
        var mt = mealTotalsOf(key);
        c.setAttribute('aria-label', (m + 1) + '월 ' + day + '일 ' + (has ? fmtNum(totalOf(key)) + 'ml, ' + pct + '%' : '물 기록 없음') +
          (state.supps.length ? ', 영양제 ' + suppTakenCount(key) + '/' + state.supps.length : '') +
          (mt.n ? ', 식단 ' + fmtNum(mt.kcal) + 'kcal' : ''));
        c.addEventListener('click', function () {
          selectedKey = key;
          renderCal();
          var card = document.getElementById('dayDetail');
          if (card && card.scrollIntoView) card.scrollIntoView({ block: 'nearest' });
        });
        cal.grid.appendChild(c);
      })(day);
    }

    cal.cur.textContent = currentStreak();
    cal.best.textContent = bestStreak();
    cal.monthDone.textContent = doneCount;
    renderDayDetail();
  }

  var DOW = ['일', '월', '화', '수', '목', '금', '토'];

  function renderDayDetail() {
    var key = selectedKey;
    var d = parseKey(key);
    var list = entriesOf(key);
    var tot = totalOf(key), goal = goalOf(key);
    var pct = Math.round(tot / goal * 100);
    var tk = todayKey();

    cal.detail.innerHTML = '';
    var head = document.createElement('div');
    head.className = 'dayhead';
    head.innerHTML = '<span class="dh">' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DOW[d.getDay()] + ')' +
      (key === tk ? ' · 오늘' : '') + '</span>' +
      '<span class="ds"><b>' + fmtNum(tot) + '</b> / ' + fmtNum(goal) + 'ml · ' + pct + '%</span>';
    cal.detail.appendChild(head);

    if (!list.length) {
      var e = document.createElement('div');
      e.className = 'empty';
      e.innerHTML = '<b>이 날은 물 기록이 없어요</b><span>물을 마신 날은 달력에<br>파란색으로 표시돼요</span>';
      cal.detail.appendChild(e);
    } else {
      var wrap = document.createElement('div');
      wrap.className = 'timeline';
      list.slice().reverse().forEach(function (en) {
        wrap.appendChild(rowFor(en, key));
      });
      cal.detail.appendChild(wrap);
    }

    /* 그날 먹은 식단 */
    cal.detail.appendChild(mealBlock(key));

    /* 그날 먹은 영양제 */
    cal.detail.appendChild(suppBlock(key));
  }

  function suppBlock(key) {
    var taken = suppTakenOf(key);
    var box = document.createElement('div');
    box.className = 'daysup';
    box.id = 'daySupp';

    var head = document.createElement('div');
    head.className = 'daysuphead';
    head.innerHTML = '<span>💊 영양제</span><b>' + suppTakenCount(key) + '/' + state.supps.length + '</b>';
    box.appendChild(head);

    var chips = document.createElement('div');
    chips.className = 'supchips';
    if (!state.supps.length) {
      var none = document.createElement('span');
      none.className = 'supchip';
      none.textContent = '등록된 영양제가 없어요';
      chips.appendChild(none);
    }
    state.supps.forEach(function (sp) {
      var t = taken[sp.id];
      var c = document.createElement('span');
      c.className = 'supchip' + (t ? ' on' : '');
      c.setAttribute('data-sup', sp.id);
      c.textContent = sp.emoji + ' ' + sp.name;
      if (t) {
        var ct = document.createElement('span');
        ct.className = 'ct';
        ct.textContent = fmtTime(t);
        c.appendChild(ct);
      }
      chips.appendChild(c);
    });
    box.appendChild(chips);
    return box;
  }

  cal.prev.addEventListener('click', function () {
    calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() - 1, 1);
    renderCal();
  });
  cal.next.addEventListener('click', function () {
    calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() + 1, 1);
    renderCal();
  });

  /* ───────── 탭 ───────── */
  var tbtns = document.querySelectorAll('.tbtn');

  function switchTab(name) {
    Array.prototype.forEach.call(tbtns, function (x) {
      var on = x.getAttribute('data-tab') === name;
      x.classList.toggle('on', on);
      x.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    document.getElementById('tab-today').classList.toggle('on', name === 'today');
    document.getElementById('tab-meal').classList.toggle('on', name === 'meal');
    document.getElementById('tab-cal').classList.toggle('on', name === 'cal');
    document.getElementById('scroll').scrollTop = 0;
    if (name === 'cal') { calCursor = startOfMonth(new Date()); selectedKey = todayKey(); renderCal(); }
    else if (name === 'meal') { renderMeal(); renderMealDay(); }
    else { renderToday(); }
  }

  Array.prototype.forEach.call(tbtns, function (b) {
    b.addEventListener('click', function () { switchTab(b.getAttribute('data-tab')); });
  });

  /* ───────── 시트 ───────── */
  function openSheet(id) {
    var s = document.getElementById(id);
    if (!s) return;
    s.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeSheet(id) {
    var s = document.getElementById(id);
    if (!s) return;
    s.hidden = true;
    document.body.style.overflow = '';
  }
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest ? ev.target.closest('[data-close]') : null;
    if (t) closeSheet(t.getAttribute('data-close'));
  });

  /* 목표 설정 */
  var setEl = {
    range: document.getElementById('goalRange'),
    big: document.getElementById('goalBig'),
    chips: document.getElementById('goalChips')
  };

  function openSettings() {
    setEl.range.value = state.goal;
    setEl.big.textContent = fmtNum(state.goal);
    syncGoalChips(state.goal);
    fillPresetInputs();
    var kg = document.getElementById('kcalGoalInput');
    if (kg) kg.value = state.kcal || DEFAULT_KCAL;
    syncKcalChips(state.kcal || DEFAULT_KCAL);
    var gk = document.getElementById('gemKeyInput');
    if (gk) gk.value = state.gem || '';
    var aa = document.getElementById('autoAi');
    if (aa) aa.checked = !!state.autoai;
    openSheet('sheetSet');
  }
  document.getElementById('btnSettings').addEventListener('click', openSettings);

  /* 빠른 버튼 용량 입력칸 — PRESETS 순서대로 채운다 */
  function presetInputOf(id) { return document.getElementById('pm-' + id); }
  function fillPresetInputs() {
    PRESETS.forEach(function (p) {
      var inp = presetInputOf(p.id);
      if (inp) inp.value = mlOf(p);
    });
  }

  function syncGoalChips(v) {
    Array.prototype.forEach.call(setEl.chips.children, function (b) {
      b.classList.toggle('on', Number(b.getAttribute('data-goal')) === Number(v));
    });
  }

  setEl.range.addEventListener('input', function () {
    setEl.big.textContent = fmtNum(Number(setEl.range.value));
    syncGoalChips(Number(setEl.range.value));
  });
  Array.prototype.forEach.call(setEl.chips.children, function (b) {
    b.addEventListener('click', function () {
      var v = Number(b.getAttribute('data-goal'));
      setEl.range.value = v;
      setEl.big.textContent = fmtNum(v);
      syncGoalChips(v);
    });
  });

  document.getElementById('btnGoalSave').addEventListener('click', function () {
    var v = clampGoal(Number(setEl.range.value));
    state.goal = v;
    var k = todayKey();
    var d = dayOf(k);
    if (d) d.g = v;

    /* 빠른 버튼 용량 저장 — 비었거나 이상한 값은 기본값으로 돌린다 */
    var next = {};
    var changed = false;
    PRESETS.forEach(function (p) {
      var inp = presetInputOf(p.id);
      var pm = clampMl(Number(inp && inp.value)) || p.ml;
      next[p.id] = pm;
      if (pm !== mlOf(p)) changed = true;
    });
    state.presets = next;

    /* 목표 칼로리 · Gemini 키 · 자동 분석 */
    var kgEl = document.getElementById('kcalGoalInput');
    state.kcal = clampKcal(Number(kgEl && kgEl.value));
    var gkEl = document.getElementById('gemKeyInput');
    state.gem = ((gkEl && gkEl.value) || '').replace(/\s+/g, '');
    var aaEl = document.getElementById('autoAi');
    state.autoai = !!(aaEl && aaEl.checked);

    save();
    if (changed) buildQuickButtons();
    renderMeal(); renderMealDay(); renderMealMini();
    renderToday();
    renderCal();
    closeSheet('sheetSet');
    toast(changed
      ? '하루 목표 ' + fmtNum(v) + 'ml · 버튼 용량을 바꿨어요'
      : '하루 목표를 ' + fmtNum(v) + 'ml로 정했어요');
  });

  document.getElementById('btnClearToday').addEventListener('click', function () {
    var k = todayKey();
    var d = dayOf(k);
    if (!d || !d.e.length) { toast('오늘은 지울 기록이 없어요'); return; }
    if (!window.confirm('오늘 기록 ' + d.e.length + '개를 모두 지울까요?')) return;
    d.e = [];
    lastAction = null;
    hideUndo();
    save();
    renderToday();
    renderCal();
    closeSheet('sheetSet');
    toast('오늘 기록을 모두 지웠어요');
  });

  /* 알림 안내 */
  var appUrl = location.origin + location.pathname.replace(/index\.html$/, '');
  document.getElementById('appUrl').textContent = appUrl;

  document.getElementById('btnAlarm').addEventListener('click', function () { openSheet('sheetAlarm'); });

  document.getElementById('btnCopyUrl').addEventListener('click', function () {
    var txt = appUrl;
    function done() { toast('주소를 복사했어요. 단축어에 붙여넣으세요'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, fallback);
    } else { fallback(); }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = txt;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        done();
      } catch (e) { toast('길게 눌러 주소를 복사해 주세요'); }
    }
  });

  /* ───────── 토스트 ───────── */
  var toastEl = document.getElementById('toast');
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    requestAnimationFrame(function () { toastEl.classList.add('show'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('show');
      setTimeout(function () { toastEl.hidden = true; }, 260);
    }, 2400);
  }

  document.getElementById('btnUndo').addEventListener('click', undo);

  /* ───────── 날짜가 바뀌면 ───────── */
  function refreshIfNewDay() {
    var k = todayKey();
    if (k !== lastToday) {
      lastToday = k;
      selectedKey = k;
      calCursor = startOfMonth(new Date());
      renderToday();
      renderCal();
    }
  }
  setInterval(refreshIfNewDay, 30000);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) refreshIfNewDay();
  });
  window.addEventListener('focus', refreshIfNewDay);

  /* ───────── 영양제 ───────── */
  var SUPP_EMOJIS = ['💊', '🦠', '🐟', '🌿', '🥛', '🍊', '☀️', '🌙', '🧴', '🫧'];

  function defaultSupps() {
    return [
      { id: 's_lacto',   emoji: '🦠', name: '락토핏 유산균',          time: '08:30', meal: '공복' },
      { id: 's_bitex',   emoji: '🌿', name: '바이텍스 (1차)',         time: '08:30', meal: '공복' },
      { id: 's_vitc1',   emoji: '🍋', name: '비타민C 3000 (1차)',      time: '',      meal: '아침 식후' },
      { id: 's_centrum', emoji: '💊', name: '센트룸 우먼 더블업',       time: '13:00', meal: '식후' },
      { id: 's_omega',   emoji: '🐟', name: '프로메가 오메가3',         time: '13:00', meal: '식후' },
      { id: 's_vitc2',   emoji: '🍋', name: '비타민C 3000 (2차)',      time: '13:00', meal: '식후' },
      { id: 's_bitex2',  emoji: '🌿', name: '바이텍스 (2차)',         time: '19:00', meal: '저녁' },
      { id: 's_vitc3',   emoji: '🍋', name: '비타민C 3000 (3차)',      time: '19:00', meal: '식후' },
      { id: 's_mag',     emoji: '🌙', name: '마그네슘',              time: '21:00', meal: '취침 전' }
    ];
  }
  function newId() { return 's_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function suppTakenOf(key) {
    var d = dayOf(key);
    return (d && d.s) ? d.s : {};
  }
  function suppTakenCount(key) {
    var taken = suppTakenOf(key), n = 0;
    state.supps.forEach(function (sp) { if (taken[sp.id]) n++; });
    return n;
  }

  var sup = {
    list: document.getElementById('suppList'),
    count: document.getElementById('suppCount'),
    addBtn: document.getElementById('btnSuppAdd'),
    title: document.getElementById('suppSheetTitle'),
    name: document.getElementById('suppName'),
    emojiBox: document.getElementById('suppEmoji'),
    saveBtn: document.getElementById('btnSuppSave'),
    delBtn: document.getElementById('btnSuppDelete'),
    timeEl: document.getElementById('suppTime'),
    mealBox: document.getElementById('suppMeal')
  };
  var suppDraft = { id: null, emoji: SUPP_EMOJIS[0], time: '', meal: '' };
  var MEAL_OPTS = ['공복', '식전', '식후', '취침 전'];

  function renderSupps() {
    var k = todayKey();
    var taken = suppTakenOf(k);
    sup.list.innerHTML = '';

    if (!state.supps.length) {
      var empty = document.createElement('div');
      empty.className = 'supempty';
      empty.textContent = '아래 ＋ 영양제 추가를 눌러 먹는 영양제를 등록해 보세요';
      sup.list.appendChild(empty);
    }

    /* 목록 순서 = 등록 순서(기본 9종은 시간대 순으로 넣어 둠) */
    state.supps.forEach(function (sp) {
      var t = taken[sp.id];
      var tag = suppTag(sp);
      var row = document.createElement('div');
      row.className = 'suprow';
      row.setAttribute('data-sup', sp.id);

      var main = document.createElement('button');
      main.type = 'button';
      main.className = 'supmain' + (t ? ' on' : '');
      main.setAttribute('aria-pressed', t ? 'true' : 'false');
      main.setAttribute('aria-label', sp.name + (tag ? ' (' + tag + ')' : '') +
        (t ? ', ' + fmtTime(t) + ' 복용 완료. 누르면 취소' : ', 먹었어요로 표시'));
      main.innerHTML =
        '<span class="semoji">' + sp.emoji + '</span>' +
        '<span class="stxt"><span class="sname">' + esc(sp.name) + '</span>' +
        '<span class="ssub">' +
          (tag ? '<span class="stag">' + esc(tag) + '</span>' : '') +
          '<span class="stime">' + (t ? fmtTime(t) + ' 먹었어요' : '아직 안 먹었어요') + '</span>' +
        '</span></span>' +
        '<span class="scheck">✓</span>';
      main.addEventListener('click', function () { toggleSupp(sp.id); });

      var ed = document.createElement('button');
      ed.type = 'button';
      ed.className = 'supedit';
      ed.setAttribute('aria-label', sp.name + ' 편집하기');
      ed.textContent = '✎';
      ed.addEventListener('click', function () { openSuppSheet(sp.id); });

      row.appendChild(main);
      row.appendChild(ed);
      sup.list.appendChild(row);
    });

    var n = suppTakenCount(k);
    sup.count.textContent = n + '/' + state.supps.length;
    sup.count.classList.toggle('alldone', state.supps.length > 0 && n === state.supps.length);
  }

  function toggleSupp(id) {
    var sp = null;
    for (var i = 0; i < state.supps.length; i++) { if (state.supps[i].id === id) { sp = state.supps[i]; break; } }
    if (!sp) return;

    var k = todayKey();
    var d = dayOf(k);
    if (!d) { d = { g: state.goal, e: [], s: {} }; state.days[k] = d; }
    if (!d.s) d.s = {};

    if (d.s[id]) {
      delete d.s[id];
      toast(sp.emoji + ' ' + sp.name + ' 체크를 풀었어요');
    } else {
      d.s[id] = Date.now();
      var n = suppTakenCount(k);
      if (state.supps.length > 0 && n === state.supps.length) toast('🎉 오늘 영양제 ' + n + '개 다 챙겼어요!');
      else toast(sp.emoji + ' ' + sp.name + ' ' + fmtTime(d.s[id]) + ' 완료!');
    }

    save();
    renderSupps();
    if (selectedKey === k) renderCal();
  }

  function openSuppSheet(id) {
    var sp = null;
    if (id) {
      for (var i = 0; i < state.supps.length; i++) { if (state.supps[i].id === id) { sp = state.supps[i]; break; } }
    }
    suppDraft = {
      id: sp ? sp.id : null,
      emoji: sp ? sp.emoji : SUPP_EMOJIS[0],
      time: sp ? (sp.time || '') : '',
      meal: sp ? (sp.meal || '') : ''
    };
    sup.title.textContent = sp ? '✎ 영양제 편집' : '💊 영양제 추가';
    sup.name.value = sp ? sp.name : '';
    sup.timeEl.value = suppDraft.time;
    sup.saveBtn.textContent = sp ? '저장하기' : '추가하기';
    sup.delBtn.hidden = !sp;
    buildEmojiChips(suppDraft.emoji);
    buildMealChips(suppDraft.meal);
    openSheet('sheetSupp');
    if (!sp) setTimeout(function () { try { sup.name.focus(); } catch (e) {} }, 320);
  }

  function buildMealChips(sel) {
    sup.mealBox.innerHTML = '';
    var opts = ['', '공복', '식전', '식후', '취침 전'];
    if (sel && opts.indexOf(sel) < 0) opts.push(sel);
    opts.forEach(function (m) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = m === sel ? 'on' : '';
      b.setAttribute('data-meal', m);
      b.textContent = m || '없음';
      b.addEventListener('click', function () {
        suppDraft.meal = m;
        Array.prototype.forEach.call(sup.mealBox.children, function (x) {
          x.classList.toggle('on', x === b);
        });
      });
      sup.mealBox.appendChild(b);
    });
  }

  function buildEmojiChips(sel) {
    sup.emojiBox.innerHTML = '';
    var list = SUPP_EMOJIS.slice();
    if (sel && list.indexOf(sel) < 0) list.unshift(sel);
    list.forEach(function (em) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = em === sel ? 'on' : '';
      b.setAttribute('data-emoji', em);
      b.setAttribute('aria-label', em + ' 아이콘');
      b.textContent = em;
      b.addEventListener('click', function () {
        suppDraft.emoji = em;
        Array.prototype.forEach.call(sup.emojiBox.children, function (x) {
          x.classList.toggle('on', x === b);
        });
      });
      sup.emojiBox.appendChild(b);
    });
  }

  sup.addBtn.addEventListener('click', function () { openSuppSheet(null); });

  sup.name.addEventListener('keydown', function (ev) {
    if (ev.key === 'Enter') { ev.preventDefault(); sup.saveBtn.click(); }
  });

  sup.saveBtn.addEventListener('click', function () {
    var name = (sup.name.value || '').replace(/\s+/g, ' ').trim();
    if (!name) { toast('영양제 이름을 적어 주세요'); sup.name.focus(); return; }
    name = name.slice(0, 20);
    var time = /^\d{1,2}:\d{2}$/.test(sup.timeEl.value || '') ? padTime(sup.timeEl.value) : '';
    var meal = suppDraft.meal || '';

    if (suppDraft.id) {
      for (var i = 0; i < state.supps.length; i++) {
        if (state.supps[i].id === suppDraft.id) {
          state.supps[i].name = name;
          state.supps[i].emoji = suppDraft.emoji;
          state.supps[i].time = time;
          state.supps[i].meal = meal;
          break;
        }
      }
      toast('영양제를 저장했어요');
    } else {
      var dup = state.supps.some(function (x) { return x.name === name; });
      if (dup) { toast('이미 목록에 있는 영양제에요'); return; }
      state.supps.push({ id: newId(), emoji: suppDraft.emoji, name: name, time: time, meal: meal });
      toast('영양제를 추가했어요');
    }

    save();
    closeSheet('sheetSupp');
    renderSupps();
    renderCal();
  });

  sup.delBtn.addEventListener('click', function () {
    var id = suppDraft.id;
    if (!id) return;
    var sp = null;
    for (var i = 0; i < state.supps.length; i++) { if (state.supps[i].id === id) { sp = state.supps[i]; break; } }
    if (!sp) return;
    if (!window.confirm('\'' + sp.name + '\' 영양제를 목록에서 지울까요?\n이 영양제의 복용 기록도 함께 지워져요.')) return;

    state.supps = state.supps.filter(function (x) { return x.id !== id; });
    Object.keys(state.days).forEach(function (k) {
      var d = state.days[k];
      if (d && d.s) delete d.s[id];
    });

    save();
    closeSheet('sheetSupp');
    renderSupps();
    renderCal();
    toast('영양제를 목록에서 지웠어요');
  });


  /* ═══════════════════════════════════════════════════════════
     🍽️ 식단 — 끼니 기록 + 사진 AI 칼로리(Gemini) + URL 연동
     2026-12-01 추가. 기존 물·영양제 데이터는 그대로 두고
     state.days[날짜].m 배열만 더 쓴다.
     ═══════════════════════════════════════════════════════════ */
  var SLOTS = [
    { id: 'breakfast', emoji: '🌅', name: '아침' },
    { id: 'lunch',     emoji: '☀️', name: '점심' },
    { id: 'dinner',    emoji: '🌙', name: '저녁' },
    { id: 'snack',     emoji: '🍪', name: '간식' }
  ];
  /* 말/URL에서 끼니를 찾을 때 쓰는 낱말 (한 글자 약어는 여기 넣지 않는다) */
  var SLOT_WORDS = [
    ['아침식사', 'breakfast'], ['아침', 'breakfast'], ['breakfast', 'breakfast'],
    ['점심식사', 'lunch'], ['점심', 'lunch'], ['lunch', 'lunch'],
    ['저녁식사', 'dinner'], ['저녁', 'dinner'], ['dinner', 'dinner'],
    ['간식', 'snack'], ['야식', 'snack'], ['snack', 'snack']
  ];
  var SLOT_CODES = { b: 'breakfast', 1: 'breakfast', l: 'lunch', 2: 'lunch', d: 'dinner', 3: 'dinner', s: 'snack', 4: 'snack' };
  /* 영양제 별칭 — 피클이 로마자로 보내도 찾도록 */
  var SUPP_ALIAS = {
    lactofit: '락토핏', lacto: '락토핏', 유산균: '락토핏',
    vitex: '바이텍스', bitex: '바이텍스',
    centrum: '센트룸',
    omega: '오메가', omega3: '오메가', 프로메가: '오메가',
    vitc: '비타민c', vitaminc: '비타민c', vitamin: '비타민c',
    magnesium: '마그네슘', mag: '마그네슘', mg: '마그네슘', 마그: '마그네슘'
  };
  var AI_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash'];
  var AI_PROMPT = [
    '너는 한국 음식 사진을 보고 영양소를 추정하는 도우미야.',
    '사진에 담긴 음식을 알아보고 사진에 보이는 양(1인분 기준)으로 추정해.',
    '여러 음식이면 "김치찌개 + 밥"처럼 짧게 이어 붙여.',
    '칼로리는 정수로. 탄단지는 소수 첫째 자리까지 써도 돼(예: 0.5). 모르면 한국 음식의 일반적인 값으로 합리적으로 추정해.',
    'comment는 한국어 한 줄, 30자 이내로 무엇을 보고 그렇게 봤는지 적어.'
  ].join('\n');
  var AI_SCHEMA = {
    type: 'OBJECT',
    properties: {
      name:    { type: 'STRING' },
      kcal:    { type: 'NUMBER' },
      carbs:   { type: 'NUMBER' },
      protein: { type: 'NUMBER' },
      fat:     { type: 'NUMBER' },
      comment: { type: 'STRING' }
    },
    required: ['name', 'kcal', 'carbs', 'protein', 'fat', 'comment']
  };

  /* ───────── 글(텍스트)로 먹은 음식 → 칼로리·탄단지 ───────── */
  var AI_TEXT_PROMPT = [
    '너는 한국 음식 영양소를 추정하는 도우미야.',
    '사용자가 먹은 음식을 글로 적었어. 적힌 음식과 양(수량·단위·반 공기 같은 표현)을 그대로 반영해 칼로리와 탄단지를 추정해.',
    '여러 음식이면 각각의 양을 따로 계산해 모두 합한 값을 내고, name에는 "현미밥 반 공기 + 삶은 달걀 2개"처럼 짧게 이어 붙여.',
    '칼로리는 정수로. 탄단지는 소수 첫째 자리까지 써도 돼(예: 0.5). 모르면 한국 음식의 일반적인 값으로 합리적으로 추정해.',
    'comment는 한국어 한 줄, 40자 이내로 무엇을 어떻게 계산했는지 적어.'
  ].join('\n');

  /* 내장 음식 사전 — [이름, 별칭(쉼표), 1인분 양(g), kcal, 탄수화물, 단백질, 지방]
     1인분 양(g)은 '100g' 처럼 무게로 적었을 때 환산하는 데 쓴다.
     값은 한국영양학회·식약처의 일반적인 1인분 기준을 반올림한 근사치다. */
  var FOOD_ROWS = [
    /* 밥·곡류 */
    ['쌀밥', '흰쌀밥,공기밥,밥', 200, 300, 65.4, 5.4, 0.6],
    ['현미밥', '현미 공기,현미', 200, 290, 61.5, 5.6, 1.6],
    ['잡곡밥', '잡곡 공기', 200, 300, 63.0, 6.0, 1.5],
    ['보리밥', '', 200, 280, 60.0, 6.0, 1.0],
    ['흰죽', '쌀죽', 300, 150, 32.0, 3.0, 0.3],
    ['전복죽', '', 300, 250, 45.0, 7.0, 4.0],
    ['야채죽', '채소죽', 300, 190, 38.0, 4.5, 2.0],
    ['김밥', '', 250, 430, 65.0, 12.0, 12.0],
    ['삼각김밥', '', 110, 190, 38.0, 4.0, 2.0],
    ['주먹밥', '', 100, 180, 36.0, 4.0, 2.0],
    ['볶음밥', '', 300, 550, 80.0, 14.0, 18.0],
    ['김치볶음밥', '', 300, 520, 75.0, 12.0, 17.0],
    ['비빔밥', '', 450, 600, 95.0, 18.0, 16.0],
    ['오므라이스', '오믈렛라이스', 400, 700, 90.0, 20.0, 25.0],
    ['카레라이스', '카레밥,카레', 400, 650, 95.0, 18.0, 22.0],
    ['짜장밥', '', 450, 700, 110.0, 18.0, 20.0],
    ['덮밥', '', 400, 650, 95.0, 22.0, 20.0],
    ['식빵', '흰빵,빵,토스트', 35, 95, 17.5, 3.0, 1.2],
    ['통밀식빵', '통밀빵', 35, 85, 15.0, 4.0, 1.0],
    ['베이글', '', 100, 270, 53.0, 10.0, 1.5],
    ['크루아상', '크로와상', 65, 230, 26.0, 5.0, 12.0],
    ['바게트', '', 50, 135, 27.0, 4.0, 0.7],
    ['모닝빵', '', 30, 90, 16.0, 2.5, 2.0],
    ['오트밀', '귀리', 40, 150, 27.0, 5.0, 3.0],
    ['시리얼', '콘플레이크', 40, 160, 32.0, 3.0, 2.0],
    ['그래놀라', '', 50, 220, 32.0, 5.0, 8.0],
    /* 면 */
    ['라면', '라면사리', 120, 500, 79.0, 10.0, 17.0],
    ['짬뽕', '', 700, 680, 95.0, 25.0, 20.0],
    ['우동', '', 600, 470, 80.0, 14.0, 8.0],
    ['잔치국수', '국수', 500, 400, 75.0, 12.0, 5.0],
    ['비빔국수', '', 400, 480, 80.0, 12.0, 8.0],
    ['파스타', '스파게티', 350, 600, 80.0, 20.0, 20.0],
    ['냉면', '물냉면', 550, 550, 100.0, 18.0, 6.0],
    ['비빔냉면', '', 450, 600, 105.0, 18.0, 8.0],
    ['막국수', '', 450, 480, 85.0, 14.0, 8.0],
    ['칼국수', '', 600, 480, 85.0, 15.0, 7.0],
    ['쫄면', '', 400, 520, 95.0, 12.0, 8.0],
    ['당면', '잡채면', 200, 380, 85.0, 1.0, 1.0],
    ['쌀국수', '베트남쌀국수', 600, 450, 70.0, 20.0, 8.0],
    ['메밀국수', '소바', 400, 380, 72.0, 14.0, 4.0],
    ['짜장면', '자장면', 650, 780, 120.0, 25.0, 22.0],
    ['짜파게티', '', 250, 610, 95.0, 13.0, 20.0],
    ['비빔면', '', 150, 430, 70.0, 9.0, 13.0],
    ['콩국수', '', 600, 520, 60.0, 25.0, 20.0],
    ['김치전', '', 150, 350, 45.0, 10.0, 14.0],
    ['계란말이', '', 100, 150, 3.0, 11.0, 11.0],
    ['어묵국', '오뎅국', 300, 90, 8.0, 7.0, 3.0],
    ['떡국떡', '', 100, 230, 50.0, 4.0, 0.5],
    /* 국·찌개 */
    ['김치찌개', '김치 찌개', 300, 200, 8.0, 15.0, 12.0],
    ['된장찌개', '된장 찌개', 300, 170, 12.0, 12.0, 8.0],
    ['순두부찌개', '순두부 찌개', 400, 280, 14.0, 20.0, 15.0],
    ['부대찌개', '부대 찌개', 400, 450, 25.0, 22.0, 28.0],
    ['청국장찌개', '청국장', 300, 200, 13.0, 14.0, 9.0],
    ['동태찌개', '동태 찌개', 400, 200, 10.0, 22.0, 8.0],
    ['미역국', '미역 국', 300, 90, 5.0, 6.0, 5.0],
    ['북엇국', '북어국', 300, 100, 4.0, 10.0, 3.0],
    ['콩나물국', '콩나물 국', 300, 40, 3.0, 3.0, 1.5],
    ['육개장', '', 400, 300, 15.0, 22.0, 16.0],
    ['갈비탕', '', 600, 450, 20.0, 30.0, 26.0],
    ['설렁탕', '', 600, 400, 10.0, 30.0, 25.0],
    ['곰탕', '', 600, 380, 8.0, 28.0, 24.0],
    ['삼계탕', '', 800, 800, 40.0, 70.0, 40.0],
    ['감자탕', '뼈다귀해장국', 500, 550, 30.0, 40.0, 30.0],
    ['닭곰탕', '', 500, 350, 12.0, 28.0, 20.0],
    ['추어탕', '', 400, 300, 15.0, 25.0, 14.0],
    ['해장국', '', 600, 400, 20.0, 28.0, 22.0],
    ['크림수프', '크림스프', 250, 180, 15.0, 5.0, 10.0],
    ['토마토수프', '토마토스프', 250, 120, 18.0, 3.0, 4.0],
    ['떡국', '', 500, 450, 75.0, 15.0, 8.0],
    ['만둣국', '만두국', 500, 430, 55.0, 20.0, 12.0],
    ['계란국', '계란탕', 300, 70, 3.0, 6.0, 4.0],
    /* 고기·생선·계란·두부 */
    ['삼겹살', '삼겹', 200, 660, 0.0, 33.0, 58.0],
    ['목살', '돼지목살', 200, 480, 0.0, 40.0, 34.0],
    ['소고기등심', '등심,소고기', 200, 500, 0.0, 50.0, 30.0],
    ['불고기', '소불고기', 200, 400, 18.0, 32.0, 20.0],
    ['제육볶음', '제육', 200, 380, 15.0, 28.0, 22.0],
    ['닭갈비', '', 250, 400, 20.0, 32.0, 20.0],
    ['닭가슴살', '가슴살,닭가슴', 100, 110, 0.0, 23.0, 1.5],
    ['닭다리살', '닭다리', 100, 180, 0.0, 20.0, 11.0],
    ['치킨', '후라이드치킨,후라이드', 100, 270, 12.0, 20.0, 16.0],
    ['양념치킨', '', 100, 290, 20.0, 19.0, 15.0],
    ['닭강정', '', 100, 280, 25.0, 18.0, 14.0],
    ['돈가스', '돈까스', 150, 450, 35.0, 22.0, 25.0],
    ['탕수육', '', 200, 500, 55.0, 20.0, 22.0],
    ['햄버거', '버거', 200, 500, 45.0, 25.0, 25.0],
    ['소시지', '', 40, 110, 1.0, 5.0, 9.0],
    ['베이컨', '', 15, 60, 0.0, 3.0, 5.0],
    ['스테이크', '', 200, 500, 0.0, 50.0, 32.0],
    ['연어', '훈제연어', 100, 200, 0.0, 20.0, 13.0],
    ['고등어', '고등어구이', 100, 200, 0.0, 20.0, 13.0],
    ['갈치', '', 100, 150, 0.0, 18.0, 8.0],
    ['조기', '굴비', 100, 180, 0.0, 19.0, 11.0],
    ['참치', '참치캔', 100, 130, 0.0, 25.0, 3.0],
    ['오징어', '', 100, 90, 2.0, 16.0, 1.5],
    ['새우', '', 100, 100, 0.0, 20.0, 1.0],
    ['회', '사시미', 150, 200, 5.0, 30.0, 6.0],
    ['계란', '달걀', 60, 78, 0.6, 6.3, 5.3],
    ['삶은달걀', '삶은 계란,삶은계란,삶은 달걀,삶은달걀,삶은 계란', 60, 78, 0.6, 6.3, 5.3],
    ['계란후라이', '달걀후라이,계란 프라이,후라이', 60, 90, 0.6, 6.3, 7.0],
    ['두부', '', 150, 120, 3.0, 12.0, 7.0],
    ['순두부', '', 200, 90, 3.0, 10.0, 4.0],
    ['두부김치', '', 250, 300, 10.0, 20.0, 18.0],
    ['콩자반', '', 50, 120, 12.0, 7.0, 5.0],
    ['메추리알', '', 50, 80, 2.0, 7.0, 5.0],
    /* 채소·반찬 */
    ['김치', '배추김치,포기김치', 50, 15, 1.5, 1.0, 0.3],
    ['깍두기', '', 50, 20, 2.0, 1.0, 0.3],
    ['콩나물무침', '콩나물', 100, 40, 4.0, 3.0, 1.5],
    ['시금치나물', '시금치', 100, 50, 4.0, 3.0, 2.0],
    ['멸치볶음', '멸치', 30, 70, 8.0, 6.0, 2.0],
    ['어묵', '오뎅,어묵볶음', 100, 90, 8.0, 6.0, 3.0],
    ['햄', '', 50, 110, 2.0, 8.0, 7.0],
    ['장조림', '', 50, 90, 3.0, 10.0, 4.0],
    ['잡채', '', 200, 350, 50.0, 8.0, 12.0],
    ['떡볶이', '', 300, 450, 80.0, 9.0, 10.0],
    ['순대', '', 200, 380, 40.0, 15.0, 17.0],
    ['김', '김자반,조미김', 5, 25, 1.0, 1.0, 2.0],
    ['감자조림', '', 100, 110, 20.0, 2.0, 2.0],
    ['오이무침', '오이', 100, 30, 5.0, 1.0, 0.5],
    ['양배추', '', 100, 25, 6.0, 1.0, 0.1],
    ['브로콜리', '', 100, 35, 6.0, 3.0, 0.4],
    ['당근', '', 100, 40, 9.0, 1.0, 0.2],
    ['단호박', '호박', 100, 60, 14.0, 1.5, 0.2],
    ['샐러드', '야채샐러드,그린샐러드', 150, 120, 8.0, 3.0, 8.0],
    /* 과일 */
    ['바나나', '', 120, 105, 27.0, 1.3, 0.4],
    ['사과', '', 200, 105, 28.0, 0.5, 0.3],
    ['방울토마토', '방울 토마토,토마토', 150, 25, 5.0, 1.5, 0.2],
    ['귤', '오렌지,한라봉', 100, 45, 11.0, 0.8, 0.2],
    ['딸기', '', 150, 50, 12.0, 1.0, 0.5],
    ['포도', '샤인머스캣', 150, 100, 26.0, 1.0, 0.2],
    ['수박', '', 200, 60, 15.0, 1.0, 0.3],
    ['블루베리', '', 100, 55, 14.0, 0.7, 0.3],
    ['아보카도', '', 150, 240, 12.0, 3.0, 22.0],
    ['고구마', '', 150, 200, 46.0, 2.0, 0.3],
    ['군고구마', '', 150, 200, 46.0, 2.0, 0.3],
    ['감자', '', 150, 115, 26.0, 3.0, 0.2],
    ['키위', '', 100, 60, 14.0, 1.0, 0.5],
    ['파인애플', '', 100, 50, 13.0, 0.5, 0.1],
    ['복숭아', '', 200, 70, 18.0, 1.0, 0.2],
    ['망고', '', 150, 100, 25.0, 1.0, 0.5],
    /* 유제품·음료 */
    ['우유', '흰우유', 200, 130, 10.0, 6.5, 7.0],
    ['두유', '콩우유', 190, 120, 10.0, 7.0, 6.0],
    ['그릭요거트', '그릭 요거트', 150, 130, 6.0, 15.0, 5.0],
    ['요구르트', '요거트,요플레', 150, 100, 17.0, 3.0, 2.0],
    ['치즈', '슬라이스치즈', 20, 75, 0.5, 4.5, 6.0],
    ['아메리카노', '', 355, 10, 2.0, 0.5, 0.0],
    ['카페라떼', '라떼,카페 라떼', 355, 180, 18.0, 9.0, 8.0],
    ['카푸치노', '', 355, 120, 12.0, 6.0, 5.0],
    ['바닐라라떼', '', 355, 250, 35.0, 7.0, 8.0],
    ['콜드브루', '더치커피', 355, 10, 2.0, 0.5, 0.0],
    ['녹차', '홍차,보리차', 200, 2, 0.5, 0.0, 0.0],
    ['콜라', '', 355, 150, 40.0, 0.0, 0.0],
    ['제로콜라', '제로 콜라', 355, 1, 0.2, 0.0, 0.0],
    ['오렌지주스', '오렌지 주스,주스', 200, 90, 21.0, 1.5, 0.2],
    ['맥주', '생맥주', 355, 150, 11.0, 1.5, 0.0],
    ['소주', '', 360, 400, 0.0, 0.0, 0.0],
    ['막걸리', '', 750, 400, 50.0, 5.0, 1.0],
    ['와인', '', 150, 120, 4.0, 0.0, 0.0],
    ['이온음료', '포카리,게토레이', 500, 60, 15.0, 0.0, 0.0],
    ['단백질쉐이크', '프로틴,단백질 보충제', 30, 120, 3.0, 24.0, 1.5],
    ['프로틴바', '', 60, 200, 20.0, 20.0, 7.0],
    /* 간식·기타 */
    ['피자', '', 100, 270, 28.0, 12.0, 12.0],
    ['감자튀김', '프렌치프라이,후렌치후라이', 100, 310, 40.0, 4.0, 15.0],
    ['샌드위치', '', 200, 400, 40.0, 18.0, 18.0],
    ['떡', '가래떡', 50, 110, 24.0, 1.0, 0.3],
    ['인절미', '', 40, 100, 21.0, 1.0, 0.3],
    ['떡꼬치', '', 100, 250, 45.0, 5.0, 6.0],
    ['만두', '군만두,찐만두', 100, 220, 25.0, 10.0, 9.0],
    ['호떡', '', 80, 230, 40.0, 4.0, 8.0],
    ['붕어빵', '', 80, 200, 38.0, 4.0, 4.0],
    ['누룽지', '', 30, 110, 24.0, 2.0, 0.3],
    ['과자', '스낵,칩', 60, 300, 40.0, 3.0, 15.0],
    ['초콜릿', '초콜렛,초코', 30, 160, 17.0, 2.0, 10.0],
    ['아이스크림', '젤라또', 100, 200, 24.0, 3.0, 11.0],
    ['케이크', '', 100, 350, 45.0, 5.0, 17.0],
    ['도넛', '', 60, 250, 30.0, 4.0, 13.0],
    ['쿠키', '', 20, 100, 13.0, 1.0, 5.0],
    ['견과류', '믹스넛', 30, 180, 6.0, 5.0, 16.0],
    ['아몬드', '', 12, 70, 2.5, 2.5, 6.0],
    ['호두', '', 15, 100, 2.0, 2.0, 10.0]
  ];

  var FOOD_DB = FOOD_ROWS.map(function (r) {
    var a = [r[0]];
    String(r[1] || '').split(',').forEach(function (x) {
      x = x.trim();
      if (x && a.indexOf(x) < 0) a.push(x);
    });
    return { n: r[0], a: a, g: r[2], kcal: r[3], c: r[4], p: r[5], f: r[6] };
  });

  var KO_QTY = {
    '반': 0.5, '절반': 0.5, '하나': 1, '한': 1, '둘': 2, '두': 2, '셋': 3, '세': 3,
    '넷': 4, '네': 4, '다섯': 5, '여섯': 6, '일곱': 7, '여덟': 8, '아홉': 9, '열': 10
  };
  var QTY_UNITS = '개|공기|그릇|알|장|잔|컵|병|캔|조각|봉지|팩|봉|인분|마리|접시|쪽|덩이|스푼|큰술|작은술|줄|모|판|정';

  function normMealText(s) {
    return String(s || '').replace(/\u3000/g, ' ').replace(/\s+/g, ' ').trim();
  }

  /* 글 안에서 사전에 있는 음식을 찾아낸다 — 긴 이름이 먼저라 '김치찌개'가 '김치'를 이긴다 */
  function findFoodHits(text) {
    var hits = [], i, k, idx, e, al;
    for (i = 0; i < FOOD_DB.length; i++) {
      e = FOOD_DB[i];
      for (k = 0; k < e.a.length; k++) {
        al = e.a[k];
        if (!al) continue;
        idx = text.indexOf(al);
        while (idx >= 0) {
          hits.push({ s: idx, e: idx + al.length, entry: e, alias: al });
          idx = text.indexOf(al, idx + 1);
        }
      }
    }
    hits.sort(function (x, y) {
      return ((y.e - y.s) - (x.e - x.s)) || (x.s - y.s);
    });
    var used = [], out = [], j;
    for (i = 0; i < hits.length; i++) {
      var h = hits[i], free = true;
      for (j = h.s; j < h.e; j++) { if (used[j]) { free = false; break; } }
      if (!free) continue;
      for (j = h.s; j < h.e; j++) used[j] = true;
      out.push(h);
    }
    out.sort(function (x, y) { return x.s - y.s; });
    return out;
  }

  function qtyUnitAt(s) {
    var m = s.match(new RegExp('^(' + QTY_UNITS + ')(?![가-힣])'));
    return m ? m[1] : '';
  }

  /* 음식 이름 뒤에 붙은 수량을 읽는다 — '반 공기', '2개', '100g', '1/2', '두 알' */
  function readQty(tail, entry) {
    var s = String(tail || '').replace(/^[\s:：·,、]+/, '');
    var m, unit;

    /* '450칼로리' 처럼 직접 적은 칼로리는 수량이 아니다 */
    if (/^\d+(?:\.\d+)?\s*(?:kcal|cal|칼로리|킬로칼로리|키로칼로리)/i.test(s)) return { mult: 1, label: '' };

    /* g / ml / kg / L */
    m = s.match(/^(\d+(?:\.\d+)?)\s*(kg|㎏|킬로그램|g|그램|ml|㎖|밀리리터|L|리터)(?![가-힣])/i);
    if (m) {
      var amt = Number(m[1]), u = String(m[2]).toLowerCase();
      var grams = (u === 'kg' || u === '㎏' || u === '킬로그램' || u === 'l' || u === '리터') ? amt * 1000 : amt;
      if (grams > 0 && entry.g > 0) return { mult: grams / entry.g, label: m[1] + m[2] };
      return { mult: 1, label: '' };
    }

    /* 1/2, 2/3 */
    m = s.match(/^(\d+)\s*\/\s*(\d+)\s*/);
    if (m && Number(m[2]) > 0) {
      unit = qtyUnitAt(s.slice(m[0].length));
      return { mult: Number(m[1]) / Number(m[2]), label: m[1] + '/' + m[2] + (unit ? unit : '') };
    }

    /* 2개, 3알, 100 */
    m = s.match(/^(\d+(?:\.\d+)?)\s*/);
    if (m) {
      unit = qtyUnitAt(s.slice(m[0].length));
      return { mult: Number(m[1]), label: m[1] + (unit ? unit : '') };
    }

    /* 한 개, 두 알, 반 공기 */
    m = s.match(/^(반|절반|하나|한|둘|두|셋|세|넷|네|다섯|여섯|일곱|여덟|아홉|열)\s*/);
    if (m) {
      unit = qtyUnitAt(s.slice(m[0].length));
      return { mult: KO_QTY[m[1]] || 1, label: m[1] + (unit ? ' ' + unit : '') };
    }
    return { mult: 1, label: '' };
  }

  /* 음식 이름 앞에 온 수량 — '1/2 공기 밥', '2개 계란' */
  function readPreQty(pre) {
    var s = String(pre || '').replace(/\s+$/, '');
    var m = s.match(new RegExp('(\\d+)\\s*/\\s*(\\d+)\\s*(?:(' + QTY_UNITS + '))?$'));
    if (m && Number(m[2]) > 0) {
      return { mult: Number(m[1]) / Number(m[2]), label: m[1] + '/' + m[2] + (m[3] ? ' ' + m[3] : '') };
    }
    m = s.match(new RegExp('(\\d+(?:\\.\\d+)?)\\s*(' + QTY_UNITS + ')$'));
    if (m) return { mult: Number(m[1]), label: m[1] + ' ' + m[2] };
    return null;
  }

  /* 글 → {name, kcal, c, p, f, items} / 못 찾으면 null */
  function calcMealFromText(text) {
    var t = normMealText(text);
    if (!t) return null;
    var hits = findFoodHits(t);
    if (!hits.length) return null;

    var tot = { kcal: 0, c: 0, p: 0, f: 0 }, items = [], names = [];
    for (var i = 0; i < hits.length; i++) {
      var h = hits[i];
      var tail = t.slice(h.e, (i + 1 < hits.length) ? hits[i + 1].s : t.length);
      var q = readQty(tail, h.entry);
      if (!q.label) {
        var pq = readPreQty(t.slice(i > 0 ? hits[i - 1].e : 0, h.s));
        if (pq) q = pq;
      }
      var mult = Math.min(30, Math.max(0.05, q.mult || 1));
      var e = h.entry;
      var it = {
        name: h.alias + (q.label ? ' ' + q.label : ''),
        kcal: e.kcal * mult, c: e.c * mult, p: e.p * mult, f: e.f * mult
      };
      tot.kcal += it.kcal; tot.c += it.c; tot.p += it.p; tot.f += it.f;
      items.push(it);
      names.push(it.name);
    }
    return {
      name: names.join(' + '),
      kcal: Math.round(tot.kcal),
      c: round1(tot.c), p: round1(tot.p), f: round1(tot.f),
      items: items
    };
  }

  /* ───────── 숫자·끼니 도우미 ───────── */
  function num(v) { var n = Number(v); return (isFinite(n) && n > 0) ? n : 0; }
  /* 탄단지는 소수 첫째 자리(0.5g)까지 — 부동소수 오차를 정리해서 돌려준다 */
  function round1(n) { return Math.round(n * 10) / 10; }
  function fmtG(n) { return fmtNum(round1(n)); }
  function clampNum(v, min, max) {
    var n = Number(v);
    if (!isFinite(n)) return 0;
    return Math.min(max, Math.max(min, Math.round(n)));
  }
  function clampDec(v, min, max) {
    var n = Number(v);
    if (!isFinite(n)) return 0;
    return Math.min(max, Math.max(min, round1(n)));
  }
  function clampKcal(n) {
    if (!n || isNaN(n)) return DEFAULT_KCAL;
    return Math.min(4000, Math.max(800, Math.round(n / 50) * 50));
  }
  function slotInfo(id) {
    for (var i = 0; i < SLOTS.length; i++) { if (SLOTS[i].id === id) return SLOTS[i]; }
    return SLOTS[0];
  }
  function slotByTime() {
    var h = new Date().getHours();
    if (h < 10) return 'breakfast';
    if (h < 15) return 'lunch';
    if (h < 21) return 'dinner';
    return 'snack';
  }
  function normSlotParam(v) {
    if (!v) return slotByTime();
    var s = String(v).toLowerCase().trim();
    for (var i = 0; i < SLOT_WORDS.length; i++) { if (SLOT_WORDS[i][0] === s) return SLOT_WORDS[i][1]; }
    if (SLOT_CODES[s]) return SLOT_CODES[s];
    for (var j = 0; j < SLOTS.length; j++) { if (SLOTS[j].id === s) return SLOTS[j].id; }
    return slotByTime();
  }

  /* ───────── 식단 데이터 ───────── */
  function mealsOf(key) {
    var d = dayOf(key);
    if (!d || !Array.isArray(d.m)) return [];
    return d.m.slice().sort(function (a, b) { return (a.t || 0) - (b.t || 0); });
  }
  function mealTotalsOf(key) {
    var list = mealsOf(key);
    var t = { kcal: 0, c: 0, p: 0, f: 0, n: list.length };
    list.forEach(function (m) {
      t.kcal += num(m.kcal); t.c += num(m.c); t.p += num(m.p); t.f += num(m.f);
    });
    t.kcal = Math.round(t.kcal); t.c = round1(t.c); t.p = round1(t.p); t.f = round1(t.f);
    return t;
  }
  function hasMeals(key) { return mealsOf(key).length > 0; }
  function newMealId() { return 'm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function macroTargets(goal) {
    return { c: Math.round(goal * 0.5 / 4), p: Math.round(goal * 0.2 / 4), f: Math.round(goal * 0.3 / 9) };
  }
  function cellDots(key) {
    var hasSup = suppTakenCount(key) > 0;
    var hasMeal = hasMeals(key);
    if (!hasSup && !hasMeal) return '';
    return '<span class="celldots">' +
      (hasSup ? '<i class="supdot"></i>' : '') +
      (hasMeal ? '<i class="mealdot"></i>' : '') + '</span>';
  }

  function addMealNow(draft, key) {
    var d = dayOf(key);
    if (!d) { d = { g: state.goal, e: [], s: {}, m: [] }; state.days[key] = d; }
    if (!Array.isArray(d.m)) d.m = [];
    var rec = {
      id: newMealId(), slot: draft.slot || slotByTime(),
      name: (draft.name || '음식').slice(0, 30),
      kcal: draft.kcal || 0, c: draft.c || 0, p: draft.p || 0, f: draft.f || 0,
      t: Date.now()
    };
    if (draft.img) rec.img = draft.img;
    d.m.push(rec);
    save();
    renderMeal(); renderMealDay(); renderMealMini();
    if (selectedKey === key) renderCal();
    return rec;
  }

  /* ───────── 저장 공간이 가득 찼을 때: 오래된 사진부터 비운다 ───────── */
  function dropOldPhoto() {
    var keys = Object.keys(state.days).sort();
    for (var i = 0; i < keys.length; i++) {
      var d = state.days[keys[i]];
      if (!d || !Array.isArray(d.m)) continue;
      for (var j = 0; j < d.m.length; j++) {
        if (d.m[j] && d.m[j].img) { delete d.m[j].img; return true; }
      }
    }
    return false;
  }

  /* ───────── 식단 탭 렌더 ───────── */
  var mealEl = {
    now: document.getElementById('kcalNow'),
    goalTxt: document.getElementById('kcalGoalTxt'),
    left: document.getElementById('kcalLeft'),
    fill: document.getElementById('kcalFill'),
    carb: document.getElementById('macroCarb'),
    prot: document.getElementById('macroProt'),
    fat: document.getElementById('macroFat'),
    barCarb: document.getElementById('barCarb'),
    barProt: document.getElementById('barProt'),
    barFat: document.getElementById('barFat'),
    tgtCarb: document.getElementById('tgtCarb'),
    tgtProt: document.getElementById('tgtProt'),
    tgtFat: document.getElementById('tgtFat'),
    card: document.querySelector('.kcalcard'),
    day: document.getElementById('mealDay'),
    mini: document.getElementById('mealMini'),
    miniSub: document.getElementById('mealMiniSub'),
    miniKcal: document.getElementById('mealMiniKcal')
  };

  function renderMeal() {
    var t = mealTotalsOf(todayKey());
    var goal = state.kcal || DEFAULT_KCAL;
    var pct = goal ? (t.kcal / goal * 100) : 0;

    mealEl.now.textContent = fmtNum(t.kcal);
    mealEl.goalTxt.textContent = fmtNum(goal);
    mealEl.fill.style.width = Math.min(100, pct) + '%';
    if (mealEl.card) mealEl.card.classList.toggle('over', t.kcal > goal);

    var left = goal - t.kcal;
    if (t.kcal === 0) {
      mealEl.left.textContent = '아직 기록이 없어요';
      mealEl.left.classList.remove('over');
    } else if (left < 0) {
      mealEl.left.textContent = fmtNum(-left) + ' kcal 더 먹었어요';
      mealEl.left.classList.add('over');
    } else {
      mealEl.left.textContent = fmtNum(left) + ' kcal 남았어요';
      mealEl.left.classList.remove('over');
    }

    var tg = macroTargets(goal);
    mealEl.carb.textContent = fmtG(t.c) + 'g';
    mealEl.prot.textContent = fmtG(t.p) + 'g';
    mealEl.fat.textContent = fmtG(t.f) + 'g';
    mealEl.tgtCarb.textContent = tg.c + 'g';
    mealEl.tgtProt.textContent = tg.p + 'g';
    mealEl.tgtFat.textContent = tg.f + 'g';
    mealEl.barCarb.style.width = Math.min(100, tg.c ? t.c / tg.c * 100 : 0) + '%';
    mealEl.barProt.style.width = Math.min(100, tg.p ? t.p / tg.p * 100 : 0) + '%';
    mealEl.barFat.style.width = Math.min(100, tg.f ? t.f / tg.f * 100 : 0) + '%';
  }

  function renderMealMini() {
    var list = mealsOf(todayKey());
    var t = mealTotalsOf(todayKey());
    var goal = state.kcal || DEFAULT_KCAL;
    mealEl.miniKcal.innerHTML = fmtNum(t.kcal) + '<span> kcal</span>';
    if (!list.length) {
      mealEl.miniSub.textContent = '아직 기록이 없어요 — 톡 눌러 추가';
      return;
    }
    var names = list.slice(0, 3).map(function (m) { return m.name || '음식'; }).join(' · ');
    if (list.length > 3) names += ' 외 ' + (list.length - 3);
    var tail = (goal - t.kcal) >= 0 ? fmtNum(goal - t.kcal) + 'kcal 남음' : '목표 초과';
    mealEl.miniSub.textContent = names + ' · ' + tail;
  }

  function renderMealDay() {
    var list = mealsOf(todayKey());
    mealEl.day.innerHTML = '';
    SLOTS.forEach(function (sl) {
      var items = list.filter(function (m) { return (m.slot || 'breakfast') === sl.id; });
      var kc = 0;
      items.forEach(function (m) { kc += num(m.kcal); });

      var card = document.createElement('div');
      card.className = 'slotcard';
      card.setAttribute('data-slot', sl.id);

      var head = document.createElement('div');
      head.className = 'slothead';
      head.innerHTML = '<span class="semoji">' + sl.emoji + '</span>' +
        '<span class="sname">' + sl.name + '</span>' +
        '<span class="skcal' + (kc ? '' : ' zero') + '">' + fmtNum(Math.round(kc)) + ' kcal</span>';
      card.appendChild(head);

      if (!items.length) {
        var em = document.createElement('div');
        em.className = 'slotempty';
        em.textContent = '아직 기록이 없어요';
        card.appendChild(em);
      }
      items.forEach(function (m) { card.appendChild(mealRow(m)); });

      var add = document.createElement('button');
      add.type = 'button';
      add.className = 'slotadd';
      add.textContent = '＋ ' + sl.name + ' 추가';
      add.addEventListener('click', function () { openMealSheet({ slot: sl.id }); });
      card.appendChild(add);

      mealEl.day.appendChild(card);
    });
  }

  function mealRow(m) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'mitem';
    b.setAttribute('aria-label', (m.name || '음식') + ' ' + Math.round(num(m.kcal)) + 'kcal, 눌러서 수정');

    var thumb = document.createElement('span');
    thumb.className = 'mthumb';
    if (m.img) {
      var im = document.createElement('img');
      im.src = m.img;
      im.alt = (m.name || '음식') + ' 사진';
      thumb.appendChild(im);
    } else {
      thumb.textContent = slotInfo(m.slot).emoji;
    }

    var mid = document.createElement('span');
    mid.className = 'mmid';
    var nm = document.createElement('span');
    nm.className = 'mname';
    nm.textContent = m.name || '음식';
    var mac = document.createElement('span');
    mac.className = 'mmac';
    var bits = [];
    if (num(m.c)) bits.push('탄 ' + fmtG(num(m.c)));
    if (num(m.p)) bits.push('단 ' + fmtG(num(m.p)));
    if (num(m.f)) bits.push('지 ' + fmtG(num(m.f)));
    mac.textContent = bits.length ? bits.join(' · ') + ' g' : (m.t ? fmtTime(m.t) : '영양소 미입력');
    mid.appendChild(nm); mid.appendChild(mac);

    var kc = document.createElement('span');
    kc.className = 'mkcal';
    kc.innerHTML = fmtNum(Math.round(num(m.kcal))) + '<span>kcal</span>';

    b.appendChild(thumb); b.appendChild(mid); b.appendChild(kc);
    b.addEventListener('click', function () { openMealSheet({ id: m.id }); });
    return b;
  }

  /* 달력 상세 — 그날 식단 */
  function mealBlock(key) {
    var list = mealsOf(key);
    var t = mealTotalsOf(key);
    var goal = state.kcal || DEFAULT_KCAL;

    var box = document.createElement('div');
    box.className = 'daymeal';
    var head = document.createElement('div');
    head.className = 'daymealhead';
    head.innerHTML = '<span>🍽️ 식단</span><b>' + fmtNum(t.kcal) +
      ' <i>/ ' + fmtNum(goal) + 'kcal</i></b>';
    box.appendChild(head);

    if (!list.length) {
      var e = document.createElement('div');
      e.className = 'daymealempty';
      e.textContent = '이 날은 식단 기록이 없어요';
      box.appendChild(e);
      return box;
    }

    var mac = document.createElement('div');
    mac.className = 'daymacro';
    mac.innerHTML = '<span>탄 ' + fmtG(t.c) + 'g</span><span>단 ' + fmtG(t.p) + 'g</span><span>지 ' + fmtG(t.f) + 'g</span>';
    box.appendChild(mac);

    SLOTS.forEach(function (sl) {
      var items = list.filter(function (m) { return (m.slot || 'breakfast') === sl.id; });
      if (!items.length) return;
      var row = document.createElement('div');
      row.className = 'dslot';
      var txt = items.map(function (m) {
        return esc(m.name || '음식') + ' ' + fmtNum(Math.round(num(m.kcal))) + 'kcal';
      }).join(' · ');
      row.innerHTML = '<span class="dsl">' + sl.emoji + ' ' + sl.name + '</span><div class="dsi">' + txt + '</div>';
      box.appendChild(row);
    });
    return box;
  }

  /* ───────── 식단 추가/편집 시트 ───────── */
  var ms = {
    title: document.getElementById('mealSheetTitle'),
    banner: document.getElementById('mealBanner'),
    slotChips: document.getElementById('mealSlotChips'),
    box: document.getElementById('photoBox'),
    prev: document.getElementById('photoPrev'),
    img: document.getElementById('photoImg'),
    file: document.getElementById('mealPhoto'),
    photoDel: document.getElementById('btnPhotoDel'),
    ai: document.getElementById('btnAiCalc'),
    aiTxt: document.querySelector('#btnAiCalc .aitxt'),
    aiHint: document.getElementById('aiHint'),
    txt: document.getElementById('mealText'),
    txtBtn: document.getElementById('btnTextCalc'),
    txtBtnTxt: document.querySelector('#btnTextCalc .aitxt'),
    txtHint: document.getElementById('textHint'),
    keyRow: document.getElementById('aiKeyRow'),
    keyInline: document.getElementById('gemKeyInline'),
    keySaveBtn: document.getElementById('btnGemInlineSave'),
    name: document.getElementById('mealName'),
    kcal: document.getElementById('mealKcal'),
    carb: document.getElementById('mealCarb'),
    prot: document.getElementById('mealProtein'),
    fat: document.getElementById('mealFat'),
    voice: document.getElementById('btnMealVoice'),
    voiceHint: document.getElementById('voiceHint'),
    delBtn: document.getElementById('btnMealDelete'),
    saveBtn: document.getElementById('btnMealSave')
  };
  var mdraft = { id: null, slot: 'breakfast', img: '', raw: '' };

  function openMealSheet(opts) {
    opts = opts || {};
    var rec = null;
    if (opts.id) {
      var all = mealsOf(todayKey());
      for (var i = 0; i < all.length; i++) { if (all[i].id === opts.id) { rec = all[i]; break; } }
    }
    var d = opts.draft || null;

    mdraft = {
      id: rec ? rec.id : null,
      slot: rec ? (rec.slot || 'breakfast') : ((d && d.slot) || opts.slot || slotByTime()),
      img: rec ? (rec.img || '') : ((d && d.img) || ''),
      raw: ''
    };

    ms.title.textContent = rec ? '✎ 식단 편집' : '🍽️ 식단 추가';
    ms.name.value = rec ? (rec.name || '') : ((d && d.name) || '');
    ms.kcal.value = tipNum(rec ? rec.kcal : (d && d.kcal));
    ms.carb.value = tipNum(rec ? rec.c : (d && d.c));
    ms.prot.value = tipNum(rec ? rec.p : (d && d.p));
    ms.fat.value = tipNum(rec ? rec.f : (d && d.f));
    ms.txt.value = rec ? (rec.name || '') : ((d && d.rawText) || '');
    ms.delBtn.hidden = !rec;
    ms.saveBtn.textContent = rec ? '저장하기' : '추가하기';
    ms.banner.hidden = !opts.banner;
    ms.banner.textContent = opts.banner || '';
    setPhoto(mdraft.img);
    buildSlotChips(mdraft.slot);
    setAiHint('', '');
    setAiBusy(false);
    setTextHint('', '');
    setTextBusy(false);
    ms.keyRow.hidden = !!state.gem;
    ms.voiceHint.hidden = true;
    ms.voiceHint.textContent = '';
    openSheet('sheetMeal');
  }

  function tipNum(v) { var n = num(v); return n ? String(round1(n)) : ''; }

  function setPhoto(src) {
    mdraft.img = src || '';
    if (src) {
      ms.img.src = src;
      ms.prev.hidden = false;
      ms.box.classList.add('has');
    } else {
      ms.img.removeAttribute('src');
      ms.prev.hidden = true;
      ms.box.classList.remove('has');
    }
  }

  function buildSlotChips(sel) {
    ms.slotChips.innerHTML = '';
    SLOTS.forEach(function (sl) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = (sl.id === sel) ? 'on' : '';
      b.setAttribute('data-slot', sl.id);
      b.textContent = sl.emoji + ' ' + sl.name;
      b.addEventListener('click', function () {
        mdraft.slot = sl.id;
        Array.prototype.forEach.call(ms.slotChips.children, function (x) {
          x.classList.toggle('on', x === b);
        });
      });
      ms.slotChips.appendChild(b);
    });
  }

  /* ───────── 사진 줄이기 (저장·전송용) ───────── */
  function compressImage(file, maxDim, quality) {
    return new Promise(function (resolve, reject) {
      var url = null;
      try { url = URL.createObjectURL(file); } catch (e) { reject(e); return; }

      function finish(img, w, h) {
        try {
          var scale = Math.min(1, maxDim / Math.max(w, h));
          var cw = Math.max(1, Math.round(w * scale));
          var ch = Math.max(1, Math.round(h * scale));
          var cv = document.createElement('canvas');
          cv.width = cw; cv.height = ch;
          var ctx = cv.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, cw, ch);
          ctx.drawImage(img, 0, 0, w, h, 0, 0, cw, ch);
          var out = cv.toDataURL('image/jpeg', quality);
          if (url) URL.revokeObjectURL(url);
          if (img && img.close) { try { img.close(); } catch (e) {} }
          resolve(out);
        } catch (e) {
          if (url) URL.revokeObjectURL(url);
          reject(e);
        }
      }
      function fromImgTag() {
        var im = new Image();
        im.onload = function () { finish(im, im.naturalWidth || im.width, im.naturalHeight || im.height); };
        im.onerror = function () { if (url) URL.revokeObjectURL(url); reject(new Error('decode')); };
        im.src = url;
      }
      if (window.createImageBitmap) {
        createImageBitmap(file, { imageOrientation: 'from-image' }).then(function (bm) {
          finish(bm, bm.width, bm.height);
        }, fromImgTag);
      } else {
        fromImgTag();
      }
    });
  }

  ms.file.addEventListener('change', function () {
    var f = ms.file.files && ms.file.files[0];
    ms.file.value = '';
    if (!f) return;
    if (f.type && f.type.indexOf('image/') !== 0) { toast('사진 파일을 골라 주세요'); return; }
    setAiHint('사진을 준비하는 중…', '');
    compressImage(f, 1024, 0.82).then(function (full) {
      mdraft.raw = full;
      return compressImage(f, 400, 0.7);
    }).then(function (thumb) {
      setPhoto(thumb);
      if (!state.gem) {
        setAiHint('사진을 골랐어요. AI로 계산하려면 아래에 Gemini 키를 넣어 주세요. 키 없이 직접 입력해도 돼요.', '');
        ms.keyRow.hidden = false;
      } else if (state.autoai) {
        setAiHint('', '');
        aiCalc();
      } else {
        setAiHint('사진을 골랐어요. ✨ AI 칼로리 계산을 눌러 보세요.', '');
      }
    }).catch(function () {
      setAiHint('사진을 읽지 못했어요. 다른 사진으로 해 보세요.', 'err');
    });
  });

  ms.photoDel.addEventListener('click', function () {
    setPhoto('');
    mdraft.raw = '';
    setAiHint('', '');
  });

  function setAiHint(text, kind) {
    ms.aiHint.textContent = text || '';
    ms.aiHint.className = 'aihint' + (kind ? ' ' + kind : '');
  }
  function setAiBusy(on) {
    ms.ai.disabled = !!on;
    ms.ai.classList.toggle('busy', !!on);
    if (ms.aiTxt) ms.aiTxt.textContent = on ? '계산하는 중…' : 'AI 칼로리 계산';
  }
  function setTextHint(text, kind) {
    if (!ms.txtHint) return;
    ms.txtHint.textContent = text || '';
    ms.txtHint.className = 'aihint' + (kind ? ' ' + kind : '');
  }
  function setTextBusy(on) {
    if (!ms.txtBtn) return;
    ms.txtBtn.disabled = !!on;
    ms.txtBtn.classList.toggle('busy', !!on);
    if (ms.txtBtnTxt) ms.txtBtnTxt.textContent = on ? '계산하는 중…' : '자동 계산';
  }
  /* 계산 결과(또는 AI 응답)를 칼로리·탄단지 칸에 채운다 */
  function fillNutri(r, note, items) {
    var carbs = (r.carbs != null) ? r.carbs : r.c;
    var prot = (r.protein != null) ? r.protein : r.p;
    var fat = (r.fat != null) ? r.fat : r.f;
    if (r.name) ms.name.value = String(r.name).slice(0, 30);
    if (num(r.kcal)) ms.kcal.value = String(Math.round(num(r.kcal)));
    if (num(carbs)) ms.carb.value = String(round1(num(carbs)));
    if (num(prot)) ms.prot.value = String(round1(num(prot)));
    if (num(fat)) ms.fat.value = String(round1(num(fat)));

    var bits = [];
    if (items && items.length) {
      bits = items.slice(0, 4).map(function (it) {
        return it.name + ' ' + fmtNum(Math.round(it.kcal));
      });
    }
    var line = '';
    if (bits.length) {
      line = '✨ ' + items.length + '가지를 더했어요 — ' + bits.join(' + ') +
        (items.length > 4 ? ' 외' : '') + ' = ' + fmtNum(Math.round(num(r.kcal))) + ' kcal';
    } else {
      line = '✨ ' + (note ? String(note) : '계산했어요') + ' — 값이 다르면 고쳐 주세요.';
    }
    setTextHint(line, 'ok');
    if (num(r.kcal)) toast('✨ ' + fmtNum(Math.round(num(r.kcal))) + ' kcal로 계산했어요');
  }
  /* 키 없이·오프라인에서도 도는 내장 사전 계산 */
  function localTextCalc(text) {
    var r = calcMealFromText(text);
    if (!r) {
      setTextHint('사전에서 음식을 찾지 못했어요. "현미밥 반 공기, 김치찌개, 삶은 달걀 2개"처럼 적어 보시거나 직접 입력해 주세요.', 'err');
      return null;
    }
    fillNutri(r, '', r.items);
    return r;
  }
  function callGeminiText(model, text, key) {
    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
      model + ':generateContent?key=' + encodeURIComponent(key);
    var body = {
      contents: [{
        parts: [{ text: AI_TEXT_PROMPT + '\n\n먹은 음식: ' + text }]
      }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseSchema: AI_SCHEMA
      }
    };
    var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 30000) : null;
    var opt = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    };
    if (ctrl) opt.signal = ctrl.signal;
    return fetch(url, opt).then(function (res) {
      if (timer) clearTimeout(timer);
      return res.text().then(function (txt) {
        var data = null;
        try { data = JSON.parse(txt); } catch (e) {}
        if (!res.ok) {
          var err = new Error('http_' + res.status);
          err.status = res.status;
          throw err;
        }
        return data;
      });
    }, function () {
      if (timer) clearTimeout(timer);
      throw new Error('network');
    });
  }
  function textCalc() {
    var raw = (ms.txt.value || '').replace(/\s+/g, ' ').trim();
    if (!raw) {
      if (mdraft.raw || mdraft.img) { aiCalc(); return; }
      toast('먹은 음식을 먼저 적어 주세요');
      try { ms.txt.focus(); } catch (e) {}
      return;
    }

    /* 키가 없으면 바로 내장 사전으로 */
    if (!state.gem) { localTextCalc(raw); return; }

    setTextBusy(true);
    setTextHint('AI가 글을 보고 계산하는 중… (3~8초)', '');
    var key = state.gem, i = 0;
    function next() {
      callGeminiText(AI_MODELS[i], raw, key).then(function (data) {
        var j = parseAiJson(data);
        setTextBusy(false);
        fillNutri({ name: j.name, kcal: j.kcal, carbs: j.carbs, protein: j.protein, fat: j.fat },
          (j.comment ? String(j.comment) : 'AI가 계산했어요'), null);
      }).catch(function (err) {
        if (err && err.status === 404 && i < AI_MODELS.length - 1) { i++; next(); return; }
        setTextBusy(false);
        /* 어떤 실패든 키 없이 도는 내장 사전으로 넘어간다 */
        var r = calcMealFromText(raw);
        if (r) {
          fillNutri(r, '', r.items);
          setTextHint('✨ 내장 사전으로 계산했어요 (AI는 ' +
            (err && err.status === 429 ? '오늘 사용량을 다 썼어요'
              : err && (err.status === 400 || err.status === 403) ? '키가 맞지 않아요'
              : err && err.message === 'timeout' ? '응답이 느려요'
              : err && err.message === 'network' ? '연결이 안 돼요'
              : '응답하지 않았어요') +
            ') — ' + r.items.slice(0, 4).map(function (it) { return it.name + ' ' + fmtNum(Math.round(it.kcal)); }).join(' + ') +
            (r.items.length > 4 ? ' 외' : '') + ' = ' + fmtNum(r.kcal) + ' kcal', 'ok');
        } else {
          setTextHint('계산이 잘 안 됐어요. 잠시 뒤 다시 누르거나 직접 입력해 주세요.', 'err');
        }
      });
    }
    next();
  }
  if (ms.txtBtn) ms.txtBtn.addEventListener('click', textCalc);

  /* ───────── Gemini Vision 호출 ───────── */
  function callGemini(model, b64, mime, key) {
    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
      model + ':generateContent?key=' + encodeURIComponent(key);
    var body = {
      contents: [{
        parts: [
          { text: AI_PROMPT },
          { inline_data: { mime_type: mime, data: b64 } }
        ]
      }],
      generationConfig: {
        temperature: 0.3,
        responseMimeType: 'application/json',
        responseSchema: AI_SCHEMA
      }
    };
    var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 40000) : null;
    var opt = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    };
    if (ctrl) opt.signal = ctrl.signal;

    return fetch(url, opt).then(function (res) {
      if (timer) clearTimeout(timer);
      return res.text().then(function (txt) {
        var data = null;
        try { data = JSON.parse(txt); } catch (e) {}
        if (!res.ok) {
          var err = new Error('http_' + res.status);
          err.status = res.status;
          err.detail = (data && data.error && data.error.message) ? data.error.message : String(txt || '').slice(0, 160);
          throw err;
        }
        return data;
      });
    }, function (e) {
      if (timer) clearTimeout(timer);
      var err = new Error(e && e.name === 'AbortError' ? 'timeout' : 'network');
      throw err;
    });
  }

  function parseAiJson(data) {
    var cand = data && data.candidates && data.candidates[0];
    var parts = cand && cand.content && cand.content.parts;
    if (!parts || !parts.length) {
      throw new Error((data && data.promptFeedback && data.promptFeedback.blockReason) ? 'blocked' : 'empty');
    }
    var txt = parts.map(function (p) { return p.text || ''; }).join('').trim();
    txt = txt.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    var j = null;
    try { j = JSON.parse(txt); } catch (e) {
      var s = txt.indexOf('{'), t = txt.lastIndexOf('}');
      if (s >= 0 && t > s) { try { j = JSON.parse(txt.slice(s, t + 1)); } catch (e2) {} }
    }
    if (!j) throw new Error('parse');
    return j;
  }

  function aiCalc() {
    var photo = mdraft.raw || mdraft.img;
    if (!photo) {
      /* 사진 없이 글만 적었으면 글 계산으로 넘긴다 */
      if ((ms.txt.value || '').trim()) { textCalc(); return; }
      toast('사진을 먼저 골라 주세요');
      try { ms.file.click(); } catch (e) {}
      return;
    }
    if (!state.gem) {
      ms.keyRow.hidden = false;
      setAiHint('AI 계산에는 Gemini API 키가 필요해요. 무료 키를 붙여넣고 저장을 누르면 바로 계산해요. 키 없이도 아래에 직접 입력할 수 있어요.', '');
      try { ms.keyInline.focus(); } catch (e) {}
      return;
    }

    ms.keyRow.hidden = true;
    setAiBusy(true);
    setAiHint('사진을 보고 있어요… (5~10초)', '');

    var b64 = String(photo).split(',')[1] || '';
    var mime = (String(photo).match(/^data:([^;]+)/) || [null, 'image/jpeg'])[1];
    var key = state.gem;
    var i = 0;

    function next() {
      callGemini(AI_MODELS[i], b64, mime, key).then(function (data) {
        var j = parseAiJson(data);
        setAiBusy(false);
        if (j.name) ms.name.value = String(j.name).slice(0, 30);
        if (num(j.kcal)) ms.kcal.value = String(Math.round(num(j.kcal)));
        if (num(j.carbs)) ms.carb.value = String(round1(num(j.carbs)));
        if (num(j.protein)) ms.prot.value = String(round1(num(j.protein)));
        if (num(j.fat)) ms.fat.value = String(round1(num(j.fat)));
        setAiHint('✨ ' + (j.comment ? String(j.comment) : '사진으로 계산했어요') + ' — 값이 다르면 고쳐 주세요.', 'ok');
        if (num(j.kcal)) toast('AI가 ' + fmtNum(Math.round(num(j.kcal))) + 'kcal로 봤어요');
      }).catch(function (err) {
        if (err && err.status === 404 && i < AI_MODELS.length - 1) { i++; next(); return; }
        setAiBusy(false);
        if (err && err.message === 'timeout') {
          setAiHint('시간이 너무 걸려요. 잠시 뒤 다시 눌러 주세요.', 'err');
        } else if (err && (err.status === 403 || err.status === 400)) {
          setAiHint('API 키가 맞지 않는 것 같아요. 설정에서 키를 다시 확인해 주세요.' + (err.detail ? ' (' + err.detail.slice(0, 70) + ')' : ''), 'err');
        } else if (err && err.status === 429) {
          setAiHint('오늘 무료 사용량을 다 썼어요. 잠시 뒤 다시 하거나 직접 입력해 주세요.', 'err');
        } else if (err && (err.message === 'blocked' || err.message === 'empty' || err.message === 'parse')) {
          setAiHint('사진에서 음식을 찾지 못했어요. 직접 입력해 주세요.', 'err');
        } else if (err && err.message === 'network') {
          setAiHint('인터넷 연결을 확인해 주세요.', 'err');
        } else {
          setAiHint('AI 계산이 잘 안 됐어요. 직접 입력해 주세요.', 'err');
        }
      });
    }
    next();
  }

  ms.ai.addEventListener('click', aiCalc);
  /* 글 입력란에서 엔터는 줄바꿈(음식 구분), Ctrl/⌘+Enter는 계산 */
  if (ms.txt) {
    ms.txt.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); textCalc(); }
    });
  }

  var setFromMeal = document.getElementById('btnOpenSetFromMeal');
  if (setFromMeal) setFromMeal.addEventListener('click', openSettings);

  ms.keySaveBtn.addEventListener('click', function () {
    var v = (ms.keyInline.value || '').trim();
    if (!v) { toast('API 키를 붙여넣어 주세요'); return; }
    state.gem = v;
    save();
    ms.keyInline.value = '';
    ms.keyRow.hidden = true;
    toast('Gemini 키를 저장했어요. 이제 AI로 계산해요');
    aiCalc();
  });

  /* ───────── 말로 입력 (Web Speech API, ko-KR) ───────── */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var recog = null;

  function stopRec() {
    ms.voice.classList.remove('rec');
    recog = null;
  }

  ms.voice.addEventListener('click', function () {
    if (recog) { try { recog.stop(); } catch (e) {} return; }
    if (!SR) {
      ms.voiceHint.hidden = false;
      ms.voiceHint.textContent = '이 브라우저에서는 말로 입력이 안 돼요. 아이폰 설정 → 일반 → 키보드 → 받아쓰기를 켜거나 직접 입력해 주세요.';
      return;
    }
    var r = new SR();
    r.lang = 'ko-KR';
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.continuous = false;
    recog = r;
    ms.voice.classList.add('rec');
    ms.voiceHint.hidden = false;
    ms.voiceHint.textContent = '듣고 있어요… "김치찌개 한 그릇 450칼로리 저녁" 처럼 말해 보세요.';

    r.onresult = function (ev) {
      var txt = '';
      for (var i = ev.resultIndex || 0; i < ev.results.length; i++) {
        txt += ev.results[i][0].transcript;
      }
      txt = txt.trim();
      ms.voiceHint.textContent = '「' + txt + '」';
      parseVoice(txt);
    };
    r.onerror = function (ev) {
      ms.voiceHint.textContent = (ev && ev.error === 'not-allowed')
        ? '마이크 권한이 꺼져 있어요. 사파리 주소창의 마이크를 허용해 주세요.'
        : '말을 잘 못 들었어요. 한 번 더 눌러 보세요.';
      stopRec();
    };
    r.onend = function () { stopRec(); };
    try { r.start(); } catch (e) { stopRec(); }
  });

  function parseVoice(text) {
    if (!text) return;
    var t = ' ' + text.replace(/\s+/g, ' ').trim() + ' ';
    var got = [];
    var m;

    /* 끼니 */
    for (var i = 0; i < SLOT_WORDS.length; i++) {
      var w = SLOT_WORDS[i][0];
      if (t.indexOf(w) >= 0) {
        mdraft.slot = SLOT_WORDS[i][1];
        Array.prototype.forEach.call(ms.slotChips.children, function (x) {
          x.classList.toggle('on', x.getAttribute('data-slot') === mdraft.slot);
        });
        t = t.split(w).join(' ');
        got.push(slotInfo(mdraft.slot).name);
        break;
      }
    }
    /* 칼로리 */
    m = t.match(/(\d+(?:\.\d+)?)\s*(?:킬로칼로리|키로칼로리|칼로리|칼로릴|kcal|cal)/i);
    if (m) {
      ms.kcal.value = String(Math.round(Number(m[1])));
      t = t.replace(m[0], ' ');
      got.push('칼로리');
    }
    /* 탄단지 */
    m = t.match(/탄수화물?\s*(?:은|는|이|가|:)?\s*(\d+(?:\.\d+)?)/);
    if (m) { ms.carb.value = String(round1(Number(m[1]))); t = t.replace(m[0], ' '); got.push('탄수화물'); }
    m = t.match(/단백질\s*(?:은|는|이|가|:)?\s*(\d+(?:\.\d+)?)/);
    if (m) { ms.prot.value = String(round1(Number(m[1]))); t = t.replace(m[0], ' '); got.push('단백질'); }
    m = t.match(/지방\s*(?:은|는|이|가|:)?\s*(\d+(?:\.\d+)?)/);
    if (m) { ms.fat.value = String(round1(Number(m[1]))); t = t.replace(m[0], ' '); got.push('지방'); }

    /* 남은 말 = 음식 이름 */
    var name = t.replace(/[,。.!?~·]/g, ' ')
      .replace(/(먹었어요|먹었어|먹음|먹고|추가해줘|추가해|추가|기록해줘|기록해|기록|넣어줘|이에요|이야|입니다|정도|쯤|좀|그릇|공기|인분)\s*$/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (name) { ms.name.value = name.slice(0, 30); got.push('이름'); }

    if (!got.length) {
      ms.voiceHint.textContent = '「' + text + '」 — 잘 못 알아들었어요. 다시 말해 주세요.';
      return;
    }
    if (!m && !num(ms.kcal.value)) {
      ms.voiceHint.textContent = '「' + text + '」 — 칼로리는 못 들었어요. 숫자로 넣어 주세요.';
    } else {
      ms.voiceHint.textContent = '「' + text + '」 — ' + got.join(' · ') + ' 채웠어요.';
    }
  }

  /* ───────── 식단 저장/삭제 ───────── */
  ms.saveBtn.addEventListener('click', function () {
    var name = (ms.name.value || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    var kcal = clampNum(ms.kcal.value, 0, 5000);
    var c = clampDec(ms.carb.value, 0, 1000);
    var p = clampDec(ms.prot.value, 0, 1000);
    var f = clampDec(ms.fat.value, 0, 1000);
    if (!name && !kcal) {
      toast('음식 이름이나 칼로리를 넣어 주세요');
      try { ms.name.focus(); } catch (e) {}
      return;
    }
    if (!name) name = '음식';

    var k = todayKey();
    var d = dayOf(k);
    if (!d) { d = { g: state.goal, e: [], s: {}, m: [] }; state.days[k] = d; }
    if (!Array.isArray(d.m)) d.m = [];

    if (mdraft.id) {
      var hit = false;
      for (var i = 0; i < d.m.length; i++) {
        if (d.m[i].id !== mdraft.id) continue;
        d.m[i].name = name; d.m[i].kcal = kcal;
        d.m[i].c = c; d.m[i].p = p; d.m[i].f = f;
        d.m[i].slot = mdraft.slot;
        if (mdraft.img) d.m[i].img = mdraft.img; else delete d.m[i].img;
        hit = true;
        break;
      }
      toast(hit ? '식단을 고쳤어요' : '기록을 찾지 못했어요');
    } else {
      var rec = {
        id: newMealId(), slot: mdraft.slot, name: name,
        kcal: kcal, c: c, p: p, f: f, t: Date.now()
      };
      if (mdraft.img) rec.img = mdraft.img;
      d.m.push(rec);
      toast(name + ' ' + fmtNum(kcal) + 'kcal 기록!');
    }

    save();
    closeSheet('sheetMeal');
    renderMeal(); renderMealDay(); renderMealMini();
    if (selectedKey === k) renderCal();
  });

  ms.delBtn.addEventListener('click', function () {
    if (!mdraft.id) return;
    var k = todayKey();
    var d = dayOf(k);
    if (!d || !Array.isArray(d.m)) return;
    var target = null;
    for (var i = 0; i < d.m.length; i++) { if (d.m[i].id === mdraft.id) { target = d.m[i]; break; } }
    if (!target) return;
    if (!window.confirm('「' + (target.name || '음식') + '」 기록을 지울까요?')) return;
    d.m = d.m.filter(function (x) { return x.id !== mdraft.id; });
    save();
    closeSheet('sheetMeal');
    renderMeal(); renderMealDay(); renderMealMini();
    if (selectedKey === k) renderCal();
    toast('식단 기록을 지웠어요');
  });

  /* ───────── 설정 — 목표 칼로리 / Gemini 키 ───────── */
  function syncKcalChips(v) {
    var box = document.getElementById('kcalChips');
    if (!box) return;
    Array.prototype.forEach.call(box.children, function (b) {
      b.classList.toggle('on', Number(b.getAttribute('data-kcal')) === Number(v));
    });
  }
  (function bindKcalSettings() {
    var box = document.getElementById('kcalChips');
    var inp = document.getElementById('kcalGoalInput');
    if (!box || !inp) return;
    Array.prototype.forEach.call(box.children, function (b) {
      b.addEventListener('click', function () {
        inp.value = b.getAttribute('data-kcal');
        syncKcalChips(Number(inp.value));
      });
    });
    inp.addEventListener('input', function () { syncKcalChips(Number(inp.value)); });
  })();

  var gemClear = document.getElementById('btnGemClear');
  if (gemClear) {
    gemClear.addEventListener('click', function () {
      var box = document.getElementById('gemKeyInput');
      if (box) box.value = '';
      state.gem = '';
      save();
      toast('Gemini 키를 지웠어요. AI 없이도 기록할 수 있어요');
    });
  }

  /* ───────── 영양제 찾기 (URL check_supp) ───────── */
  function normTok(s) {
    return String(s || '').toLowerCase()
      .replace(/[\s_\-·.,'"()[\]]/g, '')
      .replace(/^s(?=[가-힣a-z])/, '');
  }
  function findSupp(token) {
    var raw = String(token || '').trim();
    if (!raw) return null;
    var t = normTok(raw);
    var tail = t.match(/^(.*?)(\d+)$/);
    var base = (tail && tail[1]) ? tail[1] : t;
    var nth = tail ? Number(tail[2]) : 0;

    var hits = [];
    state.supps.forEach(function (sp) {
      var n = normTok(sp.name);
      var id = normTok(sp.id);
      if (id === t || n === t) hits.push({ sp: sp, score: 3 });
      else if (n.indexOf(t) >= 0) hits.push({ sp: sp, score: 2 });
      else if (base !== t && (n.indexOf(base) >= 0 || id.indexOf(base) >= 0)) hits.push({ sp: sp, score: 1 });
      else {
        var al = SUPP_ALIAS[base] || SUPP_ALIAS[t];
        if (al && n.indexOf(normTok(al)) >= 0) hits.push({ sp: sp, score: 1 });
      }
    });
    if (!hits.length) return null;
    hits.sort(function (a, b) { return b.score - a.score; });
    if (nth && hits.length >= nth) return hits[nth - 1].sp;
    return hits[0].sp;
  }

  /* ───────── URL 파라미터 — 피클 채팅에서 바로 기록 ─────────
     ?add_water=270&check_supp=lactofit,vitex1&meal_name=김치찌개&kcal=450&carbs=30&protein=20&fat=12&slot=lunch
     · meal_name 은 확인 시트로 열리고, auto=1 이면 바로 저장
     · 적용 후 URL은 지워서 새로고침해도 두 번 들어가지 않는다
     ───────────────────────────────────────────────────────── */
  var urlHandled = false;

  function handleUrlParams() {
    if (urlHandled) return;
    urlHandled = true;

    var q = null;
    try { q = new URLSearchParams(location.search); } catch (e) { return; }
    if (!q || !q.toString()) return;

    var waterMl = clampNum(q.get('add_water') || q.get('water') || q.get('addwater'), 0, 5000);
    var suppStr = String(q.get('check_supp') || q.get('supp') || q.get('add_supp') || '').trim();
    var mealName = String(q.get('meal_name') || q.get('meal') || q.get('food') || '').trim();
    var mealKcal = clampNum(q.get('kcal'), 0, 5000);
    var hasMeal = !!mealName || mealKcal > 0;

    if (!waterMl && !suppStr && !hasMeal) return;

    /* 무엇보다 먼저 쿼리를 지운다 — 새로고침·앱 재실행 시 중복 방지 */
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}

    var k = todayKey();
    var d = dayOf(k);
    if (!d && (waterMl || suppStr)) {
      d = { g: state.goal, e: [], s: {}, m: [] };
      state.days[k] = d;
    }

    var bits = [];

    if (waterMl && d) {
      var entry = { t: Date.now(), ml: waterMl, em: '💧' };
      d.e.push(entry);
      lastAction = { kind: 'add', key: k, entry: entry };
      bits.push('물 ' + fmtNum(waterMl) + 'ml');
    }

    if (suppStr && d) {
      if (!d.s) d.s = {};
      var done = 0, missed = [];
      suppStr.split(/[,\s|]+/).forEach(function (tok) {
        if (!tok) return;
        if (/^(all|전부|전체)$/i.test(tok)) {
          state.supps.forEach(function (sp) {
            if (!d.s[sp.id]) { d.s[sp.id] = Date.now(); done++; }
          });
          return;
        }
        var sp = findSupp(tok);
        if (!sp) { missed.push(tok); return; }
        if (!d.s[sp.id]) { d.s[sp.id] = Date.now(); done++; }
      });
      if (done) bits.push('영양제 ' + done + '개');
      if (missed.length) bits.push('못 찾은 영양제: ' + missed.join(', '));
    }

    save();
    renderToday();
    if (waterMl) showUndo('물 ' + fmtNum(waterMl) + 'ml를 기록했어요');
    if (selectedKey === k) renderCal();

    if (hasMeal) {
      var draft = {
        slot: normSlotParam(q.get('slot')),
        name: mealName.slice(0, 30),
        kcal: mealKcal,
        c: clampDec(q.get('carbs') || q.get('carb'), 0, 1000),
        p: clampDec(q.get('protein') || q.get('prot'), 0, 1000),
        f: clampDec(q.get('fat'), 0, 1000)
      };
      var auto = q.get('auto');
      if (auto === '1' || auto === 'true') {
        addMealNow(draft, k);
        switchTab('meal');
        bits.push(slotInfo(draft.slot).name + ' ' + fmtNum(draft.kcal) + 'kcal');
      } else {
        switchTab('meal');
        openMealSheet({
          draft: draft,
          banner: '채팅에서 보낸 식단이에요. 내용을 확인하고 ' + slotInfo(draft.slot).name + '에 저장해 주세요.'
        });
      }
    }

    if (bits.length) toast('오늘 기록이 반영됐어요! (' + bits.join(' · ') + ')');
  }

  /* ───────── 시작 ───────── */
  buildQuickButtons();
  renderToday();
  renderCal();
  renderMeal();
  renderMealDay();
  handleUrlParams();

  /* 서비스 워커 */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () { /* 오프라인 캐시는 있으면 좋은 정도 */ });
    });
  }
})();
