/* 띠아네 물마시기 — 원터치 수분 기록 PWA */
(function () {
  'use strict';

  var KEY = 'ddianeWater.v1';
  var DEFAULT_GOAL = 1500;

  var PRESETS = [
    { id: 'cup',     emoji: '🥤', label: '한 컵',  ml: 200 },
    { id: 'glass',   emoji: '💧', label: '한 잔',  ml: 250 },
    { id: 'tumbler', emoji: '🫗', label: '텀블러', ml: 500 },
    { id: 'half',    emoji: '💦', label: '반 컵',  ml: 100 }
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
      if (!raw) return { goal: DEFAULT_GOAL, days: {} };
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object') return { goal: DEFAULT_GOAL, days: {} };
      return {
        goal: clampGoal(Number(o.goal) || DEFAULT_GOAL),
        days: (o.days && typeof o.days === 'object') ? o.days : {}
      };
    } catch (e) {
      return { goal: DEFAULT_GOAL, days: {} };
    }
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
      var b = document.createElement('button');
      b.className = 'qbtn' + (p.ml >= 250 ? ' big' : '');
      b.setAttribute('data-ml', p.ml);
      b.setAttribute('aria-label', p.label + ' ' + p.ml + 'ml 기록');
      b.innerHTML = '<span class="qe">' + p.emoji + '</span>' +
        '<span class="qt"><span class="ql">' + p.label + '</span>' +
        '<span class="qm">' + p.ml + 'ml</span></span>';
      b.addEventListener('click', function () { addWater(p.ml, p.emoji, p.label); });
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
    el.dropChip.textContent = '💧 ' + Math.round(total / 250) + '잔';
    el.todayCount.textContent = list.length + '잔';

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
    em.textContent = emojiFor(e.ml);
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
    var entry = { t: Date.now(), ml: ml };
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
        c.setAttribute('aria-label', (m + 1) + '월 ' + day + '일 ' + (has ? fmtNum(totalOf(key)) + 'ml, ' + pct + '%' : '기록 없음'));
        c.innerHTML = '<span class="dnum">' + day + '</span>';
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
      e.innerHTML = '<b>이 날은 기록이 없어요</b><span>물을 마신 날은 달력에<br>파란색으로 표시돼요</span>';
      cal.detail.appendChild(e);
      return;
    }
    var wrap = document.createElement('div');
    wrap.className = 'timeline';
    list.slice().reverse().forEach(function (en) {
      wrap.appendChild(rowFor(en, key));
    });
    cal.detail.appendChild(wrap);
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
    openSheet('sheetSet');
  });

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
    save();
    renderToday();
    renderCal();
    closeSheet('sheetSet');
    toast('하루 목표를 ' + fmtNum(v) + 'ml로 정했어요');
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
