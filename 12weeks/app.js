/* 위대한 12주 — app.js
   · 12주 목표(STEP 1) · 주간 실행 계획(STEP 2) · 실행률·12주 스코어보드(STEP 3)
   · localStorage 자동 저장, JSON 내보내기/가져오기
   · 개인정보 없음 — 모든 기록은 사용자의 브라우저에만 남습니다. */
(function () {
  'use strict';

  var LS_KEY = 'ddiane12weeks.v1';   /* v1에 쓰던 키 그대로 — 저장해 둔 기록을 잃지 않으려고 이름은 바꾸지 않는다 */
  var VERSION = '2.1.0';
  var DAYS = ['월', '화', '수', '목', '금', '토', '일'];
  var WEEKS = 12;
  var RING_R = 42;
  var RING_C = 2 * Math.PI * RING_R;
  var PLAN_START = '2026-12-04';   /* 《위대한 12주》 1주차 시작일(금) */

  /* ───────── 12주 루틴 (2026-12-04 시작) ─────────
     매일 고정 10분 + 요일별 메인 미션 1개(15분 컷). 주말은 공부·SNS 휴식. */
  var ROUTINE_GOALS = [
    {
      title: '어니그램 성장',
      metric: '블로그 주 5편 · 릴스 주 1편',
      actions: [
        { title: '블로그 글 발행', when: '오전 · 5분', days: [0, 1, 2, 3, 4] },
        { title: '육아 블로거 댓글 5곳', when: '오전 · 3분', days: [0, 1, 2, 3, 4] }
      ]
    },
    {
      title: '내 컨디션 & 자기시간',
      metric: '물·영양제 매일 · 경제뉴스 주 5일',
      actions: [
        { title: '아침 물·영양제', when: '아침 · 2분', days: [0, 1, 2, 3, 4, 5, 6] },
        { title: '경제뉴스 읽기', when: '아침 · 3분', days: [0, 1, 2, 3, 4] },
        { title: '밤 물 + 마그네슘', when: '밤 9시 · 1분', days: [0, 1, 2, 3, 4, 5, 6] }
      ]
    }
  ];
  /* 요일별 메인 미션 — 하루 하나만, 15분 컷 */
  var MISSION = [
    { d: 0, title: '아띠 트니트니 · 사진 3장', sub: '11:20 수업 · 15분 컷' },
    { d: 1, title: '챗GPT 닷이랑 영어수다 / 북수다', sub: '10분 · 내 시간' },
    { d: 2, title: '인스타 릴스 1편 업로드', sub: '짧은 영상 하나 · 15분 컷' },
    { d: 3, title: '밀린 살림 1개만', sub: '냉장고 · 장보기 · 반품 중 1개' },
    { d: 4, title: '아띠랑 나들이 or 집콕 기록', sub: '사진 남기기 · 블로그 소재' },
    { d: 5, title: '띠용이 키리키 수업 · 공부·SNS 휴식', sub: '10:40 수업 · 나머지는 쉼', rest: true },
    { d: 6, title: '공부·SNS 휴식', sub: '여유 될 때 사진만', rest: true }
  ];

  var state = null;
  var sheetCtx = null;
  var toastTimer = null;
  var diaryTimer = null;

  /* ───────── 날짜 도우미 ───────── */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function parseDate(s) {
    var p = String(s).split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function addDays(d, n) {
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() + n);
    return x;
  }
  function dayName(d) { return DAYS[(d.getDay() + 6) % 7]; }
  function fmtMD(d) { return (d.getMonth() + 1) + '.' + d.getDate(); }
  function fmtMDW(d) { return fmtMD(d) + '(' + dayName(d) + ')'; }
  function fmtRange(a, b) { return fmtMD(a) + '(' + dayName(a) + ') ~ ' + fmtMDW(b); }
  function diffDays(a, b) {
    var x = new Date(a.getFullYear(), a.getMonth(), a.getDate());
    var y = new Date(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.round((y - x) / 86400000);
  }
  function weekStart(w) { return addDays(parseDate(state.start), (w - 1) * 7); }
  function weekEnd(w) { return addDays(weekStart(w), 6); }
  function currentWeek() {
    var diff = diffDays(parseDate(state.start), parseDate(todayStr()));
    if (diff < 0) return 1;
    return Math.min(WEEKS, Math.floor(diff / 7) + 1);
  }
  function isDateStr(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || ''); }
  function uid() { return 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function routineGoals() {
    return ROUTINE_GOALS.map(function (g) {
      return {
        id: uid(), title: g.title, metric: g.metric,
        actions: g.actions.map(function (a) {
          return { id: uid(), title: a.title, when: a.when, days: a.days.slice() };
        })
      };
    });
  }
  /* 없어진 실행 행동의 체크만 골라 지운다(남아 있는 기록은 그대로) */
  function pruneChecks() {
    var ids = {};
    state.goals.forEach(function (g) { g.actions.forEach(function (a) { ids[a.id] = 1; }); });
    Object.keys(state.done).forEach(function (k) {
      var p = k.split('|');
      if (!ids[p[1]]) delete state.done[k];
    });
  }

  /* ───────── 상태 ───────── */
  function blank() {
    return {
      v: 3, start: defaultStart(), goals: [], done: {}, mission: {}, memo: {}, selWeek: null,
      diary: {},   /* 'YYYY-MM-DD' → 하루 한 줄 */
      motto: {},   /* 'YYYY-MM' → 이달의 캐치프레이즈 */
      future: { v2027: '', acts: '' }   /* 2027년 12월 31일 미래의 나 */
    };
  }
  /* 처음 켠 날이 12주 시작일보다 뒤면 그날부터 시작한다 */
  function defaultStart() { return todayStr() > PLAN_START ? todayStr() : PLAN_START; }
  function normalize(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var out = blank();
    if (isDateStr(raw.start)) out.start = raw.start;
    if (Array.isArray(raw.goals)) {
      raw.goals.forEach(function (g) {
        if (!g || typeof g.title !== 'string' || !g.title.trim()) return;
        var acts = [];
        if (Array.isArray(g.actions)) {
          g.actions.forEach(function (a) {
            if (!a || typeof a.title !== 'string' || !a.title.trim()) return;
            var days = [];
            if (Array.isArray(a.days)) {
              a.days.forEach(function (d) {
                d = Number(d);
                if (d >= 0 && d <= 6 && days.indexOf(d) < 0) days.push(d);
              });
            }
            days.sort(function (x, y) { return x - y; });
            acts.push({
              id: a.id || uid(), title: String(a.title).slice(0, 50),
              when: String(a.when || '').slice(0, 14), days: days
            });
          });
        }
        out.goals.push({
          id: g.id || uid(),
          title: String(g.title).slice(0, 50),
          metric: String(g.metric || '').slice(0, 30),
          actions: acts
        });
      });
    }
    if (raw.done && typeof raw.done === 'object') {
      Object.keys(raw.done).forEach(function (k) { if (raw.done[k]) out.done[k] = 1; });
    }
    /* 요일 메인 미션 체크 — 키는 'w{주차}|{요일}' */
    if (raw.mission && typeof raw.mission === 'object') {
      Object.keys(raw.mission).forEach(function (k) {
        if (/^w\d{1,2}\|[0-6]$/.test(k) && raw.mission[k]) out.mission[k] = 1;
      });
    }
    if (raw.memo && typeof raw.memo === 'object') {
      Object.keys(raw.memo).forEach(function (k) {
        if (typeof raw.memo[k] === 'string' && raw.memo[k].trim()) out.memo[k] = raw.memo[k].slice(0, 200);
      });
    }
    if (Number.isInteger(raw.selWeek) && raw.selWeek >= 1 && raw.selWeek <= WEEKS) out.selWeek = raw.selWeek;
    /* 하루 한 줄 일기 · 이달의 캐치프레이즈 · 2027 미래의 나 (v2.1.0) */
    if (raw.diary && typeof raw.diary === 'object') {
      Object.keys(raw.diary).forEach(function (k) {
        if (!isDateStr(k)) return;
        var t = raw.diary[k];
        if (typeof t === 'string' && t.trim()) out.diary[k] = t.slice(0, 120);
      });
    }
    if (raw.motto && typeof raw.motto === 'object') {
      Object.keys(raw.motto).forEach(function (k) {
        if (!/^\d{4}-\d{2}$/.test(k)) return;
        var t = raw.motto[k];
        if (typeof t === 'string' && t.trim()) out.motto[k] = t.slice(0, 60);
      });
    }
    if (raw.future && typeof raw.future === 'object') {
      if (typeof raw.future.v2027 === 'string') out.future.v2027 = raw.future.v2027.slice(0, 180);
      if (typeof raw.future.acts === 'string') out.future.acts = raw.future.acts.slice(0, 600);
    }
    return out;
  }
  function load() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return null;
      return normalize(JSON.parse(raw));
    } catch (e) { return null; }
  }
  function save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); return true; }
    catch (e) { toast('저장 공간이 부족해 저장하지 못했어요'); return false; }
  }

  /* ───────── 계산 ───────── */
  function dkey(w, actionId, day) { return 'w' + w + '|' + actionId + '|' + day; }
  function mkey(w, day) { return 'w' + w + '|' + day; }
  function rate(w) {
    var planned = 0, done = 0;
    state.goals.forEach(function (g) {
      g.actions.forEach(function (a) {
        a.days.forEach(function (d) {
          planned++;
          if (state.done[dkey(w, a.id, d)]) done++;
        });
      });
    });
    /* 요일별 메인 미션 7칸도 그 주의 실행 계획에 들어간다 */
    MISSION.forEach(function (m) {
      planned++;
      if (state.mission[mkey(w, m.d)]) done++;
    });
    return { planned: planned, done: done, pct: planned ? Math.round((done / planned) * 100) : 0 };
  }
  function totalChecks() { return Object.keys(state.done).length + Object.keys(state.mission).length; }

  /* ───────── 하루 한 줄 · 월간 그래프 도우미 ───────── */
  function monthKeyOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
  function monthLabel(d) { return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월'; }
  function daysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }   /* m: 0~11 */
  /* 그 날짜에 계획된 칸 수 / 실제로 체크한 칸 수 (요일 메인 미션 포함) */
  function dayStats(dstr) {
    var out = { planned: 0, done: 0 };
    if (!isDateStr(dstr)) return out;
    var d = parseDate(dstr);
    var diff = diffDays(parseDate(state.start), d);
    if (diff < 0 || diff >= WEEKS * 7) return out;
    var w = Math.floor(diff / 7) + 1;
    var ti = (d.getDay() + 6) % 7;
    state.goals.forEach(function (g) {
      g.actions.forEach(function (a) {
        if (a.days.indexOf(ti) < 0) return;
        out.planned++;
        if (state.done[dkey(w, a.id, ti)]) out.done++;
      });
    });
    out.planned++;
    if (state.mission[mkey(w, ti)]) out.done++;
    return out;
  }
  function monthStats(now) {
    var y = now.getFullYear(), m = now.getMonth(), n = daysInMonth(y, m);
    var total = 0, days = 0, diaryN = 0;
    for (var i = 1; i <= n; i++) {
      var ds = y + '-' + pad(m + 1) + '-' + pad(i);
      var st = dayStats(ds);
      total += st.done;
      if (i <= now.getDate() && st.planned) days++;
      if (state.diary[ds]) diaryN++;
    }
    return { total: total, days: days, diaryN: diaryN, todayDone: dayStats(todayStr()).done };
  }
  /* 아침 → 오전 → 밤 순으로 보여 준다 */
  function whenRank(s) {
    s = String(s || '');
    if (s.indexOf('아침') === 0) return 0;
    if (s.indexOf('오전') === 0) return 1;
    if (s.indexOf('밤') === 0) return 2;
    return 1.5;
  }
  function findGoal(id) {
    for (var i = 0; i < state.goals.length; i++) if (state.goals[i].id === id) return state.goals[i];
    return null;
  }
  function findAction(g, id) {
    for (var i = 0; i < g.actions.length; i++) if (g.actions[i].id === id) return g.actions[i];
    return null;
  }

  /* ───────── 유틸 ───────── */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function $(sel) { return document.querySelector(sel); }
  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2100);
  }

  /* ───────── 시트 ───────── */
  function openSheet(title, body, foot, after) {
    $('#sheetTitle').textContent = title;
    $('#sheetBody').innerHTML = body;
    $('#sheetFoot').innerHTML = foot || '';
    var wrap = $('#sheetWrap');
    wrap.hidden = false;
    document.body.classList.add('noscroll');
    requestAnimationFrame(function () { wrap.classList.add('show'); });
    if (after) setTimeout(after, 80);
  }
  function closeSheet() {
    var wrap = $('#sheetWrap');
    if (!wrap || wrap.hidden) return;
    wrap.classList.remove('show');
    document.body.classList.remove('noscroll');
    setTimeout(function () { wrap.hidden = true; }, 220);
    sheetCtx = null;
  }
  function confirmSheet(title, msg, okText, onOk) {
    openSheet(title,
      '<p class="sheet-sub">' + msg + '</p>',
      '<button class="btn danger-soft" data-act="confirmok">' + esc(okText) + '</button>' +
      '<button class="btn btn-ghost" data-act="closesheet">그만두기</button>');
    sheetCtx = { onOk: onOk };
  }

  /* ───────── 목표 시트 ───────── */
  function openGoalSheet(id) {
    var g = id ? findGoal(id) : null;
    openSheet(g ? '목표 수정' : '목표 추가',
      '<label class="fld"><span>목표</span>' +
      '<input id="fTitle" maxlength="50" autocomplete="off" placeholder="예: 주 3회 30분 운동하기" value="' + (g ? esc(g.title) : '') + '"></label>' +
      '<label class="fld"><span>완료 기준 (숫자)</span>' +
      '<input id="fMetric" maxlength="30" autocomplete="off" placeholder="예: 주 3회 · 30분 이상" value="' + (g ? esc(g.metric) : '') + '"></label>' +
      '<p class="fld-hint">숫자를 적어 두면 매주 실행률이 목표에 맞는지 보기 쉬워요.</p>',
      '<button class="btn" data-act="savegoal" data-id="' + (g ? g.id : '') + '">' + (g ? '저장' : '목표 추가하기') + '</button>' +
      (g ? '<button class="btn danger-soft" data-act="askdelgoal" data-id="' + g.id + '">목표 삭제</button>' : '') +
      '<button class="btn btn-ghost" data-act="closesheet">닫기</button>',
      function () { var el = $('#fTitle'); if (el) el.focus(); });
    sheetCtx = { kind: 'goal', id: g ? g.id : null };
  }

  /* ───────── 실행 행동 시트 ───────── */
  function openActionSheet(goalId, actionId) {
    var g = findGoal(goalId);
    if (!g) return;
    var a = actionId ? findAction(g, actionId) : null;
    var days = a ? a.days.slice() : [];
    var chips = '';
    for (var i = 0; i < 7; i++) {
      chips += '<button type="button" data-act="tgday" data-d="' + i + '" class="' + (days.indexOf(i) >= 0 ? 'on' : '') + '" aria-pressed="' + (days.indexOf(i) >= 0) + '">' + DAYS[i] + '</button>';
    }
    openSheet(a ? '실행 행동 수정' : '실행 행동 추가',
      '<p class="sheet-sub">“' + esc(g.title) + '” 목표를 위해 이번 주에 할 일을 적고, 실행할 요일을 골라 주세요.</p>' +
      '<label class="fld"><span>실행 행동</span>' +
      '<input id="fAction" maxlength="50" autocomplete="off" placeholder="예: 30분 빠르게 걷기" value="' + (a ? esc(a.title) : '') + '"></label>' +
      '<label class="fld"><span>시간 메모 (선택)</span>' +
      '<input id="fWhen" maxlength="14" autocomplete="off" placeholder="예: 아침 · 2분" value="' + (a ? esc(a.when || '') : '') + '"></label>' +
      '<div class="fld"><span>실행 요일</span><div class="daypick" id="dayPick">' + chips + '</div></div>',
      '<button class="btn" data-act="saveaction" data-g="' + g.id + '" data-id="' + (a ? a.id : '') + '">' + (a ? '저장' : '행동 추가하기') + '</button>' +
      (a ? '<button class="btn danger-soft" data-act="askdelaction" data-g="' + g.id + '" data-id="' + a.id + '">행동 삭제</button>' : '') +
      '<button class="btn btn-ghost" data-act="closesheet">닫기</button>',
      function () { var el = $('#fAction'); if (el) el.focus(); });
    sheetCtx = { kind: 'action', gid: g.id, aid: a ? a.id : null, days: days };
  }

  /* ───────── 하루 한 줄 수정 시트 ───────── */
  function openDiarySheet(ds) {
    if (!isDateStr(ds)) return;
    var v = state.diary[ds] || '';
    openSheet(fmtMDW(parseDate(ds)) + ' 한 줄',
      '<p class="sheet-sub">그날 가장 기억에 남는 순간을 한 줄로 적어 두세요.</p>' +
      '<label class="fld"><span>한 줄 일기</span>' +
      '<textarea id="fDiary" maxlength="120" placeholder="한 줄이면 충분해요">' + esc(v) + '</textarea></label>',
      '<button class="btn" data-act="savediary" data-d="' + ds + '">저장</button>' +
      (v ? '<button class="btn danger-soft" data-act="deldiary" data-d="' + ds + '">지우기</button>' : '') +
      '<button class="btn btn-ghost" data-act="closesheet">닫기</button>');
    setTimeout(function () {
      var el = $('#fDiary');
      if (el) { el.focus(); el.selectionStart = el.value.length; }
    }, 90);
  }

  /* ───────── 렌더 : 헤더·탭 ───────── */
  function renderHeader() {
    var sub = $('#brandSub');
    if (!state.goals.length) {
      sub.textContent = '먼저 12주 목표를 정해 보세요';
      return;
    }
    var acts = 0;
    state.goals.forEach(function (g) { acts += g.actions.length; });
    sub.textContent = '목표 ' + state.goals.length + '개 · 행동 ' + acts + '개 · ' + currentWeek() + '주차 진행 중';
  }
  function renderTabs() {
    var btns = document.querySelectorAll('#tabbar button');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-tab') === state.tab;
      btns[i].classList.toggle('on', on);
      btns[i].setAttribute('aria-current', on ? 'page' : 'false');
    }
  }
  function render() {
    document.querySelectorAll('.view').forEach(function (v) {
      v.classList.toggle('active', v.id === 'view-' + state.tab);
    });
    if (state.tab === 'goal') renderGoal();
    else if (state.tab === 'week') renderWeek();
    else if (state.tab === 'log') renderLog();
    else if (state.tab === 'all') renderAll();
    else renderSet();
    renderHeader();
    renderTabs();
  }

  /* ───────── 렌더 : STEP 1 목표 ───────── */
  function renderGoal() {
    var h = '';
    h += '<div class="step-head"><span class="step-badge">STEP 1</span>' +
      '<h2>이번 12주 목표</h2>' +
      '<p class="step-desc">12주 동안 이루고 싶은 것을 5개 안에서 골라 보세요. 완료 기준에 숫자를 넣으면 매주 채점이 쉬워요.</p></div>';

    var cw = currentWeek();
    var s1 = weekStart(1), e1 = weekEnd(1), s12 = weekStart(12), e12 = weekEnd(12);
    var dayIn = diffDays(parseDate(state.start), parseDate(todayStr())) % 7 + 1;
    h += '<div class="card startcard">' +
      '<div class="card-head"><h3>12주 시작일</h3><span class="pill-soft">1주차 기준</span></div>' +
      '<input type="date" id="startDate" class="datefield" value="' + state.start + '">' +
      '<div class="startlines">' +
      '<div><span>1주차</span><b>' + fmtRange(s1, e1) + '</b></div>' +
      '<div><span>12주차</span><b>' + fmtRange(s12, e12) + '</b></div>' +
      '<div><span>지금</span><b>' + cw + '주차</b><em>' +
      (diffDays(parseDate(state.start), parseDate(todayStr())) < 0 ? '아직 시작 전' : '12주 중 · ' + dayIn + '일째') +
      '</em></div>' +
      '</div>' +
      '<p class="hint">시작일을 바꾸면 12주 주차 날짜가 다시 계산돼요. 체크 기록은 주차에 그대로 남아요.</p>' +
      '</div>';

    h += '<div class="card routinecard">' +
      '<div class="card-head"><h3>이번 12주 루틴</h3><span class="pill-soft">매일 10분 + 하루 1개</span></div>' +
      '<div class="rgroup"><b>매일 고정</b>' +
      '<div class="rline"><span class="rtag">아침</span><span>물·영양제 + 경제뉴스 읽기</span></div>' +
      '<div class="rline"><span class="rtag">오전</span><span>어니그램 블로그 발행 + 댓글 5곳</span></div>' +
      '<div class="rline"><span class="rtag">밤 9시</span><span>물 + 마그네슘</span></div>' +
      '</div>' +
      '<div class="rgroup"><b>요일 메인 · 15분 컷</b>' +
      MISSION.map(function (m) {
        return '<div class="rline"><span class="rtag">' + DAYS[m.d] + '</span><span>' + esc(m.title) + '</span></div>';
      }).join('') +
      '</div>' +
      '<p class="hint">요일 메인 미션은 ‘이번 주’ 탭에서 톡 체크해요. 목표·행동은 아래에서 고칠 수 있어요.</p>' +
      '</div>';

    var n = state.goals.length;
    h += '<div class="sec-head"><h2>목표 <span class="cnt">' + n + '/5</span></h2>' +
      '<button class="mini wide" data-act="addgoal">＋ 목표 추가</button></div>';

    if (!n) {
      h += '<div class="card emptybox">' +
        '<div class="emoji">🌱</div>' +
        '<h4>아직 목표가 없어요</h4>' +
        '<p>12주 동안의 목표를 1~5개 적어 보세요.<br>지금 쓰는 루틴을 그대로 불러와도 돼요.</p>' +
        '<div class="examples"><span>어니그램 성장</span><span>내 컨디션</span><span>매일 10분</span></div>' +
        '<button class="btn" data-act="applyroutine">12주 루틴 불러오기</button>' +
        '<button class="btn btn-line" data-act="addgoal">내 목표 직접 쓰기</button>' +
        '</div>';
    } else {
      h += '<div class="goallist">';
      state.goals.forEach(function (g, i) {
        var planned = 0;
        g.actions.forEach(function (a) { planned += a.days.length; });
        h += '<div class="gcard">' +
          '<span class="gno">' + (i + 1) + '</span>' +
          '<div class="gcard-main"><h4>' + esc(g.title) + '</h4>' +
          '<p>' + (g.metric ? '🎯 ' + esc(g.metric) + ' · ' : '') +
          '행동 <b>' + g.actions.length + '</b>개 · 주간 체크 <b>' + planned + '</b>칸</p></div>' +
          '<button class="mini" data-act="editgoal" data-id="' + g.id + '" aria-label="목표 수정">✏️</button>' +
          '</div>';
      });
      h += '</div>';
      if (n > 5) h += '<p class="hint">목표가 5개를 넘으면 매주 체크할 양이 많아져요. 3~5개를 권해요.</p>';
      h += '<div class="row2">' +
        '<button class="btn btn-ghost sm" data-act="applyroutine">루틴 불러오기</button>' +
        '<button class="btn btn-ghost sm" data-act="clearall">전체 지우기</button>' +
        '</div>';
    }
    $('#view-goal').innerHTML = h;
  }

  /* ───────── 렌더 : STEP 2·3 이번 주 ───────── */
  function weekStrip(w) {
    var cw = currentWeek();
    var h = '<div class="weekstrip" id="weekStrip" role="tablist" aria-label="주차 선택">';
    for (var i = 1; i <= WEEKS; i++) {
      var r = rate(i);
      var cls = 'wchip';
      if (r.planned && r.pct > 0) cls += ' ' + (r.pct >= 85 ? 'full' : 'part');
      if (i === cw) cls += ' cur';
      if (i === w) cls += ' on';
      h += '<button class="' + cls + '" role="tab" aria-selected="' + (i === w) + '" aria-label="' + i + '주차" data-act="pickweek" data-w="' + i + '">' +
        '<b>' + i + '주</b><i aria-hidden="true"></i></button>';
    }
    return h + '</div>';
  }
  function ringHTML(r) {
    var pct = r.planned ? r.pct : 0;
    var off = RING_C * (1 - pct / 100);
    return '<div class="ring">' +
      '<svg width="110" height="110" viewBox="0 0 110 110" aria-hidden="true">' +
      '<defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#7ADFBE"/><stop offset="1" stop-color="#2FB48C"/></linearGradient></defs>' +
      '<circle cx="55" cy="55" r="' + RING_R + '" fill="none" stroke="#E9F4F0" stroke-width="10"/>' +
      '<circle cx="55" cy="55" r="' + RING_R + '" fill="none" stroke="url(#ringGrad)" stroke-width="10" stroke-linecap="round" ' +
      'stroke-dasharray="' + RING_C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/>' +
      '</svg>' +
      '<div class="val">' + (r.planned ? r.pct : '—') + (r.planned ? '<small>%</small>' : '') + '</div>' +
      '</div>';
  }
  function todayCardHTML(w) {
    var now = new Date();
    var ti = (now.getDay() + 6) % 7;
    var items = [];
    state.goals.forEach(function (g) {
      g.actions.forEach(function (a) {
        if (a.days.indexOf(ti) >= 0) items.push({ g: g, a: a });
      });
    });
    items.sort(function (x, y) { return whenRank(x.a.when) - whenRank(y.a.when); });

    var mi = null;
    for (var m = 0; m < MISSION.length; m++) if (MISSION[m].d === ti) mi = MISSION[m];
    var mOn = mi ? !!state.mission[mkey(w, ti)] : false;

    var h = '<div class="card todaycard"><div class="card-head"><h3>오늘 할 일 <span class="muted">' + fmtMDW(now) + '</span></h3>' +
      '<span class="pill">' + (items.length + (mi ? 1 : 0)) + '개</span></div>';

    if (mi) {
      h += '<div class="missiontoday' + (mOn ? ' on' : '') + (mi.rest ? ' rest' : '') + '">' +
        '<button class="tick' + (mOn ? ' on' : '') + '" data-act="mission" data-w="' + w + '" data-d="' + ti + '" ' +
        'aria-pressed="' + mOn + '" aria-label="오늘의 메인 미션 완료 체크">' + (mOn ? '✓' : '') + '</button>' +
        '<div class="mtbody"><span class="mthead">오늘의 메인 미션 · 15분 컷</span>' +
        '<p>' + esc(mi.title) + '</p><em>' + esc(mi.sub) + '</em></div></div>';
    }

    if (!items.length) {
      h += '<p class="empty-line">오늘은 고정 루틴이 없어요.</p>';
    } else {
      h += '<ul class="todaylist">';
      items.forEach(function (it) {
        var k = dkey(w, it.a.id, ti);
        var on = !!state.done[k];
        h += '<li' + (on ? ' class="on"' : '') + '>' +
          '<button class="tick' + (on ? ' on' : '') + '" data-act="done" data-w="' + w + '" data-a="' + it.a.id + '" data-d="' + ti + '" ' +
          'aria-pressed="' + on + '" aria-label="' + esc(it.a.title) + ' 완료 체크">' + (on ? '✓' : '') + '</button>' +
          '<div class="tinfo2"><p>' + esc(it.a.title) + (it.a.when ? ' <span class="whenchip">' + esc(it.a.when) + '</span>' : '') +
          '</p><span>' + esc(it.g.title) + '</span></div></li>';
      });
      h += '</ul>';
    }
    return h + '</div>';
  }

  /* 요일별 메인 미션 — 월~일 한 줄씩, 오늘은 표시 */
  function missionCardHTML(w) {
    var now = new Date();
    var ti = (now.getDay() + 6) % 7;
    var doneN = 0;
    MISSION.forEach(function (m) { if (state.mission[mkey(w, m.d)]) doneN++; });
    var h = '<div class="card missioncard">' +
      '<div class="card-head"><h3>요일별 메인 미션</h3><span class="pill">' + doneN + '/7</span></div>' +
      '<p class="mlead">하루에 <b>하나만</b>, 15분 컷이면 충분해요. 주말은 공부·SNS 쉬는 날이에요.</p>' +
      '<ul class="mlist">';
    MISSION.forEach(function (m) {
      var on = !!state.mission[mkey(w, m.d)];
      var isToday = (m.d === ti && w === currentWeek());
      h += '<li class="' + (on ? 'on ' : '') + (isToday ? 'today ' : '') + (m.rest ? 'rest' : '') + '">' +
        '<span class="mday">' + DAYS[m.d] + '</span>' +
        '<div class="mbody"><p>' + esc(m.title) + (isToday ? ' <span class="mtoday">오늘</span>' : '') +
        '</p><span>' + esc(m.sub) + '</span></div>' +
        '<button class="tick' + (on ? ' on' : '') + '" data-act="mission" data-w="' + w + '" data-d="' + m.d + '" ' +
        'aria-pressed="' + on + '" aria-label="' + DAYS[m.d] + '요일 메인 미션 완료 체크">' + (on ? '✓' : '') + '</button>' +
        '</li>';
    });
    return h + '</ul></div>';
  }
  function actionHTML(g, a, w) {
    var h = '<div class="actcard">';
    h += '<div class="ahead"><p class="aname">' + esc(a.title) +
      (a.when ? ' <span class="whenchip">' + esc(a.when) + '</span>' : '') + '</p>' +
      '<button class="mini" data-act="editaction" data-g="' + g.id + '" data-a="' + a.id + '" aria-label="실행 행동 수정">⋯</button></div>';
    h += '<div class="arow"><span class="alabel">이번 주 완료' + (a.days.length ? ' <em>· 탭해서 체크</em>' : '') + '</span><div class="dchecks">';
    if (!a.days.length) {
      h += '<span class="nodays">아래에서 요일을 먼저 골라 주세요</span>';
    } else {
      a.days.forEach(function (di) {
        var on = !!state.done[dkey(w, a.id, di)];
        h += '<button class="dcheck' + (on ? ' on' : '') + '" data-act="done" data-w="' + w + '" data-a="' + a.id + '" data-d="' + di + '" ' +
          'aria-pressed="' + on + '" aria-label="' + DAYS[di] + '요일 완료 체크">' + DAYS[di] + '</button>';
      });
    }
    h += '</div></div>';
    h += '<div class="arow"><span class="alabel">실행 요일 <em>· 계획</em></span><div class="dchips">';
    for (var i = 0; i < 7; i++) {
      var pon = a.days.indexOf(i) >= 0;
      h += '<button class="dchip' + (pon ? ' on' : '') + '" data-act="plan" data-g="' + g.id + '" data-a="' + a.id + '" data-d="' + i + '" ' +
        'aria-pressed="' + pon + '" aria-label="' + DAYS[i] + '요일 ' + (pon ? '해제' : '배치') + '">' + DAYS[i] + '</button>';
    }
    h += '</div></div></div>';
    return h;
  }
  function goalBlockHTML(g, i, w) {
    var h = '<div class="goalblock">' +
      '<div class="ghead"><span class="gno">' + (i + 1) + '</span><div>' +
      '<h3>' + esc(g.title) + '</h3>' +
      '<p class="gmetric' + (g.metric ? '' : ' empty') + '">' + (g.metric ? '🎯 ' + esc(g.metric) : '완료 기준을 적어 두면 더 좋아요') + '</p>' +
      '</div></div>';
    if (!g.actions.length) {
      h += '<p class="empty-line">이 목표의 실행 행동을 하나 적어 보세요. (예: 30분 빠르게 걷기)</p>';
    }
    g.actions.forEach(function (a) { h += actionHTML(g, a, w); });
    h += '<button class="addaction" data-act="addaction" data-g="' + g.id + '">＋ 실행 행동 추가</button>';
    return h + '</div>';
  }
  function memoHTML(w) {
    var val = state.memo[w] || '';
    return '<div class="card memocard"><div class="card-head"><h3>이번 주 회고</h3><span class="muted">한 줄이면 충분해요</span></div>' +
      '<textarea id="memoInput" maxlength="120" placeholder="잘한 것 하나, 다음 주에 바꿀 것 하나">' + esc(val) + '</textarea>' +
      '<div class="memofoot"><span id="memoCount">' + val.length + '/120</span></div></div>';
  }

  function renderWeek() {
    var w = state.selWeek || currentWeek();
    state.selWeek = w;
    var cw = currentWeek();
    var r = rate(w);
    var h = '';
    h += weekStrip(w);
    h += '<div class="weekhead"><div>' +
      '<span class="step-badge">STEP 2 · 3</span>' +
      '<h2 class="wtitle">' + w + '주차' + (w === cw ? '<span class="pill-now">이번 주</span>' : '') + '</h2>' +
      '<p class="wdate">' + fmtRange(weekStart(w), weekEnd(w)) + (w < cw ? ' · 지난 주' : (w > cw ? ' · 앞으로' : '')) + '</p>' +
      '</div></div>';

    h += '<div class="card gaugecard">' + ringHTML(r) +
      '<div class="ginfo"><p class="glabel">주간 실행률</p>' +
      '<p class="gsub">' + (r.planned ? (r.planned + '칸 중 ' + r.done + '칸 완료') : '아직 계획된 실행이 없어요') + '</p>' +
      (r.planned && r.pct >= 85 ? '<div class="trophy">🏆 목표 달성권!</div>'
        : (r.planned ? '<div class="tinfo">85% 이상이면 🏆 목표 달성권</div>' : '<div class="tinfo">목표 아래에서 요일을 골라 계획해 보세요</div>')) +
      '</div></div>';

    if (w === cw && state.goals.length) h += todayCardHTML(w);
    if (w === cw) h += diaryTodayHTML();
    h += missionCardHTML(w);

    if (!state.goals.length) {
      h += '<div class="card goals-empty"><p>먼저 이번 12주의 목표를 정해 주세요.</p>' +
        '<button class="btn" data-act="tab" data-tab="goal">목표 정하러 가기</button></div>';
    } else {
      state.goals.forEach(function (g, i) { h += goalBlockHTML(g, i, w); });
      h += '<button class="btn btn-line addgoal-wide" data-act="addgoal">＋ 목표 더 추가</button>';
    }

    if (state.goals.length) h += memoHTML(w);
    $('#view-week').innerHTML = h;

    var strip = $('#weekStrip');
    var chip = strip && strip.querySelector('.wchip.on');
    if (strip && chip) {
      strip.scrollLeft = chip.offsetLeft - strip.clientWidth / 2 + chip.offsetWidth / 2;
    }
  }

  /* ───────── 하루 한 줄 일기 (이번 주 화면) ───────── */
  function diaryTodayHTML() {
    var ds = todayStr();
    var d = parseDate(ds);
    var v = state.diary[ds] || '';
    return '<div class="card diarycard">' +
      '<div class="card-head"><h3>오늘 가장 기억에 남는 순간</h3><span class="muted">' + fmtMDW(d) + '</span></div>' +
      '<input id="diaryToday" class="diaryinput" maxlength="120" autocomplete="off" ' +
      'placeholder="한 줄이면 충분해요 · 아이가 한 말, 내가 웃은 순간" value="' + esc(v) + '">' +
      '<div class="diaryfoot"><span id="diaryCount">' + v.length + '/120</span>' +
      '<button class="linkbtn" data-act="tab" data-tab="log">이번 달 일기 보기 →</button></div>' +
      '</div>';
  }

  /* ───────── 월간 꺾은선 그래프 (SVG) ───────── */
  function chartSVG(now) {
    var y = now.getFullYear(), m = now.getMonth(), n = daysInMonth(y, m), today = now.getDate();
    var W = 340, H = 188, L = 26, R = 8, T = 12, B = 26;
    var pw = W - L - R, ph = H - T - B;
    var pts = [], plannedMax = 0, doneMax = 0, i, ds, st;
    var startD = parseDate(state.start);
    for (i = 1; i <= n; i++) {
      ds = y + '-' + pad(m + 1) + '-' + pad(i);
      st = dayStats(ds);
      if (st.planned > plannedMax) plannedMax = st.planned;
      /* 12주 시작일 이전과 오늘 이후는 점을 찍지 않는다 */
      if (parseDate(ds) < startD) continue;
      if (i <= today) {
        if (st.done > doneMax) doneMax = st.done;
        pts.push({ i: i, v: st.done });
      }
    }
    var yMax = Math.max(4, Math.ceil(Math.max(plannedMax, doneMax) / 2) * 2);
    function px(i) { return L + (n > 1 ? (i - 1) / (n - 1) * pw : pw / 2); }
    function py(v) { return T + ph - (v / yMax) * ph; }
    var g = [];
    /* 가로 눈금 0 / 절반 / 최대 */
    [0, yMax / 2, yMax].forEach(function (v) {
      g.push('<line x1="' + L + '" y1="' + py(v).toFixed(1) + '" x2="' + (L + pw) + '" y2="' + py(v).toFixed(1) + '" ' +
        'stroke="' + (v === 0 ? '#C6DAD3' : '#E4EFEA') + '"' + (v === 0 ? '' : ' stroke-dasharray="3 3"') + '/>');
      g.push('<text x="' + (L - 5) + '" y="' + (py(v) + 3).toFixed(1) + '" text-anchor="end" class="chax">' + v + '</text>');
    });
    /* 세로 격자 5일마다 */
    for (i = 1; i <= n; i++) {
      if ((i - 1) % 5 !== 0) continue;
      g.push('<line x1="' + px(i).toFixed(1) + '" y1="' + T + '" x2="' + px(i).toFixed(1) + '" y2="' + (T + ph) + '" stroke="#F1F7F4"/>');
    }
    /* 날짜 눈금 — 겹치지 않게 골라서 표시 */
    var labels = [1];
    [10, 20, 30, n].forEach(function (d) { if (d <= n && labels.indexOf(d) < 0) labels.push(d); });
    labels = labels.filter(function (d) { return d === today || Math.abs(d - today) > 1; });
    labels.push(today);
    labels.sort(function (a, b) { return a - b; });
    var keep = [];
    labels.forEach(function (d) {
      if (!keep.length || d - keep[keep.length - 1] >= 3) keep.push(d);
      else if (d === today) keep[keep.length - 1] = d;
    });
    keep.forEach(function (d) {
      g.push('<text x="' + px(d).toFixed(1) + '" y="' + (T + ph + 13) + '" text-anchor="middle" class="chax' + (d === today ? ' chon' : '') + '">' + d + '</text>');
    });
    /* 오늘 세로선 */
    g.push('<line x1="' + px(today).toFixed(1) + '" y1="' + T + '" x2="' + px(today).toFixed(1) + '" y2="' + (T + ph) + '" stroke="#BFE8D9" stroke-dasharray="2 3"/>');
    /* 선 + 점 */
    if (pts.length > 1) {
      g.push('<polyline fill="none" stroke="#2FB48C" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="' +
        pts.map(function (p) { return px(p.i).toFixed(1) + ',' + py(p.v).toFixed(1); }).join(' ') + '"/>');
    }
    pts.forEach(function (p) {
      var last = (p.i === today);
      g.push('<circle cx="' + px(p.i).toFixed(1) + '" cy="' + py(p.v).toFixed(1) + '" r="' + (last ? 4 : 2.8) + '" ' +
        'fill="' + (last ? '#1E8A6B' : '#fff') + '" stroke="#2FB48C" stroke-width="' + (last ? 2 : 1.6) + '"/>');
    });
    if (pts.length) {
      var lastP = pts[pts.length - 1];
      g.push('<text x="' + px(lastP.i).toFixed(1) + '" y="' + (py(lastP.v) - 9).toFixed(1) + '" text-anchor="middle" class="chval">' + lastP.v + '</text>');
    }
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="이번 달 날짜별 실천 개수 꺾은선 그래프">' + g.join('') + '</svg>';
  }

  /* ───────── 이번 달 한 줄 모아보기 ───────── */
  function monthDiaryHTML(now) {
    var y = now.getFullYear(), m = now.getMonth(), n = daysInMonth(y, m), items = '';
    for (var i = n; i >= 1; i--) {
      var ds = y + '-' + pad(m + 1) + '-' + pad(i);
      if (!state.diary[ds]) continue;
      items += '<li><button class="ditem" data-act="editdiary" data-d="' + ds + '">' +
        '<b>' + fmtMDW(parseDate(ds)) + '</b><span>' + esc(state.diary[ds]) + '</span></button></li>';
    }
    if (!items) return '<p class="empty-line">아직 이번 달 한 줄이 없어요. ‘이번 주’ 탭에서 오늘 한 줄을 적어 보세요.</p>';
    return '<ul class="dlist">' + items + '</ul>';
  }

  /* ───────── 2027 미래의 나 카드 ───────── */
  function futureCardHTML() {
    var f = state.future || {};
    return '<details class="card futurecard" open>' +
      '<summary><span class="femoji" aria-hidden="true">🌅</span>' +
      '<div class="fstext"><b>2027년 12월 31일, 미래의 나</b>' +
      '<em>1년 뒤의 나를 먼저 그려 두면 오늘 할 일이 선명해져요</em></div><i class="chev" aria-hidden="true">▾</i></summary>' +
      '<div class="fbody">' +
      '<label class="fld"><span>그날의 나는 어떤 모습인가요?</span>' +
      '<textarea id="futureV" maxlength="180" placeholder="예: 아이들과 웃으며 아침을 먹고, 오후엔 내 글을 쓰고 있다">' + esc(f.v2027 || '') + '</textarea></label>' +
      '<label class="fld"><span>그날까지 매일 반복했을 행동 5개</span>' +
      '<textarea id="futureActs" class="tall" maxlength="600" placeholder="한 줄에 하나씩&#10;예: 아침 물 한 잔 + 영양제 (2분)&#10;예: 블로그 글 1편 초안 쓰기 (10분)">' + esc(f.acts || '') + '</textarea></label>' +
      '<p class="hint">여기 적은 행동은 ‘목표’ 탭에서 실행 행동으로 옮겨 담을 수 있어요.</p>' +
      '</div></details>';
  }

  /* ───────── 렌더 : 기록(한 줄 일기 · 그래프 · 미래의 나) ───────── */
  function renderLog() {
    var now = new Date();
    var mk = monthKeyOf(now);
    var motto = state.motto[mk] || '';
    var stats = monthStats(now);
    var h = '<div class="step-head"><span class="step-badge">기록</span><h2>한 줄 일기와 그래프</h2>' +
      '<p class="step-desc">오늘 체크한 만큼 그래프가 올라가고, 한 줄 일기가 이번 달 기록으로 쌓여요.</p></div>';

    h += '<div class="card mottocard"><div class="card-head"><h3>이달의 캐치프레이즈</h3>' +
      '<span class="pill">' + monthLabel(now) + '</span></div>' +
      '<input id="mottoInput" class="mottoinput" maxlength="60" autocomplete="off" ' +
      'placeholder="예: 오늘도 10분은 해낸다" value="' + esc(motto) + '">' +
      '<p class="hint">한 문장이면 충분해요. 매달 새로 적어요.</p></div>';

    h += '<div class="card chartcard"><div class="card-head"><h3>' + monthLabel(now) + ' 실천 그래프</h3>' +
      '<span class="pill">오늘 ' + stats.todayDone + '개</span></div>' +
      chartSVG(now) +
      '<p class="hint">체크한 칸 수를 날짜별로 이은 그래프예요 · 이번 달 합계 <b>' + stats.total + '개</b></p></div>';

    h += '<div class="card listcard"><div class="card-head"><h3>이번 달 한 줄 일기</h3>' +
      '<span class="muted">' + stats.diaryN + '개</span></div>' + monthDiaryHTML(now) + '</div>';

    h += futureCardHTML();
    $('#view-log').innerHTML = h;
  }

  /* ───────── 렌더 : 12주 전체 ───────── */
  function renderAll() {
    var upto = currentWeek();
    var totP = 0, totD = 0, achieved = 0, best = 0, bestP = -1, rows = '', memos = '';
    for (var w = 1; w <= WEEKS; w++) {
      var r = rate(w);
      if (w <= upto) { totP += r.planned; totD += r.done; }
      if (r.planned && r.pct >= 85 && w <= upto) achieved++;
      if (r.planned && r.pct > bestP && w <= upto) { bestP = r.pct; best = w; }
      var cls = 'barrow';
      if (r.pct >= 85 && r.planned) cls += ' ach';
      if (!r.planned) cls += ' zero';
      if (w === currentWeek()) cls += ' cur';
      rows += '<button class="' + cls + '" data-act="pickweek" data-w="' + w + '">' +
        '<span class="wl">' + w + '주<em>' + fmtMD(weekStart(w)) + '~' + fmtMD(weekEnd(w)) + '</em></span>' +
        '<span class="track"><i style="width:' + (r.planned ? r.pct : 0) + '%"></i></span>' +
        '<span class="pv">' + (r.planned ? r.pct + '%' : '–') + '</span>' +
        '</button>';
      if (state.memo[w]) {
        memos += '<li><b>' + w + '주차 · ' + fmtMD(weekStart(w)) + '~' + fmtMD(weekEnd(w)) + '</b><p>' + esc(state.memo[w]) + '</p></li>';
      }
    }
    var avg = totP ? Math.round((totD / totP) * 100) : 0;
    var h = '<div class="step-head"><span class="step-badge">STEP 3</span>' +
      '<h2>12주 스코어보드</h2>' +
      '<p class="step-desc">주차별 실행률을 한눈에 봐요. 85% 이상이면 그 주는 목표 달성권이에요.</p></div>';

    h += '<div class="card sumcard">' +
      '<div class="sumtop"><span class="sumbig">' + (totP ? avg : '—') + (totP ? '<small>%</small>' : '') + '</span>' +
      '<span class="sumlabel">12주 평균 실행률<br>' + (totP ? '1~' + upto + '주차 · ' + totD + '/' + totP + '칸 완료' : '아직 계획이 없어요') + '</span></div>' +
      '<div class="sumgrid">' +
      '<div><b>' + totD + '</b><span>완료 체크</span></div>' +
      '<div><b>' + achieved + '주</b><span>85% 달성</span></div>' +
      '<div><b>' + (best ? best + '주' : '–') + '</b><span>최고 실행률' + (best ? ' ' + bestP + '%' : '') + '</span></div>' +
      '</div></div>';

    h += '<div class="card bars">' + rows + '</div>';
    h += '<p class="hint">주차를 누르면 그 주의 계획·체크 화면으로 이동해요.</p>';

    if (memos) {
      h += '<div class="sec-head"><h2>주간 회고 모아보기</h2><span class="muted">' + Object.keys(state.memo).length + '개</span></div>' +
        '<ul class="memolist">' + memos + '</ul>';
    } else if (state.goals.length) {
      h += '<div class="card"><p class="empty-line">아직 회고가 없어요. 이번 주 화면에서 한 줄 남겨 보세요.</p></div>';
    }
    $('#view-all').innerHTML = h;
  }

  /* ───────── 렌더 : 설정 ───────── */
  function renderSet() {
    var goalN = state.goals.length, chk = totalChecks(), mem = Object.keys(state.memo).length;
    var h = '<div class="step-head"><span class="step-badge">설정</span><h2>데이터와 앱 정보</h2>' +
      '<p class="step-desc">기록은 이 기기의 브라우저에만 저장돼요. 서버로 보내지 않아요.</p></div>';

    h += '<div class="card setcard"><h3>백업 · 복원</h3>' +
      '<p>기기를 바꾸거나 저장 기록을 지우기 전에 JSON으로 내려받아 두세요. 내려받은 파일을 그대로 올리면 돌아와요.</p>' +
      '<button class="btn" data-act="export">⬇️ JSON으로 내보내기</button>' +
      '<button class="btn btn-line" data-act="import">⬆️ JSON 가져오기</button>' +
      '<input type="file" id="fileInput" accept="application/json,.json" hidden>' +
      '</div>';

    h += '<div class="card setcard"><h3>12주 루틴으로 맞추기</h3>' +
      '<p>' + PLAN_START + '에 시작한 루틴(어니그램 성장 · 내 컨디션 & 자기시간)으로 목표와 실행 행동을 다시 채워요. 지금 목표의 체크 기록은 사라지고, 요일 메인 미션 체크는 그대로 남아요.</p>' +
      '<button class="btn btn-line" data-act="applyroutine">12주 루틴 불러오기</button></div>';

    h += '<div class="card setcard"><h3>지금 기록</h3><ul class="infos">' +
      '<li><span>목표</span><b>' + goalN + '개</b></li>' +
      '<li><span>실행 행동</span><b>' + state.goals.reduce(function (n, g) { return n + g.actions.length; }, 0) + '개</b></li>' +
      '<li><span>완료 체크</span><b>' + chk + '칸</b></li>' +
      '<li><span>주간 회고</span><b>' + mem + '개</b></li>' +
      '<li><span>하루 한 줄 일기</span><b>' + Object.keys(state.diary).length + '개</b></li>' +
      '<li><span>12주 시작일</span><b>' + state.start + '</b></li>' +
      '</ul></div>';

    h += '<div class="card setcard"><h3>아이폰에 앱처럼 설치</h3>' +
      '<ol class="steps"><li>사파리에서 이 페이지를 열어요.</li>' +
      '<li>아래 공유 버튼을 누르고 <b>홈 화면에 추가</b>를 골라요.</li>' +
      '<li>홈 화면의 <b>12</b> 아이콘으로 열면 앱처럼 전체 화면으로 떠요.</li></ol></div>';

    h += '<div class="card setcard"><h3>앱 정보</h3><ul class="infos">' +
      '<li><span>버전</span><b>' + VERSION + '</b></li>' +
      '<li><span>동작</span><b>오프라인에서도 열림</b></li>' +
      '<li><span>저장 위치</span><b>이 브라우저(localStorage)</b></li>' +
      '</ul></div>';

    h += '<div class="card setcard dangerzone"><h3>전체 지우기</h3>' +
      '<p>목표·실행 행동·체크 기록·회고가 모두 지워져요. 되돌릴 수 없으니 먼저 백업해 주세요.</p>' +
      '<button class="btn danger-soft" data-act="clearall">모두 지우기</button></div>';
    $('#view-set').innerHTML = h;
  }

  /* ───────── 동작 ───────── */
  var EXAMPLES = [
    { title: '주 3회 30분 운동하기', metric: '주 3회 · 30분 이상', actions: [{ title: '30분 빠르게 걷기', days: [0, 2, 4] }] },
    { title: '매일 10분 영어 공부', metric: '주 5회 · 10분', actions: [{ title: '영단어 10개 외우기', days: [0, 1, 2, 3, 4] }] },
    { title: '책 2권 읽기', metric: '12주 동안 2권', actions: [{ title: '잠들기 전 10쪽 읽기', days: [1, 3, 5] }] }
  ];

  /* 아직 예시 목표만 있던 v1 화면인지 */
  function onlyExamples() {
    var names = EXAMPLES.map(function (e) { return e.title; });
    return state.goals.length > 0 && state.goals.every(function (g) { return names.indexOf(g.title) >= 0; });
  }
  function applyRoutine() {
    state.goals = routineGoals();
    pruneChecks();
    save();
  }

  function fillExamples() {
    EXAMPLES.forEach(function (ex) {
      state.goals.push({
        id: uid(), title: ex.title, metric: ex.metric,
        actions: ex.actions.map(function (a) { return { id: uid(), title: a.title, days: a.days.slice() }; })
      });
    });
    save();
    state.tab = 'goal';
    render();
    toast('예시 목표 ' + EXAMPLES.length + '개를 넣었어요 · 자유롭게 고치세요');
  }

  function askClear() {
    confirmSheet('모두 지울까요?',
      '목표 ' + state.goals.length + '개와 체크 기록 ' + totalChecks() + '칸, 회고·하루 한 줄 일기가 모두 사라져요. 되돌릴 수 없어요.',
      '모두 지우기', function () {
        state.goals = []; state.done = {}; state.mission = {}; state.memo = {};
        state.diary = {}; state.motto = {}; state.future = { v2027: '', acts: '' };
        state.selWeek = currentWeek();
        save(); closeSheet();
        state.tab = 'goal';
        render();
        toast('모두 지웠어요');
      });
  }

  function exportJSON() {
    var payload = { app: 'ddiane-12weeks', version: 1, exportedAt: new Date().toISOString(), data: state };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = '12weeks-backup-' + todayStr() + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    toast('백업 파일을 내려받았어요');
  }

  function importFile(file) {
    if (!file) return;
    var fr = new FileReader();
    fr.onload = function () {
      var data = null;
      try {
        var parsed = JSON.parse(fr.result);
        data = normalize(parsed && parsed.data ? parsed.data : parsed);
      } catch (e) { data = null; }
      if (!data) { toast('이 파일은 읽을 수 없어요'); return; }
      var checks = Object.keys(data.done).length;
      var ok = data.goals.length;
      confirmSheet('가져올까요?',
        '지금 기록을 덮어써요. 가져올 내용: 목표 ' + ok + '개 · 체크 ' + checks + '칸.',
        '덮어쓰기', function () {
          state = data;
          state.selWeek = currentWeek();
          state.tab = 'week';
          save(); closeSheet(); render();
          toast('가져왔어요 · 목표 ' + ok + '개');
        });
    };
    fr.readAsText(file);
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act');

    if (act === 'tab') {
      state.tab = el.getAttribute('data-tab');
      if (state.tab === 'week' && !state.selWeek) state.selWeek = currentWeek();
      render();
      window.scrollTo(0, 0);
      return;
    }
    if (act === 'closesheet') { closeSheet(); return; }
    if (act === 'confirmok') {
      var fn = sheetCtx && sheetCtx.onOk;
      if (fn) fn(); else closeSheet();
      return;
    }
    if (act === 'pickweek') {
      state.selWeek = Number(el.getAttribute('data-w'));
      state.tab = 'week';
      save(); render();
      window.scrollTo(0, 0);
      return;
    }
    if (act === 'plan') {
      var g = findGoal(el.getAttribute('data-g'));
      if (!g) return;
      var a = findAction(g, el.getAttribute('data-a'));
      if (!a) return;
      var d = Number(el.getAttribute('data-d'));
      var i = a.days.indexOf(d);
      if (i >= 0) {
        a.days.splice(i, 1);
      } else {
        a.days.push(d);
        a.days.sort(function (x, y) { return x - y; });
      }
      save(); renderWeek();
      return;
    }
    if (act === 'done') {
      var w = Number(el.getAttribute('data-w'));
      var k = dkey(w, el.getAttribute('data-a'), Number(el.getAttribute('data-d')));
      if (state.done[k]) delete state.done[k]; else state.done[k] = 1;
      save(); renderWeek();
      return;
    }
    if (act === 'addgoal') { openGoalSheet(null); return; }
    if (act === 'editgoal') { openGoalSheet(el.getAttribute('data-id')); return; }
    if (act === 'savegoal') {
      var title = ($('#fTitle') || {}).value || '';
      var metric = ($('#fMetric') || {}).value || '';
      title = title.trim();
      if (!title) { toast('목표를 적어 주세요'); return; }
      var id = el.getAttribute('data-id');
      if (id) {
        var gg = findGoal(id);
        if (gg) { gg.title = title.slice(0, 50); gg.metric = metric.trim().slice(0, 30); }
      } else {
        state.goals.push({ id: uid(), title: title.slice(0, 50), metric: metric.trim().slice(0, 30), actions: [] });
      }
      save(); closeSheet();
      state.tab = 'goal';
      render();
      toast(id ? '목표를 고쳤어요' : '목표를 추가했어요');
      return;
    }
    if (act === 'askdelgoal') {
      var gid = el.getAttribute('data-id');
      var tg = findGoal(gid);
      if (!tg) return;
      confirmSheet('이 목표를 삭제할까요?',
        '“' + esc(tg.title) + '”의 실행 행동 ' + tg.actions.length + '개와 체크 기록도 함께 지워져요.',
        '삭제', function () {
          tg.actions.forEach(function (a) {
            Object.keys(state.done).forEach(function (k) {
              if (k.indexOf('|' + a.id + '|') > 0) delete state.done[k];
            });
          });
          state.goals = state.goals.filter(function (x) { return x.id !== gid; });
          save(); closeSheet();
          state.tab = 'goal';
          render();
          toast('목표를 삭제했어요');
        });
      return;
    }
    if (act === 'addaction') { openActionSheet(el.getAttribute('data-g'), null); return; }
    if (act === 'editaction') { openActionSheet(el.getAttribute('data-g'), el.getAttribute('data-a')); return; }
    if (act === 'tgday') {
      if (!sheetCtx || sheetCtx.kind !== 'action') return;
      var dd = Number(el.getAttribute('data-d'));
      var idx = sheetCtx.days.indexOf(dd);
      if (idx >= 0) sheetCtx.days.splice(idx, 1); else sheetCtx.days.push(dd);
      el.classList.toggle('on', idx < 0);
      el.setAttribute('aria-pressed', String(idx < 0));
      return;
    }
    if (act === 'saveaction') {
      var gid2 = el.getAttribute('data-g');
      var ag = findGoal(gid2);
      if (!ag) return;
      var at = (($('#fAction') || {}).value || '').trim();
      if (!at) { toast('실행 행동을 적어 주세요'); return; }
      var wh = (($('#fWhen') || {}).value || '').trim().slice(0, 14);
      var aid = el.getAttribute('data-id');
      var days = (sheetCtx && sheetCtx.days ? sheetCtx.days.slice() : []).sort(function (x, y) { return x - y; });
      if (aid) {
        var aa = findAction(ag, aid);
        if (aa) {
          aa.title = at.slice(0, 50);
          aa.when = wh;
          aa.days = days;
        }
      } else {
        ag.actions.push({ id: uid(), title: at.slice(0, 50), when: wh, days: days });
      }
      save(); closeSheet();
      state.tab = state.tab === 'goal' ? 'week' : state.tab;
      render();
      toast(aid ? '행동을 고쳤어요' : (days.length ? '행동을 추가했어요 · 요일 ' + days.length + '칸' : '행동을 추가했어요 · 요일을 골라 주세요'));
      return;
    }
    if (act === 'askdelaction') {
      var dg = findGoal(el.getAttribute('data-g'));
      var did = el.getAttribute('data-id');
      var da = dg ? findAction(dg, did) : null;
      if (!da) return;
      confirmSheet('이 실행 행동을 삭제할까요?',
        '“' + esc(da.title) + '”의 체크 기록도 함께 지워져요.',
        '삭제', function () {
          dg.actions = dg.actions.filter(function (x) { return x.id !== did; });
          Object.keys(state.done).forEach(function (k) {
            if (k.indexOf('|' + did + '|') > 0) delete state.done[k];
          });
          save(); closeSheet(); render();
          toast('행동을 삭제했어요');
        });
      return;
    }
    if (act === 'example') {
      if (state.goals.length) {
        confirmSheet('예시 목표를 더할까요?',
          '지금 목표 ' + state.goals.length + '개는 그대로 두고, 예시 ' + EXAMPLES.length + '개를 뒤에 더해요.',
          '예시 더하기', function () { closeSheet(); fillExamples(); });
      } else {
        fillExamples();
      }
      return;
    }
    if (act === 'mission') {
      var mw = Number(el.getAttribute('data-w'));
      var md = Number(el.getAttribute('data-d'));
      var mk = mkey(mw, md);
      if (state.mission[mk]) delete state.mission[mk]; else state.mission[mk] = 1;
      save(); renderWeek();
      return;
    }
    if (act === 'applyroutine') {
      confirmSheet('12주 루틴으로 맞출까요?',
        '지금 목표를 ‘어니그램 성장’·‘내 컨디션 & 자기시간’ 두 가지로 바꿔요. 지금 목표의 체크 기록은 지워지고, 요일 메인 미션 체크는 그대로 남아요.',
        '루틴 불러오기', function () {
          applyRoutine();
          closeSheet();
          state.tab = 'week';
          render();
          toast('12주 루틴을 불러왔어요');
        });
      return;
    }
    if (act === 'editdiary') { openDiarySheet(el.getAttribute('data-d')); return; }
    if (act === 'savediary') {
      var dds = el.getAttribute('data-d');
      var dval = (($('#fDiary') || {}).value || '').trim();
      if (!isDateStr(dds)) return;
      if (dval) state.diary[dds] = dval.slice(0, 120); else delete state.diary[dds];
      save(); closeSheet(); render();
      toast(dval ? '한 줄을 저장했어요' : '한 줄을 지웠어요');
      return;
    }
    if (act === 'deldiary') {
      var xds = el.getAttribute('data-d');
      if (isDateStr(xds)) { delete state.diary[xds]; save(); }
      closeSheet(); render();
      toast('한 줄을 지웠어요');
      return;
    }
    if (act === 'clearall') { askClear(); return; }
    if (act === 'export') { exportJSON(); return; }
    if (act === 'import') {
      var fi = $('#fileInput');
      if (fi) { fi.value = ''; fi.click(); }
      return;
    }
  });

  document.addEventListener('change', function (e) {
    if (e.target.id === 'startDate') {
      var v = e.target.value;
      if (!isDateStr(v)) return;
      state.start = v;
      state.selWeek = currentWeek();
      save(); render();
      toast('시작일을 ' + v + '로 바꿨어요');
    }
    if (e.target.id === 'fileInput') {
      importFile(e.target.files && e.target.files[0]);
    }
  });

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'memoInput') {
      var val = e.target.value.slice(0, 120);
      var w = state.selWeek || currentWeek();
      if (val.trim()) state.memo[w] = val; else delete state.memo[w];
      save();
      var c = $('#memoCount');
      if (c) c.textContent = val.length + '/120';
    }
    /* 하루 한 줄 — 오늘 날짜에 바로 저장 */
    if (e.target && e.target.id === 'diaryToday') {
      var ds = todayStr();
      var dv = e.target.value.slice(0, 120);
      if (dv.trim()) state.diary[ds] = dv; else delete state.diary[ds];
      save();
      var dc = $('#diaryCount');
      if (dc) {
        dc.textContent = dv.length + '/120 · 저장됨';
        clearTimeout(diaryTimer);
        diaryTimer = setTimeout(function () {
          var c2 = $('#diaryCount');
          if (c2) c2.textContent = dv.length + '/120';
        }, 1400);
      }
    }
    /* 이달의 캐치프레이즈 */
    if (e.target && e.target.id === 'mottoInput') {
      var mk = monthKeyOf(new Date());
      var mv = e.target.value.slice(0, 60);
      if (mv.trim()) state.motto[mk] = mv; else delete state.motto[mk];
      save();
    }
    /* 2027 미래의 나 */
    if (e.target && e.target.id === 'futureV') {
      state.future.v2027 = e.target.value.slice(0, 180);
      save();
    }
    if (e.target && e.target.id === 'futureActs') {
      state.future.acts = e.target.value.slice(0, 600);
      save();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeSheet();
  });

  /* ───────── 시작 ───────── */
  function boot() {
    var loaded = load();
    if (!loaded) {
      /* 처음 켠 기기 — 12주 루틴으로 바로 시작 */
      state = blank();
      state.goals = routineGoals();
      state.start = defaultStart();
      save();
    } else {
      state = loaded;
      /* v1에서 목표를 안 채웠거나 예시 목표만 있던 경우 → 새 12주 루틴으로 */
      if (!state.goals.length || onlyExamples()) {
        state.goals = routineGoals();
        state.start = defaultStart();
        pruneChecks();
        save();
      } else if (state.start === '2026-12-02') {
        /* v1이 자동으로 잡았던 시작일 → 12주 시작일로 옮긴다 */
        state.start = PLAN_START;
        save();
      }
      /* v2로 저장해 둔 기록은 그대로 두고, 새 필드(일기·캐치프레이즈·미래의 나)까지 한 번 저장해 모양을 맞춘다 */
      save();
    }
    state.tab = state.goals.length ? 'week' : 'goal';
    if (!state.selWeek) state.selWeek = currentWeek();
    render();
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      });
    }
  }
  boot();
})();
