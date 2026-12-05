/* 오늘의 한글 공부 — 앱 로직
   두 가지 모드(🧸 27개월 놀이 / 📖 한글 떼기)가 각자의 체크·메모·달력 기록을 가집니다.
   모든 기록은 이 기기의 localStorage에만 날짜별(YYYY-MM-DD)·모드별로 저장됩니다.
   서버 전송·계정·개인정보 없음. */
(function () {
  'use strict';

  var KEY = 'ddiane-hangul-v1';
  var COUNT = 5;
  var MODE_ORDER = ['play', 'read'];
  var MODES = {
    play: {
      label: '27개월 놀이',
      short: '놀이',
      items: [
        '내 이름·가족 이름 글자 찾아보기',
        '그림책에서 오늘의 단어 1개 손가락으로 짚기',
        '동물·탈것 의성어/의태어 따라 말하기',
        '간판이나 물건에서 익숙한 글자 발견하기',
        '소리·그림 한글 놀이 앱 5분 즐기기'
      ]
    },
    read: {
      label: '한글 떼기',
      short: '떼기',
      items: [
        '오늘 배운 글자를 보고 읽을 수 있다.',
        '자음과 모음을 조합할 수 있다.',
        '두 글자 단어를 소리 내어 읽는다.',
        '읽은 단어의 뜻을 이해한다.',
        '오늘 배운 단어 3개를 기억한다.'
      ]
    }
  };
  var WEEK_FULL = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  var WEEK_SHORT = ['일', '월', '화', '수', '목', '금', '토'];
  var SVG_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.5 9.5 17.5 19.5 6.5"/></svg>';
  var EMPTY_DAY = { c: [false, false, false, false, false], w: ['', '', ''] };

  var $ = function (id) { return document.getElementById(id); };
  var checksEl = $('checks');
  var wordRowsEl = $('wordRows');
  var checkCard = $('checkCard');
  var wordsCard = $('wordsCard');
  var savedTag = $('savedTag');
  var sheetWrap = $('sheetWrap');
  var sheetTitle = $('sheetTitle');
  var sheetBody = $('sheetBody');
  var sheetFoot = $('sheetFoot');
  var toastEl = $('toast');
  var modeBtns = Array.prototype.slice.call(document.querySelectorAll('.mode'));

  /* ── 날짜 도우미 ── */
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseDate(s) { var a = s.split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); }
  function todayStr() { return ymd(new Date()); }
  function shiftDate(s, days) { var d = parseDate(s); d.setDate(d.getDate() + days); return ymd(d); }
  function isFuture(s) { return s > todayStr(); }
  function monthLabel(y, m) { return y + '년 ' + (m + 1) + '월'; }

  /* ── 저장 ── */
  function normDay(d) {
    var c = (d && Array.isArray(d.c)) ? d.c.slice(0, COUNT) : [];
    while (c.length < COUNT) c.push(false);
    var w = (d && Array.isArray(d.w)) ? d.w.slice(0, 3) : [];
    while (w.length < 3) w.push('');
    return {
      c: c.map(Boolean),
      w: w.map(function (v) { return typeof v === 'string' ? v : ''; })
    };
  }

  function normItems(list, mode) {
    var out = [];
    for (var i = 0; i < COUNT; i++) {
      var v = (Array.isArray(list) && typeof list[i] === 'string') ? list[i].trim() : '';
      out.push(v || MODES[mode].items[i]);
    }
    return out;
  }

  function load() {
    var base = { v: 2, mode: null, items: {}, days: {} };
    MODE_ORDER.forEach(function (m) { base.items[m] = MODES[m].items.slice(); });

    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (!raw) return base;
    var data;
    try { data = JSON.parse(raw); } catch (e) { return base; }
    if (!data || typeof data !== 'object') return base;

    /* v1: items 배열 + days[날짜] = {c,w}  → 읽기(한글 떼기) 기록으로 옮긴다 */
    if (Array.isArray(data.items)) {
      base.items.read = normItems(data.items, 'read');
      base.mode = 'read';
    } else if (data.items && typeof data.items === 'object') {
      MODE_ORDER.forEach(function (m) {
        if (Array.isArray(data.items[m])) base.items[m] = normItems(data.items[m], m);
      });
    }

    if (data.days && typeof data.days === 'object') {
      Object.keys(data.days).forEach(function (k) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) return;
        var v = data.days[k];
        if (!v || typeof v !== 'object') return;
        var entry = {};
        if (v.play || v.read) {
          if (v.play) entry.play = normDay(v.play);
          if (v.read) entry.read = normDay(v.read);
        } else {
          entry.read = normDay(v); /* v1 */
        }
        base.days[k] = entry;
      });
    }

    if (data.mode === 'play' || data.mode === 'read') base.mode = data.mode;
    return base;
  }

  var state = load();

  /* 처음 여는 기기: 저장된 모드가 없으면, 한글 떼기 기록이 있으면 그쪽, 없으면 27개월 놀이 */
  function initialMode() {
    if (state.mode && MODES[state.mode]) return state.mode;
    var hasRead = Object.keys(state.days).some(function (k) {
      return state.days[k].read && countOf(state.days[k].read) > 0;
    });
    return hasRead ? 'read' : 'play';
  }

  function saveState() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 저장 공간이 없으면 조용히 넘어감 */ }
  }

  function dayOf(dateStr, create) {
    var entry = state.days[dateStr];
    if (!entry) {
      if (create === false) return EMPTY_DAY;
      entry = {};
      state.days[dateStr] = entry;
    }
    var d = entry[state.mode];
    if (!d) {
      if (create === false) return EMPTY_DAY;
      d = { c: [], w: ['', '', ''] };
      for (var i = 0; i < COUNT; i++) d.c.push(false);
      entry[state.mode] = d;
    }
    return d;
  }

  function countOf(d) { var n = 0; for (var i = 0; i < COUNT; i++) if (d && d.c[i]) n++; return n; }
  /* 연속 학습일은 두 모드를 합쳐서 센다 — 모드를 바꿔도 이어지도록 */
  function hasAnyMode(dateStr) {
    var e = state.days[dateStr];
    if (!e) return false;
    return MODE_ORDER.some(function (m) { return e[m] && countOf(e[m]) > 0; });
  }
  function itemsOf(mode) { return state.items[mode || state.mode]; }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ── 상태 ── */
  var sel = todayStr();
  var calMonth = null; /* {y, m} */
  var sheetKind = null;
  var wordTimer = null;
  var savedTimer = null;

  if (!state.mode) state.mode = initialMode();

  /* ── 화면 ── */
  function renderAll() {
    renderModes();
    renderDate();
    renderChecks();
    renderProgress();
    renderWords();
    renderStreak();
  }

  function renderModes() {
    modeBtns.forEach(function (btn) {
      var on = btn.getAttribute('data-mode') === state.mode;
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  function renderDate() {
    var d = parseDate(sel);
    $('dateLabel').textContent = (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WEEK_FULL[d.getDay()];
    var tag = $('dateTag');
    var today = todayStr();
    var text = sel === today ? '오늘' : sel === shiftDate(today, -1) ? '어제' : sel === shiftDate(today, 1) ? '내일' : '';
    tag.textContent = text;
    tag.hidden = !text;
  }

  function renderChecks() {
    var day = dayOf(sel, false);
    var locked = isFuture(sel);
    var items = itemsOf();
    checksEl.innerHTML = items.map(function (text, i) {
      return '<li><button class="checkrow" role="checkbox" aria-checked="' + (!!day.c[i]) + '" data-act="toggle" data-i="' + i + '">' +
        '<span class="box" aria-hidden="true">' + SVG_CHECK + '</span>' +
        '<span class="txt">' + esc(text) + '</span></button></li>';
    }).join('');
    checkCard.classList.toggle('locked', locked);
  }

  function renderProgress() {
    var n = countOf(dayOf(sel, false));
    var pct = Math.round(n / COUNT * 100);
    var locked = isFuture(sel);
    var d = parseDate(sel);
    var when = sel === todayStr() ? '오늘의 체크' : (d.getMonth() + 1) + '월 ' + d.getDate() + '일 체크';
    $('progLabel').textContent = when + ' ' + n + ' / ' + COUNT;
    $('progPct').textContent = pct + '%';
    $('barFill').style.width = pct + '%';
    checkCard.classList.toggle('done', n === COUNT);
    var note = $('headNote');
    if (locked) note.textContent = '아직 오지 않은 날';
    else if (n === COUNT) note.textContent = '다 채웠어요 ✓';
    else note.textContent = COUNT + '가지';
  }

  function renderWords() {
    var day = dayOf(sel, false);
    var locked = isFuture(sel);
    var ph = ['예: 가', '예: 나무', '예: 모자'];
    wordRowsEl.innerHTML = day.w.map(function (v, i) {
      return '<div class="wordrow"><span class="num" aria-hidden="true">' + (i + 1) + '</span>' +
        '<input class="wordinput" type="text" maxlength="30" value="' + esc(v) + '"' +
        ' placeholder="' + ph[i] + '" aria-label="오늘 배운 글자나 단어 ' + (i + 1) + '"' +
        (locked ? ' readonly' : '') + ' data-i="' + i + '"></div>';
    }).join('');
    wordsCard.classList.toggle('locked', locked);
    savedTag.textContent = '자동 저장';
    savedTag.classList.remove('on');
  }

  function renderStreak() {
    var n = 0;
    var d = new Date();
    if (!hasAnyMode(todayStr())) d.setDate(d.getDate() - 1);
    while (hasAnyMode(ymd(d)) && n < 3650) { n++; d.setDate(d.getDate() - 1); }
    $('streakNum').textContent = n;
    var el = $('streak');
    el.classList.toggle('zero', n === 0);
    el.setAttribute('aria-label', '연속 학습 ' + n + '일');
  }

  /* ── 토스트 ── */
  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2100);
  }

  function flashSaved() {
    savedTag.textContent = '저장됨';
    savedTag.classList.add('on');
    clearTimeout(savedTimer);
    savedTimer = setTimeout(function () {
      savedTag.textContent = '자동 저장';
      savedTag.classList.remove('on');
    }, 1600);
  }

  /* ── 모드 전환 ── */
  function setMode(mode) {
    if (!MODES[mode] || mode === state.mode) return;
    state.mode = mode;
    saveState();
    renderAll();
  }

  /* ── 체크 토글 ── */
  checksEl.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act="toggle"]');
    if (!btn) return;
    if (isFuture(sel)) { toast('아직 오지 않은 날이에요'); return; }
    var i = +btn.getAttribute('data-i');
    var day = dayOf(sel);
    var before = countOf(day);
    day.c[i] = !day.c[i];
    btn.setAttribute('aria-checked', day.c[i] ? 'true' : 'false');
    saveState();
    renderProgress();
    renderStreak();
    var after = countOf(day);
    if (after === COUNT && before !== COUNT) toast('5가지 모두 완료! 참 잘했어요 🌿');
  });

  /* ── 단어 메모 ── */
  wordRowsEl.addEventListener('input', function (e) {
    var inp = e.target.closest('.wordinput');
    if (!inp) return;
    if (isFuture(sel)) return;
    var day = dayOf(sel);
    day.w[+inp.getAttribute('data-i')] = inp.value;
    clearTimeout(wordTimer);
    wordTimer = setTimeout(function () { saveState(); flashSaved(); }, 320);
  });
  wordRowsEl.addEventListener('focusout', function (e) {
    var inp = e.target.closest('.wordinput');
    if (!inp) return;
    clearTimeout(wordTimer);
    saveState();
    flashSaved();
  });
  wordRowsEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.closest('.wordinput')) { e.preventDefault(); e.target.blur(); }
  });

  /* ── 시트 ── */
  function openSheet(kind, keepMonth) {
    sheetKind = kind;
    if (kind === 'calendar') {
      if (!keepMonth || !calMonth) {
        var d = parseDate(sel);
        calMonth = { y: d.getFullYear(), m: d.getMonth() };
      }
      renderCalendarSheet();
    } else if (kind === 'settings') {
      renderSettingsSheet();
    }
    sheetWrap.hidden = false;
    document.body.classList.add('noscroll');
    toastEl.classList.remove('show');
  }

  function closeSheet() {
    sheetWrap.hidden = true;
    document.body.classList.remove('noscroll');
    sheetKind = null;
  }

  function renderCalendarSheet() {
    var y = calMonth.y, m = calMonth.m;
    sheetTitle.textContent = '학습 달력';
    var first = new Date(y, m, 1);
    var lead = first.getDay();
    var days = new Date(y, m + 1, 0).getDate();
    var today = todayStr();
    var complete = 0, recorded = 0;

    var cells = '';
    for (var b = 0; b < lead; b++) cells += '<span class="calblank"></span>';
    for (var day = 1; day <= days; day++) {
      var ds = y + '-' + pad(m + 1) + '-' + pad(day);
      var entry = state.days[ds];
      var modeDay = entry && entry[state.mode];
      var n = modeDay ? countOf(modeDay) : 0;
      if (n === COUNT) complete++;
      if (n > 0) recorded++;
      var cls = 'calday';
      if (n === COUNT) cls += ' done';
      else if (n > 0) cls += ' part';
      if (ds === today) cls += ' today';
      if (ds === sel) cls += ' sel';
      if (isFuture(ds)) cls += ' future';
      var aria = (m + 1) + '월 ' + day + '일, ' + (n === 0 ? '기록 없음' : COUNT + '개 중 ' + n + '개 완료');
      cells += '<button class="' + cls + '" data-act="pickday" data-date="' + ds + '" aria-label="' + aria + '">' +
        '<span class="stamp">' + day + '</span>' +
        '<span class="ratio"><i style="width:' + Math.round(n / COUNT * 100) + '%"></i></span></button>';
    }

    var weekHead = WEEK_SHORT.map(function (w) { return '<span>' + w + '</span>'; }).join('');

    sheetBody.innerHTML =
      '<p class="cal-mode">' + (state.mode === 'play' ? '🧸' : '📖') + ' ' + MODES[state.mode].label + ' 기록</p>' +
      '<div class="cal-top">' +
        '<div class="cal-month">' + monthLabel(y, m) + '</div>' +
        '<div class="cal-navs">' +
          '<button class="icon-btn" data-act="calprev" aria-label="이전 달"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6 9 12l5.5 6"/></svg></button>' +
          '<button class="cal-today-btn" data-act="caltoday">오늘</button>' +
          '<button class="icon-btn" data-act="calnext" aria-label="다음 달"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 6 15 12l-5.5 6"/></svg></button>' +
        '</div>' +
      '</div>' +
      '<div class="cal-week">' + weekHead + '</div>' +
      '<div class="cal-grid">' + cells + '</div>' +
      '<div class="cal-head-note"><span>5/5 완료 <b>' + complete + '일</b></span><span>기록 있는 날 <b>' + recorded + '일</b></span></div>' +
      '<div class="legend"><span><i class="l-done"></i>5/5 완료</span><span><i class="l-part"></i>일부 완료</span><span><i class="l-today"></i>오늘</span></div>';
    sheetFoot.innerHTML = '';
  }

  function renderSettingsSheet() {
    var items = itemsOf();
    sheetTitle.textContent = '체크 항목 편집';
    sheetBody.innerHTML = '<p class="cal-mode">' + (state.mode === 'play' ? '🧸' : '📖') + ' ' + MODES[state.mode].label + '</p>' +
      '<p class="edit-note">아이 성장에 맞춰 문구를 바꿀 수 있어요. 다섯 칸을 비우면 그 모드의 기본 문구로 돌아가고, 이미 지난 날의 기록은 그대로 남아요. 모드마다 항목이 따로 저장돼요.</p>' +
      items.map(function (t, i) {
        return '<div class="editrow"><span class="num" aria-hidden="true">' + (i + 1) + '</span>' +
          '<input type="text" maxlength="60" value="' + esc(t) + '" aria-label="체크 항목 ' + (i + 1) + '" data-item="' + i + '"></div>';
      }).join('');
    sheetFoot.innerHTML =
      '<button class="btn" data-act="saveitems">저장</button>' +
      '<button class="btn btn-line" data-act="resetitems">기본 문구로 되돌리기</button>';
  }

  function saveItems() {
    var inputs = sheetBody.querySelectorAll('[data-item]');
    var next = [];
    for (var i = 0; i < COUNT; i++) {
      var v = inputs[i] ? inputs[i].value.trim() : '';
      next.push(v || MODES[state.mode].items[i]);
    }
    state.items[state.mode] = next;
    saveState();
    closeSheet();
    renderChecks();
    renderProgress();
    toast(MODES[state.mode].label + ' 항목을 저장했어요');
  }

  function resetItems() {
    sheetBody.querySelectorAll('[data-item]').forEach(function (inp, i) {
      inp.value = MODES[state.mode].items[i];
    });
    toast('기본 문구를 채웠어요 · 저장을 눌러 주세요');
  }

  /* ── 이벤트 ── */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act');
    switch (act) {
      case 'mode':
        setMode(el.getAttribute('data-mode'));
        break;
      case 'prev':
        sel = shiftDate(sel, -1);
        renderAll();
        break;
      case 'next':
        sel = shiftDate(sel, 1);
        renderAll();
        break;
      case 'calendar':
        openSheet('calendar');
        break;
      case 'settings':
        openSheet('settings');
        break;
      case 'closesheet':
        closeSheet();
        break;
      case 'calprev':
        calMonth = calMonth.m === 0 ? { y: calMonth.y - 1, m: 11 } : { y: calMonth.y, m: calMonth.m - 1 };
        renderCalendarSheet();
        break;
      case 'calnext':
        calMonth = calMonth.m === 11 ? { y: calMonth.y + 1, m: 0 } : { y: calMonth.y, m: calMonth.m + 1 };
        renderCalendarSheet();
        break;
      case 'caltoday':
        var t = parseDate(todayStr());
        calMonth = { y: t.getFullYear(), m: t.getMonth() };
        renderCalendarSheet();
        break;
      case 'pickday':
        sel = el.getAttribute('data-date');
        closeSheet();
        renderAll();
        break;
      case 'saveitems':
        saveItems();
        break;
      case 'resetitems':
        resetItems();
        break;
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !sheetWrap.hidden) closeSheet();
  });

  /* 날짜가 바뀌어 앱으로 돌아오면 '오늘'을 다시 계산
     (자정을 넘겨 앱을 다시 열면, 오늘을 보고 있던 경우 새 날짜로 따라간다) */
  var lastToday = todayStr();
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    var now = todayStr();
    if (now !== lastToday) {
      if (sel === lastToday) sel = now;
      lastToday = now;
      renderAll();
    } else if (sel === now) {
      renderDate();
    }
  });

  saveState();
  renderAll();

  /* ── 서비스 워커 ── */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* 오프라인 저장은 조용히 건너뜀 */ });
    });
  }
})();
