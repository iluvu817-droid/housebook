/* ============================================================
   Bobo English — app logic
   ============================================================ */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var LS = {
    get: function (k, d) {
      try { var v = localStorage.getItem('bobo.' + k); return v === null ? d : JSON.parse(v); }
      catch (e) { return d; }
    },
    set: function (k, v) {
      try { localStorage.setItem('bobo.' + k, JSON.stringify(v)); } catch (e) {}
    }
  };

  var state = {
    view: 'cards',
    cat: 'all',
    speed: LS.get('speed', 'normal'),
    muted: !!LS.get('muted', false),
    sheetId: null,
    auto: false,
    autoTimer: null,
    quiz: null
  };

  /* ---------------------------------------------------------- audio */
  var pool = {};
  var lastPlayed = null;

  function audioSrc(id) {
    return 'audio/' + id + (state.speed === 'slow' ? '-slow' : '') + '.mp3';
  }
  function getAudio(id) {
    var key = id + '|' + state.speed;
    if (!pool[key]) {
      var a = new Audio();
      a.preload = 'auto';
      a.src = audioSrc(id);
      pool[key] = a;
    }
    return pool[key];
  }
  function play(id, onEnd) {
    if (!id) return;
    lastPlayed = id;
    var a = getAudio(id);
    Object.keys(pool).forEach(function (k) {
      if (pool[k] !== a) { try { pool[k].pause(); pool[k].currentTime = 0; } catch (e) {} }
    });
    a.onended = function () { a.onended = null; if (onEnd) onEnd(); };
    if (state.muted) { if (onEnd) setTimeout(onEnd, 500); return; }
    try {
      a.currentTime = 0;
      var p = a.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }
  function warm(ids) {
    ids.forEach(function (id) {
      try { getAudio(id).load(); } catch (e) {}
    });
  }

  /* ---------------------------------------------------------- helpers */
  function cardById(id) {
    for (var i = 0; i < CARDS.length; i++) if (CARDS[i].id === id) return CARDS[i];
    return null;
  }
  function catById(id) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i];
    return null;
  }
  function currentList() {
    return state.cat === 'all' ? CARDS : CARDS.filter(function (c) { return c.cat === state.cat; });
  }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(t._t);
    t._t = setTimeout(function () { t.hidden = true; }, 1500);
  }
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function dateLabel() {
    try {
      return new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    } catch (e) { return todayKey(); }
  }

  /* ---------------------------------------------------------- cards view */
  function renderCards() {
    var list = currentList();
    var chips = '<div class="chips">' +
      '<button class="chip' + (state.cat === 'all' ? ' is-on' : '') + '" data-cat="all"><span class="ce">✨</span>All 60</button>' +
      CATS.map(function (c) {
        return '<button class="chip' + (state.cat === c.id ? ' is-on' : '') + '" data-cat="' + c.id + '">' +
          '<span class="ce">' + c.emoji + '</span>' + c.name + '</button>';
      }).join('') + '</div>';

    var toolbar = '<div class="toolbar">' +
      '<div class="seg">' +
        '<button data-speed="slow" class="' + (state.speed === 'slow' ? 'is-on' : '') + '">🐢 Slow</button>' +
        '<button data-speed="normal" class="' + (state.speed === 'normal' ? 'is-on' : '') + '">🐇 Normal</button>' +
      '</div>' +
      '<button class="auto-btn' + (state.auto ? ' is-on' : '') + '" data-auto="1">🔁 Auto Play</button>' +
    '</div>';

    var grid = '<div class="grid">' + list.map(function (c, i) {
      return '<button class="card" data-open="' + c.id + '" style="animation-delay:' + (i * 14) + 'ms">' +
        '<span class="card-art">' + c.svg + '</span>' +
        '<span class="card-word">' + c.w + '</span>' +
      '</button>';
    }).join('') + '</div>';

    $('#view').innerHTML = chips + toolbar + grid;
    warm(list.slice(0, 12).map(function (c) { return c.id; }));
  }

  /* ---------------------------------------------------------- sheet */
  function openSheet(id, keepAuto) {
    var c = cardById(id);
    if (!c) return;
    state.sheetId = id;
    if (!keepAuto) { /* keep auto flag as is */ }
    var cat = catById(c.cat);
    var list = currentList();
    var idx = list.map(function (x) { return x.id; }).indexOf(id);

    var sheet = $('#sheet');
    sheet.hidden = false;
    sheet.setAttribute('aria-hidden', 'false');
    var box = $('.sheet-card', sheet);
    box.innerHTML =
      '<button class="sheet-x" data-close="1" aria-label="Close">✕</button>' +
      '<div class="sheet-art">' + c.svg + '</div>' +
      '<div class="sheet-word">' + c.w + '</div>' +
      '<div class="sheet-line">' + c.line + '</div>' +
      '<div class="sheet-row">' +
        '<button class="nav-btn" data-step="-1" aria-label="Previous">‹</button>' +
        '<button class="big-play" data-play="1" aria-label="Play again">🔊</button>' +
        '<button class="nav-btn" data-step="1" aria-label="Next">›</button>' +
      '</div>' +
      '<div class="sheet-row second">' +
        '<div class="seg">' +
          '<button data-speed="slow" class="' + (state.speed === 'slow' ? 'is-on' : '') + '">🐢 Slow</button>' +
          '<button data-speed="normal" class="' + (state.speed === 'normal' ? 'is-on' : '') + '">🐇 Normal</button>' +
        '</div>' +
        '<button class="auto-btn' + (state.auto ? ' is-on' : '') + '" data-auto="1">🔁 Auto Play</button>' +
      '</div>' +
      '<div style="height:2px"></div>';

    var art = $('.sheet-art', box);
    if (art) { art.classList.remove('pop'); void art.offsetWidth; art.classList.add('pop'); }
    var bp = $('.big-play', box);
    if (bp) { void bp.offsetWidth; bp.classList.add('playing'); }

    play(id, function () {
      if (state.auto) {
        clearTimeout(state.autoTimer);
        state.autoTimer = setTimeout(function () { step(1); }, 780);
      }
    });
  }

  function step(dir) {
    var list = currentList();
    var idx = list.map(function (x) { return x.id; }).indexOf(state.sheetId);
    if (idx < 0) idx = 0;
    var n = (idx + dir + list.length) % list.length;
    openSheet(list[n].id, true);
    var el = $$('.card').filter(function (x) { return x.getAttribute('data-open') === list[n].id; })[0];
    if (el) { void el.offsetWidth; el.classList.add('tapped'); setTimeout(function () { el.classList.remove('tapped'); }, 460); }
  }

  function closeSheet() {
    state.sheetId = null;
    state.auto = false;
    clearTimeout(state.autoTimer);
    var sheet = $('#sheet');
    sheet.hidden = true;
    sheet.setAttribute('aria-hidden', 'true');
    if (state.view === 'cards') renderCards();
  }

  /* ---------------------------------------------------------- quiz */
  function newQuiz() {
    state.quiz = { score: 0, streak: 0, asked: 0, total: 8, target: null, options: [], locked: false, done: false };
    nextQuestion();
  }

  function nextQuestion() {
    var q = state.quiz;
    var pool = currentList();
    var target = pool[Math.floor(Math.random() * pool.length)];
    var same = shuffle(CARDS.filter(function (c) { return c.cat === target.cat && c.id !== target.id; }));
    var other = shuffle(CARDS.filter(function (c) { return c.cat !== target.cat && c.id !== target.id; }));
    var distract = same.slice(0, 2).concat(other.slice(0, 1));
    while (distract.length < 3) distract = distract.concat(shuffle(CARDS.filter(function (c) {
      return c.id !== target.id && distract.indexOf(c) < 0;
    })).slice(0, 3 - distract.length));
    q.target = target.id;
    q.options = shuffle(distract.slice(0, 3).concat([target]));
    q.locked = false;
    renderQuiz();
    setTimeout(function () { if (state.view === 'quiz' && !state.quiz.locked) play(q.target); }, 320);
  }

  function renderQuiz() {
    var q = state.quiz;
    if (!q) { newQuiz(); return; }

    if (q.done) {
      var stars = q.score >= 8 ? '⭐⭐⭐' : q.score >= 6 ? '⭐⭐' : '⭐';
      $('#view').innerHTML =
        '<div class="quiz-prompt" style="margin-top:34px">' +
          '<div style="font-size:74px;line-height:1">🏆</div>' +
          '<div class="day-title" style="font-size:28px;margin-top:6px">You did it!</div>' +
          '<div class="day-sub" style="font-size:17px">' + q.score + ' of ' + q.total + '</div>' +
          '<div style="font-size:32px;margin-top:8px">' + stars + '</div>' +
        '</div>' +
        '<button class="play-all" data-restart="1" style="margin-top:22px">Play again</button>' +
        '<button class="play-all" data-closequiz="1" style="background:#fff">Back to cards</button>';
      return;
    }

    $('#view').innerHTML =
      '<div class="quiz-top">' +
        '<span class="pill">⭐ ' + q.score + '</span>' +
        '<span class="pill">' + (q.asked + 1) + ' / ' + q.total + '</span>' +
        '<span class="pill">🔥 ' + q.streak + '</span>' +
      '</div>' +
      '<div class="quiz-prompt">' +
        '<button class="listen-btn" data-listen="1" aria-label="Play the word again">🔊</button>' +
        '<div class="quiz-hint">Listen… then tap the picture!</div>' +
      '</div>' +
      '<div class="options">' + q.options.map(function (c) {
        return '<button class="opt" data-opt="' + c.id + '" aria-label="picture">' + c.svg + '</button>';
      }).join('') + '</div>' +
      '<div class="feedback" id="fb" aria-live="polite"></div>';
  }

  function answer(id, el) {
    var q = state.quiz;
    if (!q || q.locked || q.done) return;
    var fb = $('#fb');
    if (id === q.target) {
      q.locked = true;
      q.score++; q.streak++;
      el.classList.add('right');
      if (fb) { fb.textContent = q.streak >= 3 ? '🎉 ' + q.streak + ' in a row!' : '🎉 Yes! Good job!'; fb.classList.remove('bad'); }
      var t = cardById(q.target);
      setTimeout(function () { play(t.id); }, 260);
      setTimeout(function () {
        q.asked++;
        if (q.asked >= q.total) { q.done = true; renderQuiz(); }
        else nextQuestion();
      }, 1250);
    } else {
      el.classList.add('wrong');
      q.streak = 0;
      if (fb) { fb.textContent = 'Not that one. Try again!'; fb.classList.add('bad'); }
      setTimeout(function () { if (fb) { fb.textContent = ''; fb.classList.remove('bad'); } }, 1100);
    }
  }

  /* ---------------------------------------------------------- daily 5 */
  function dailyList() {
    var d = new Date();
    var seed = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    var out = [];
    for (var i = 0; i < 5; i++) {
      var cat = CATS[(seed + i) % CATS.length];
      var list = CARDS.filter(function (c) { return c.cat === cat.id; });
      out.push(list[(seed * 7 + i * 3) % list.length]);
    }
    return out;
  }

  function dailyDone() { return LS.get('daily.' + todayKey(), []); }
  function markDone(id) {
    var d = dailyDone();
    if (d.indexOf(id) < 0) { d.push(id); LS.set('daily.' + todayKey(), d); }
  }

  function renderDaily() {
    var list = dailyList();
    var done = dailyDone();
    var doneCount = list.filter(function (c) { return done.indexOf(c.id) >= 0; }).length;

    $('#view').innerHTML =
      '<div class="day-head">' +
        '<div>' +
          '<div class="day-title">Daily 5</div>' +
          '<div class="day-sub">' + dateLabel() + ' · ' + doneCount + ' of 5 heard</div>' +
        '</div>' +
        '<div class="dots">' + list.map(function (c) {
          return '<span class="dot' + (done.indexOf(c.id) >= 0 ? ' on' : '') + '"></span>';
        }).join('') + '</div>' +
      '</div>' +
      '<button class="play-all" data-playall="1">🔁 Play all 5</button>' +
      list.map(function (c, i) {
        var isDone = done.indexOf(c.id) >= 0;
        return '<button class="day-card' + (isDone ? ' done' : '') + '" data-day="' + c.id + '" aria-label="' + c.w + ' — ' + c.line + '" style="animation-delay:' + (i * 40) + 'ms">' +
          '<span class="day-art">' + c.svg + '</span>' +
          '<span class="day-txt"><span class="day-word">' + c.w + '</span><span class="day-line">' + c.line + '</span></span>' +
          '<span class="day-play">' + (isDone ? '✓' : '▶') + '</span>' +
        '</button>';
      }).join('');
    warm(list.map(function (c) { return c.id; }));
  }

  /* ---------------------------------------------------------- router */
  function render() {
    $$('.tab').forEach(function (t) {
      t.classList.toggle('is-on', t.getAttribute('data-view') === state.view);
    });
    if (state.view === 'cards') renderCards();
    else if (state.view === 'quiz') { if (!state.quiz) newQuiz(); else renderQuiz(); }
    else if (state.view === 'daily') renderDaily();
    $('#view').scrollTop = 0;
  }

  function go(view) {
    if (state.view === view) return;
    state.view = view;
    closeSheetIfOpen();
    if (view === 'quiz') { newQuiz(); }
    render();
  }

  function closeSheetIfOpen() {
    if (!$('#sheet').hidden) {
      state.sheetId = null;
      state.auto = false;
      clearTimeout(state.autoTimer);
      $('#sheet').hidden = true;
      $('#sheet').setAttribute('aria-hidden', 'true');
    }
  }

  /* ---------------------------------------------------------- events */
  document.addEventListener('click', function (e) {
    var t = e.target;
    var el = t.closest ? t.closest('[data-cat],[data-open],[data-speed],[data-auto],[data-step],[data-play],[data-close],[data-opt],[data-listen],[data-restart],[data-closequiz],[data-playall],[data-day],[data-view]') : null;
    if (!el) return;

    var d;

    if ((d = el.getAttribute('data-view')) !== null && el.classList.contains('tab')) {
      go(d); return;
    }
    if (el.getAttribute('data-close') !== null) { closeSheet(); return; }
    if (el.hasAttribute('data-cat')) {
      state.cat = el.getAttribute('data-cat');
      renderCards(); return;
    }
    if (el.hasAttribute('data-open')) { openSheet(el.getAttribute('data-open'), false); return; }
    if (el.hasAttribute('data-speed')) {
      state.speed = el.getAttribute('data-speed');
      LS.set('speed', state.speed);
      var isOn = state.speed === 'slow';
      $$('[data-speed]').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-speed') === state.speed); });
      if (state.sheetId) play(state.sheetId);
      return;
    }
    if (el.hasAttribute('data-auto')) {
      state.auto = !state.auto;
      $$('[data-auto]').forEach(function (b) { b.classList.toggle('is-on', state.auto); });
      if (state.auto) {
        if (!state.sheetId) {
          var list = currentList();
          openSheet(list[0].id, true);
        } else play(state.sheetId, function () {
          clearTimeout(state.autoTimer);
          state.autoTimer = setTimeout(function () { step(1); }, 780);
        });
      } else {
        clearTimeout(state.autoTimer);
      }
      return;
    }
    if (el.hasAttribute('data-step')) { step(parseInt(el.getAttribute('data-step'), 10)); return; }
    if (el.hasAttribute('data-play')) { if (state.sheetId) play(state.sheetId); return; }
    if (el.hasAttribute('data-listen')) { if (state.quiz && state.quiz.target) play(state.quiz.target); return; }
    if (el.hasAttribute('data-opt')) { answer(el.getAttribute('data-opt'), el); return; }
    if (el.hasAttribute('data-restart')) { newQuiz(); return; }
    if (el.hasAttribute('data-closequiz')) { go('cards'); return; }
    if (el.hasAttribute('data-day')) {
      var id = el.getAttribute('data-day');
      play(id);
      markDone(id);
      el.classList.remove('tapped'); void el.offsetWidth; el.classList.add('tapped');
      renderDaily();
      return;
    }
    if (el.hasAttribute('data-playall')) {
      var list2 = dailyList();
      var i = 0;
      var goNext = function () {
        if (i >= list2.length) { renderDaily(); return; }
        var c = list2[i++];
        markDone(c.id);
        play(c.id, function () { setTimeout(goNext, 500); });
      };
      goNext();
      return;
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeSheet();
  });

  var muteBtn = $('#muteBtn');
  function paintMute() {
    muteBtn.textContent = state.muted ? '🔇' : '🔊';
    muteBtn.classList.toggle('is-off', state.muted);
  }
  muteBtn.addEventListener('click', function () {
    state.muted = !state.muted;
    LS.set('muted', state.muted);
    paintMute();
    if (!state.muted && lastPlayed) play(lastPlayed);
  });

  /* ---------------------------------------------------------- self test */
  window.__probe = function () {
    return {
      sheetId: state.sheetId,
      view: state.view,
      speed: state.speed,
      auto: state.auto,
      playing: Object.keys(pool).filter(function (k) { return !pool[k].paused; })
        .map(function (k) { return k + ' @' + pool[k].currentTime.toFixed(2); })
    };
  };

  window.__selftest = function () {
    return new Promise(function (resolve) {
      var out = { cards: CARDS.length, cats: {}, svgCount: 0, korean: 0, errors: (window.__errs || []).slice(), audio: { ok: 0, bad: [], total: 0 }, sw: null, quiz: {}, daily: {} };
      CATS.forEach(function (c) {
        out.cats[c.id] = CARDS.filter(function (x) { return x.cat === c.id; }).length;
      });
      CARDS.forEach(function (c) {
        if (c.svg && c.svg.indexOf('<svg') === 0) out.svgCount++;
        if (/[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(c.w + c.line + c.say)) out.korean++;
      });
      // audio files
      var ids = [];
      CARDS.forEach(function (c) { ids.push(c.id + '.mp3'); ids.push(c.id + '-slow.mp3'); });
      out.audio.total = ids.length;
      Promise.all(ids.map(function (f) {
        return fetch('audio/' + f, { method: 'HEAD' }).then(function (r) {
          var len = parseInt(r.headers.get('content-length') || '0', 10);
          if (r.ok) out.audio.ok++; else out.audio.bad.push(f + ':' + r.status);
          return len;
        }).catch(function () { out.audio.bad.push(f + ':neterr'); return 0; });
      })).then(function () {
        // metadata decode check on a few
        var sample = ['fresh.mp3', 'puppy-slow.mp3', 'goodjob.mp3'];
        var checks = sample.map(function (f) {
          return new Promise(function (res) {
            var a = new Audio();
            var done = false;
            var fin = function (v) { if (!done) { done = true; res(f + '=' + v); } };
            a.onloadedmetadata = function () { fin(a.duration > 0.2 ? 'ok(' + a.duration.toFixed(2) + 's)' : 'short'); };
            a.onerror = function () { fin('error'); };
            a.src = 'audio/' + f;
            setTimeout(function () { fin('timeout'); }, 6000);
          });
        });
        Promise.all(checks).then(function (meta) {
          out.audioMeta = meta;
          if ('serviceWorker' in navigator) {
            navigator.serviceWorker.getRegistration().then(function (r) {
              out.sw = r ? (r.active ? 'active' : 'installing') : 'none';
              out.quiz.perQuestion = 4;
              out.daily.count = dailyList().length;
              out.daily.unique = new Set(dailyList().map(function (c) { return c.id; })).size;
              out.controls = {
                speed: !!$('[data-speed]'), auto: !!$('[data-auto]'), tabs: $$('.tab').length
              };
              resolve(out);
            }).catch(function () { out.sw = 'err'; resolve(out); });
          } else { out.sw = 'unsupported'; resolve(out); }
        });
      });
    });
  };

  /* ---------------------------------------------------------- debug sheet */
  if (/[?&]sheet=1/.test(location.search)) {
    $('#view').innerHTML = '<div class="sheetgrid">' + CARDS.map(function (c) {
      return '<div class="cell">' + c.svg + '<b>' + c.w + '</b></div>';
    }).join('') + '</div>';
    $('#view').style.paddingBottom = '30px';
    return;
  }

  /* ---------------------------------------------------------- boot */
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
  paintMute();
  render();
})();
