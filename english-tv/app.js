/* 띠용이 영어 극장
   - 페파피그 시즌1(52) · 세라와 덕 시즌1(40) · ORT(63) 선정 영상만 보여 주는 전용 극장
   - 유튜브는 youtube-nocookie 임베드로만 재생, 추천·쇼츠·댓글 없음
   - '봤어요' 진도는 localStorage(기기별)에 저장 */
(function () {
  'use strict';

  var DATA = window.THEATER_DATA;
  var SERIES = DATA.series;
  var BY = {};
  SERIES.forEach(function (s) {
    BY[s.key] = s;
    s.map = {};
    s.items.forEach(function (it) { s.map[it.n] = it; });
  });

  var restricted = {};
  (DATA.restricted || []).forEach(function (v) { restricted[v] = true; });

  var STORE = 'yongtheater.v1';
  var state = { tab: 'today', filter: {}, watched: {} };
  SERIES.forEach(function (s) { state.filter[s.key] = 'all'; });

  /* ───────── helpers ───────── */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function wkey(s, it) { return s.key + ':' + it.n; }
  function isWatched(s, it) { return !!state.watched[wkey(s, it)]; }
  function isRestricted(it) { return !!restricted[it.v]; }
  function watchedCount(s) {
    var c = 0;
    for (var i = 0; i < s.items.length; i++) if (isWatched(s, s.items[i])) c++;
    return c;
  }
  function groupOf(s, g) {
    for (var i = 0; i < s.groups.length; i++) if (String(s.groups[i].k) === String(g)) return s.groups[i];
    return null;
  }
  function groupShort(s, it) {
    var g = groupOf(s, it.g);
    if (!g) return '';
    if (s.key === 'ort' && g.ko) return 'Stage ' + g.k + ' · ' + g.ko;
    return g.label;
  }
  function nextUnwatched(s) {
    for (var i = 0; i < s.items.length; i++) {
      var it = s.items[i];
      if (!isWatched(s, it) && !isRestricted(it)) return it;
    }
    return null;
  }
  function firstPlayable(s) {
    for (var i = 0; i < s.items.length; i++) if (!isRestricted(s.items[i])) return s.items[i];
    return s.items[0];
  }
  function thumb(id, big) {
    return 'https://i.ytimg.com/vi/' + id + '/' + (big ? 'hqdefault' : 'mqdefault') + '.jpg';
  }

  /* ───────── storage ───────── */
  function loadState() {
    try {
      var raw = localStorage.getItem(STORE);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && o.watched && typeof o.watched === 'object') state.watched = o.watched;
      }
    } catch (e) {}
  }
  function saveState() {
    try { localStorage.setItem(STORE, JSON.stringify({ watched: state.watched })); } catch (e) {}
  }

  /* ───────── tabs ───────── */
  var tabsEl = document.getElementById('tabs');
  var viewToday = document.getElementById('viewToday');
  var viewSeries = document.getElementById('viewSeries');

  function tabBtn(key, ico, label, color) {
    var sel = state.tab === key ? 'true' : 'false';
    return '<button type="button" class="tab" role="tab" data-tab="' + key + '" aria-selected="' + sel +
      '" style="--tc:' + color + '"><span class="tab-ico" aria-hidden="true">' + ico + '</span><span>' +
      esc(label) + '</span></button>';
  }
  function renderTabs() {
    var html = tabBtn('today', '✦', '오늘 볼 편', '#DD7A4F');
    SERIES.forEach(function (s) { html += tabBtn(s.key, s.emoji, s.name + ' (' + s.total + ')', s.accent); });
    tabsEl.innerHTML = html;
  }
  function setTab(t) {
    if (t !== 'today' && !BY[t]) return;
    state.tab = t;
    try {
      if (history.replaceState) history.replaceState(null, '', t === 'today' ? location.pathname + location.search : '#' + t);
    } catch (e) {}
    render();
    window.scrollTo(0, 0);
  }
  tabsEl.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-tab]') : null;
    if (b) setTab(b.getAttribute('data-tab'));
  });

  /* ───────── today view ───────── */
  function todayPick() {
    var now = new Date();
    var localDay = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
    var n = SERIES.length;
    for (var k = 0; k < n; k++) {
      var s = SERIES[(localDay + k) % n];
      var it = nextUnwatched(s);
      if (it) return { s: s, it: it, done: false };
    }
    var s0 = SERIES[localDay % n];
    return { s: s0, it: firstPlayable(s0), done: true };
  }

  function heroHtml(s, it, done) {
    var g = groupShort(s, it);
    var sub = done
      ? '이 시리즈는 다 봤어요. 처음부터 다시 볼 수 있어요.'
      : (it.n === 1 ? '첫 편이에요. 아직 안 본 다음 편으로 골랐어요.' : '아직 안 본 다음 편이에요.');
    return '' +
      '<section class="hero" style="--a:' + s.accent + ';--s:' + s.soft + ';--i:' + s.ink + '">' +
        '<div class="hero-copy">' +
          '<div class="hero-kicker"><span class="hero-tag">' + (done ? '✦ 오늘 몫 완료' : '✦ 오늘 볼 편') + '</span>' +
            '<span class="hero-serial">' + s.emoji + ' ' + esc(s.full) + '</span></div>' +
          '<h2 class="hero-title"><span class="hero-ep">' + esc(g) + ' · EP ' + pad(it.n) + '</span>' + esc(it.t) + '</h2>' +
          '<p class="hero-sub">' + esc(sub) + '</p>' +
        '</div>' +
        '<button type="button" class="hero-thumb" data-play="' + s.key + ':' + it.n + '" aria-label="' + esc(it.t) + ' 재생">' +
          '<img src="' + thumb(it.v, true) + '" alt="">' +
          '<span class="hero-thumb-play" aria-hidden="true">▶</span>' +
        '</button>' +
        '<div class="hero-actions">' +
          '<button type="button" class="hero-play" data-play="' + s.key + ':' + it.n + '"><span class="tri" aria-hidden="true">▶</span>' +
            (done ? '처음부터 다시 보기' : '크게 보기') + '</button>' +
          (done ? '' : '<button type="button" class="ghost-btn" data-goto="' + s.key + '">다른 편 고르기</button>') +
        '</div>' +
      '</section>';
  }

  function nextCardsHtml() {
    var h = '<h3 class="sec-title">시리즈별 다음 편</h3><div class="next-grid">';
    SERIES.forEach(function (s) {
      var it = nextUnwatched(s);
      h += '<button type="button" class="next-card" style="--a:' + s.accent + ';--s:' + s.soft + ';--i:' + s.ink + '" ' +
        (it ? 'data-play="' + s.key + ':' + it.n + '"' : 'data-goto="' + s.key + '"') + '>' +
        '<span class="next-head"><span class="next-emoji" aria-hidden="true">' + s.emoji + '</span>' +
          '<span class="next-head-txt"><span class="next-name">' + esc(s.full) + '</span>' +
          '<span class="next-prog">' + watchedCount(s) + ' / ' + s.total + '편 봤어요</span></span></span>';
      if (it) {
        h += '<span class="next-body"><span class="next-thumb"><img src="' + thumb(it.v, false) + '" alt="" loading="lazy"></span>' +
          '<span class="next-txt"><span class="next-ep">' + esc(groupShort(s, it)) + ' · EP ' + pad(it.n) + '</span>' +
          '<span class="next-title">' + esc(it.t) + '</span></span></span>';
      } else {
        h += '<span class="next-done"><span class="celebrate" aria-hidden="true">🎉</span>' +
          '<span class="next-done-txt"><b>모두 봤어요!</b>처음부터 다시 볼 수 있어요.</span></span>';
      }
      h += '</button>';
    });
    h += '</div>';
    return h;
  }

  function progressHtml() {
    var h = '<section class="progress-card" aria-label="지금까지 본 편"><h3>지금까지 본 편</h3>';
    SERIES.forEach(function (s) {
      var c = watchedCount(s), pct = Math.round(c / s.total * 100);
      h += '<div class="prow" style="--a:' + s.accent + ';--i:' + s.ink + '">' +
        '<span class="pemoji" aria-hidden="true">' + s.emoji + '</span>' +
        '<span class="pname">' + esc(s.full) + '</span>' +
        '<span class="pcount">' + c + ' / ' + s.total + '</span>' +
        '<span class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + s.total + '" aria-valuenow="' + c + '" aria-label="' + esc(s.full) + ' 본 편"><i style="width:' + pct + '%"></i></span>' +
      '</div>';
    });
    h += '</section>';
    return h;
  }

  function renderToday() {
    var p = todayPick();
    return heroHtml(p.s, p.it, p.done) + nextCardsHtml() + progressHtml();
  }

  /* ───────── series view ───────── */
  function chip(s, key, label, cnt, color, f) {
    var on = String(f) === String(key);
    return '<button type="button" class="chip" data-filter="' + esc(key) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
      (color ? '<span class="dot" style="background:' + color + '" aria-hidden="true"></span>' : '') +
      esc(label) + ' <span class="cnt">' + cnt + '</span></button>';
  }

  function epCard(s, it) {
    var w = isWatched(s, it), r = isRestricted(it);
    return '<div class="ep' + (w ? ' is-watched' : '') + (r ? ' is-restricted' : '') + '" role="button" tabindex="0" data-play="' +
      s.key + ':' + it.n + '" aria-label="' + esc(it.t) + ' · EP ' + pad(it.n) + ' 재생">' +
      '<div class="ep-thumb">' +
        '<img src="' + thumb(it.v, false) + '" alt="" loading="lazy" onerror="this.classList.add(\'img-fail\')">' +
        '<span class="ep-num">EP ' + pad(it.n) + '</span>' +
        '<span class="ep-group">' + esc(groupShort(s, it)) + '</span>' +
        '<span class="ep-play" aria-hidden="true">▶</span>' +
        (w ? '<span class="ep-seen">봤어요 ✓</span>' : '') +
        (r ? '<span class="ep-flag">외부 재생 제한</span>' : '') +
      '</div>' +
      '<div class="ep-body"><h3 class="ep-title">' + esc(it.t) + '</h3>' +
        '<p class="ep-sub">' + esc(s.full) + ' · ' + esc(groupShort(s, it)) + '</p></div>' +
      '<button type="button" class="ep-check" data-check="' + s.key + ':' + it.n + '" aria-pressed="' + (w ? 'true' : 'false') +
        '" aria-label="' + esc(it.t) + ' ' + (w ? '봤어요 해제' : '봤어요 표시') + '">✓</button>' +
    '</div>';
  }

  function renderSeries(s) {
    var f = state.filter[s.key] || 'all';
    var items = s.items.filter(function (it) { return f === 'all' || String(it.g) === String(f); });
    var c = watchedCount(s), pct = Math.round(c / s.total * 100);
    var range = s.key === 'ort' ? 'Stage 1+ – Stage 9 · 총 ' + s.total + '권' : 'EP 01 – EP ' + pad(s.total) + ' · 유튜브 광고·추천 없이';

    var h = '<div class="series-head" style="--a:' + s.accent + ';--s:' + s.soft + ';--i:' + s.ink + '">' +
      '<div class="series-title-row"><span class="series-emoji" aria-hidden="true">' + s.emoji + '</span>' +
        '<div><h2>' + esc(s.full) + '</h2><p>' + esc(range) + '</p></div></div>' +
      '<div class="series-prog"><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + s.total + '" aria-valuenow="' + c + '" aria-label="봤어요 진행률"><i style="width:' + pct + '%"></i></div>' +
        '<span>' + c + ' / ' + s.total + ' 편</span></div>' +
    '</div>';

    h += '<div class="chips" role="group" aria-label="' + esc(s.name) + ' ' + esc(s.unit) + ' 고르기">';
    h += chip(s, 'all', '전체', s.total, null, f);
    s.groups.forEach(function (g) {
      var cnt = 0;
      s.items.forEach(function (it) { if (String(it.g) === String(g.k)) cnt++; });
      h += chip(s, g.k, g.label, cnt, g.color || null, f);
    });
    h += '</div>';

    if (!items.length) {
      h += '<p class="empty-note">이 곳에는 아직 영상이 없어요.</p>';
    } else {
      h += '<div class="grid">';
      items.forEach(function (it) { h += epCard(s, it); });
      h += '</div>';
    }
    return h;
  }

  function render() {
    renderTabs();
    if (state.tab === 'today') {
      viewToday.hidden = false;
      viewSeries.hidden = true;
      viewToday.innerHTML = renderToday();
    } else {
      viewToday.hidden = true;
      viewSeries.hidden = false;
      viewSeries.innerHTML = renderSeries(BY[state.tab]);
    }
  }

  /* ───────── main events ───────── */
  var mainEl = document.getElementById('main');
  mainEl.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var check = t.closest('[data-check]');
    if (check) {
      var p = check.getAttribute('data-check').split(':');
      toggleWatched(BY[p[0]], BY[p[0]].map[+p[1]]);
      return;
    }
    var play = t.closest('[data-play]');
    if (play) {
      var q = play.getAttribute('data-play').split(':');
      openStage(q[0], +q[1]);
      return;
    }
    var go = t.closest('[data-goto]');
    if (go) { setTab(go.getAttribute('data-goto')); return; }
    var ch = t.closest('[data-filter]');
    if (ch && state.tab !== 'today') {
      state.filter[state.tab] = ch.getAttribute('data-filter');
      render();
    }
  });
  mainEl.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = e.target;
    if (t && t.classList && t.classList.contains('ep')) {
      e.preventDefault();
      var q = t.getAttribute('data-play').split(':');
      openStage(q[0], +q[1]);
    }
  });

  function setWatched(s, it, val) {
    var k = wkey(s, it);
    if (val) state.watched[k] = 1; else delete state.watched[k];
    saveState();
    if (cur && cur.s === s && cur.it === it) updateStageControls();
    render();
  }
  function toggleWatched(s, it) {
    var now = isWatched(s, it);
    setWatched(s, it, !now);
    showToast(now ? '봤어요 표시를 지웠어요' : '잘 봤어요! ✓');
  }

  /* ───────── stage (player) ───────── */
  var stageEl = document.getElementById('stage');
  var playerEl = document.getElementById('player');
  var crumbEl = document.getElementById('stageCrumb');
  var titleEl = document.getElementById('stageTitle');
  var metaEl = document.getElementById('stageMeta');
  var btnPrev = document.getElementById('btnPrev');
  var btnNext = document.getElementById('btnNext');
  var btnWatched = document.getElementById('btnWatched');
  var ytLink = document.getElementById('ytLink');
  var btnStageBack = document.getElementById('btnStageBack');
  var cur = null;
  var lastFocus = null;
  var ytReady = false;
  var ytPlayer = null;

  function embedSrc(v) {
    return 'https://www.youtube-nocookie.com/embed/' + v + '?rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&autoplay=1';
  }

  /* 유튜브 IFrame Player API — 영상이 끝난 순간을 잡아 추천 화면 대신 '다음 편' 카드를 띄운다 */
  window.onYouTubeIframeAPIReady = function () { ytReady = true; };
  (function loadYT() {
    try {
      var tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    } catch (e) {}
  })();

  function destroyPlayer() {
    if (ytPlayer) {
      try { ytPlayer.destroy(); } catch (e) {}
      ytPlayer = null;
    }
    playerEl.innerHTML = '';
  }

  function onYTState(e) {
    if (!cur || !e || e.data !== 0) return; /* 0 = ENDED */
    var s = cur.s, it = cur.it;
    if (!isWatched(s, it)) {
      state.watched[wkey(s, it)] = 1;
      saveState();
      render();
      updateStageControls();
    }
    showEndCard();
  }

  function onYTError() {
    if (!cur) return;
    destroyPlayer();
    playerEl.innerHTML = '<div class="player-note"><p>이 영상은 지금 바로 재생되지 않아요.</p>' +
      '<a href="https://www.youtube.com/watch?v=' + cur.it.v + '" target="_blank" rel="noopener noreferrer">유튜브로 열기 ↗</a></div>';
  }

  function showEndCard() {
    if (!cur) return;
    var s = cur.s, it = cur.it;
    var next = it.n < s.total ? s.map[it.n + 1] : null;
    var h = '<div class="end-card" style="--a:' + s.accent + '" role="group" aria-label="영상이 끝났어요">' +
      '<div class="end-emoji" aria-hidden="true">🎉</div>' +
      '<p class="end-title">잘 봤어요!</p>' +
      (next
        ? '<p class="end-next">다음 편 · <b>' + esc(groupShort(s, next)) + ' EP ' + pad(next.n) + '</b><br>' + esc(next.t) + '</p>'
        : '<p class="end-next">이 시리즈의 마지막 편이에요!</p>') +
      '<div class="end-btns">' +
        (next ? '<button type="button" class="end-btn end-main" data-end="next">다음 편 ▶</button>' : '') +
        '<button type="button" class="end-btn" data-end="replay">다시 보기 ↺</button>' +
        '<button type="button" class="end-btn" data-end="list">목록으로</button>' +
      '</div>' +
    '</div>';
    playerEl.insertAdjacentHTML('beforeend', h);
  }

  playerEl.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-end]') : null;
    if (!b || !cur) return;
    var act = b.getAttribute('data-end');
    if (act === 'next') { if (cur.it.n < cur.s.total) openStage(cur.s.key, cur.it.n + 1); }
    else if (act === 'replay') { openStage(cur.s.key, cur.it.n); }
    else if (act === 'list') { closeStage(); }
  });

  function openStage(key, n) {
    var s = BY[key];
    if (!s) return;
    var it = s.map[n];
    if (!it) return;
    if (stageEl.hidden) lastFocus = document.activeElement;
    cur = { s: s, it: it };

    var g = groupShort(s, it);
    crumbEl.textContent = s.full + ' · ' + g + ' · EP ' + pad(it.n) + ' / ' + s.total;
    titleEl.textContent = it.t;
    metaEl.textContent = s.emoji + ' ' + s.full + ' · ' + g + ' · EP ' + pad(it.n) + ' / ' + s.total;
    ytLink.href = 'https://www.youtube.com/watch?v=' + it.v;

    destroyPlayer();
    if (isRestricted(it)) {
      playerEl.innerHTML = '<div class="player-note"><p>이 영상은 바깥 사이트에 펼쳐 보여 줄 수 없게 막혀 있어요.</p>' +
        '<a href="https://www.youtube.com/watch?v=' + it.v + '" target="_blank" rel="noopener noreferrer">유튜브로 열기 ↗</a></div>';
    } else if (ytReady && window.YT && window.YT.Player) {
      var mount = document.createElement('div');
      mount.id = 'ytMount';
      mount.className = 'yt-mount';
      playerEl.appendChild(mount);
      ytPlayer = new window.YT.Player(mount, {
        host: 'https://www.youtube-nocookie.com',
        width: '100%',
        height: '100%',
        videoId: it.v,
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1, iv_load_policy: 3, autoplay: 1, origin: location.origin },
        events: { onStateChange: onYTState, onError: onYTError }
      });
    } else {
      var f = document.createElement('iframe');
      f.src = embedSrc(it.v);
      f.title = it.t;
      f.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen');
      f.setAttribute('allowfullscreen', '');
      playerEl.appendChild(f);
    }
    updateStageControls();
    stageEl.hidden = false;
    document.body.classList.add('no-scroll');
    requestAnimationFrame(function () { stageEl.classList.add('open'); });
    try { btnStageBack.focus({ preventScroll: true }); } catch (e) {}
  }

  function updateStageControls() {
    if (!cur) return;
    var s = cur.s, it = cur.it;
    var w = isWatched(s, it);
    btnPrev.disabled = it.n <= 1;
    btnNext.disabled = it.n >= s.total;
    btnWatched.setAttribute('aria-pressed', w ? 'true' : 'false');
    btnWatched.textContent = w ? '✓ 봤어요!' : '✓ 다 봤어요';
    btnPrev.setAttribute('aria-label', it.n > 1 ? '이전 편: ' + s.map[it.n - 1].t : '이전 편 없음');
    btnNext.setAttribute('aria-label', it.n < s.total ? '다음 편: ' + s.map[it.n + 1].t : '다음 편 없음');
  }

  function closeStage() {
    if (stageEl.hidden) return;
    stageEl.classList.remove('open');
    destroyPlayer();
    cur = null;
    setTimeout(function () {
      if (!stageEl.classList.contains('open')) {
        stageEl.hidden = true;
        document.body.classList.remove('no-scroll');
      }
    }, 170);
    render();
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
    lastFocus = null;
  }

  btnStageBack.addEventListener('click', closeStage);
  btnPrev.addEventListener('click', function () {
    if (cur && cur.it.n > 1) openStage(cur.s.key, cur.it.n - 1);
  });
  btnNext.addEventListener('click', function () {
    if (!cur) return;
    var s = cur.s, it = cur.it;
    if (it.n >= s.total) return;
    if (!isWatched(s, it)) { state.watched[wkey(s, it)] = 1; saveState(); }
    openStage(s.key, it.n + 1);
    render();
    showToast('잘 봤어요! 다음 편으로 넘어가요');
  });
  btnWatched.addEventListener('click', function () {
    if (!cur) return;
    var s = cur.s, it = cur.it, now = isWatched(s, it);
    setWatched(s, it, !now);
    showToast(now ? '봤어요 표시를 지웠어요' : '잘 봤어요! ✓');
  });

  /* ───────── parent modal ───────── */
  var modalEl = document.getElementById('parentModal');
  var btnReset = document.getElementById('btnReset');
  var resetNote = document.getElementById('resetNote');
  var resetArmed = false, resetTimer = null;

  function disarmReset() {
    resetArmed = false;
    clearTimeout(resetTimer);
    btnReset.classList.remove('arm');
    btnReset.textContent = '진도 모두 지우기';
    resetNote.textContent = "이 기기에 저장된 '봤어요' 기록만 지워요.";
  }
  function openParent() {
    disarmReset();
    modalEl.hidden = false;
    document.body.classList.add('no-scroll');
    try { document.getElementById('btnParentClose').focus({ preventScroll: true }); } catch (e) {}
  }
  function closeParent() {
    modalEl.hidden = true;
    if (stageEl.hidden) document.body.classList.remove('no-scroll');
    disarmReset();
  }
  document.getElementById('btnParent').addEventListener('click', openParent);
  document.querySelectorAll('[data-open-parent]').forEach(function (b) { b.addEventListener('click', openParent); });
  document.getElementById('btnParentClose').addEventListener('click', closeParent);
  modalEl.addEventListener('click', function (e) { if (e.target === modalEl) closeParent(); });

  btnReset.addEventListener('click', function () {
    if (!resetArmed) {
      resetArmed = true;
      btnReset.classList.add('arm');
      btnReset.textContent = '한 번 더 누르면 지워져요';
      resetNote.textContent = '되돌릴 수 없어요. 정말 지우려면 한 번 더 눌러 주세요.';
      resetTimer = setTimeout(disarmReset, 5000);
      return;
    }
    state.watched = {};
    saveState();
    disarmReset();
    render();
    resetNote.textContent = '진도를 모두 지웠어요.';
    showToast('진도를 모두 지웠어요');
  });

  /* ───────── keyboard ───────── */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!modalEl.hidden) { closeParent(); return; }
      if (!stageEl.hidden) { closeStage(); return; }
    }
    if (!stageEl.hidden && cur) {
      if (e.key === 'ArrowLeft' && cur.it.n > 1) openStage(cur.s.key, cur.it.n - 1);
      else if (e.key === 'ArrowRight' && cur.it.n < cur.s.total) btnNext.click();
    }
  });

  /* ───────── toast ───────── */
  var toastEl = document.getElementById('toast'), toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1900);
  }

  /* ───────── boot ───────── */
  loadState();
  var h = (location.hash || '').replace('#', '');
  if (h && BY[h]) state.tab = h;
  render();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }
})();
