/* 띠아네 물마시기 — 원터치 수분 기록 PWA */
(function () {
  'use strict';

  var KEY = 'ddianeWater.v1';
  var DEFAULT_GOAL = 1500;

  /* 빠른 버튼 3종 — 용량은 설정에서 바꿀 수 있고 state.presets 에 저장된다 */
  var PRESETS = [
    { id: 'cup',     emoji: '🥤', label: '한 컵',  ml: 120 },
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
      return {
        goal: clampGoal(Number(o.goal) || DEFAULT_GOAL),
        days: (o.days && typeof o.days === 'object') ? o.days : {},
        supps: readSupps(o.supps),
        presets: readPresets(o.presets)
      };
    } catch (e) {
      return { goal: DEFAULT_GOAL, days: {}, supps: defaultSupps(), presets: defaultPresets() };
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

  /* 영양제 목록 정리 — 저장된 값이 없을 때만 기본 5종을 넣는다(사용자가 다 지운 빈 목록은 유지) */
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
        c.innerHTML = '<span class="dnum">' + day + '</span>' +
          (suppTakenCount(key) > 0 ? '<i class="supdot"></i>' : '');
        c.setAttribute('aria-label', (m + 1) + '월 ' + day + '일 ' + (has ? fmtNum(totalOf(key)) + 'ml, ' + pct + '%' : '물 기록 없음') +
          (state.supps.length ? ', 영양제 ' + suppTakenCount(key) + '/' + state.supps.length : ''));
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
  Array.prototype.forEach.call(tbtns, function (b) {
    b.addEventListener('click', function () {
      var name = b.getAttribute('data-tab');
      Array.prototype.forEach.call(tbtns, function (x) {
        var on = x === b;
        x.classList.toggle('on', on);
        x.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      document.getElementById('tab-today').classList.toggle('on', name === 'today');
      document.getElementById('tab-cal').classList.toggle('on', name === 'cal');
      document.getElementById('scroll').scrollTop = 0;
      if (name === 'cal') { calCursor = startOfMonth(new Date()); selectedKey = todayKey(); renderCal(); }
      else { renderToday(); }
    });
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

  document.getElementById('btnSettings').addEventListener('click', function () {
    setEl.range.value = state.goal;
    setEl.big.textContent = fmtNum(state.goal);
    syncGoalChips(state.goal);
    fillPresetInputs();
    openSheet('sheetSet');
  });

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

    save();
    if (changed) buildQuickButtons();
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
      { id: 's_vitc3',   emoji: '🍋', name: '비타민C 3000 (3차)',      time: '19:00', meal: '식후' }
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

    /* 목록 순서 = 등록 순서(기본 7종은 시간대 순으로 넣어 둠) */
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

  /* ───────── 시작 ───────── */
  buildQuickButtons();
  renderToday();
  renderCal();

  /* 서비스 워커 */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () { /* 오프라인 캐시는 있으면 좋은 정도 */ });
    });
  }
})();
