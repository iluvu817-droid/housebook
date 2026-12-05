/* 띠용이 파닉스 — app.js */
(function () {
  'use strict';

  /* ────────────────────────────  데이터  ──────────────────────────── */
  var LETTERS = [
    { L: 'A', s: 'ah',  w: 'apple',    e: '🍎', t: '입을 크게 벌리고 "아—" 손바닥을 입에 대 보세요.' },
    { L: 'B', s: 'buh', w: 'ball',     e: '⚽', t: '두 입술을 꾹 붙였다가 터뜨려요. 입술 앞에 종이를 대면 떨려요!' },
    { L: 'C', s: 'kuh', w: 'car',      e: '🚗', t: '목 안쪽에서 "크". 손을 목에 대면 울림이 느껴져요.' },
    { L: 'D', s: 'duh', w: 'dog',      e: '🐶', t: '혀끝을 윗잇몸에 붙였다 떼며 "드".' },
    { L: 'E', s: 'eh',  w: 'egg',      e: '🥚', t: '입꼬리를 옆으로 살짝 당기고 짧게 "에".' },
    { L: 'F', s: 'fff', w: 'fish',     e: '🐟', t: '윗니를 아랫입술에 살짝 대고 바람을 "프—".' },
    { L: 'G', s: 'guh', w: 'goat',     e: '🐐', t: '목에서 "그". 목에 손을 대고 울림을 확인해요.' },
    { L: 'H', s: 'huh', w: 'hat',      e: '👒', t: '손바닥에 입김을 "하—". 거울에 김 서리기 놀이!' },
    { L: 'I', s: 'ih',  w: 'insect',   e: '🐛', t: '입을 살짝 벌리고 짧게 "이".' },
    { L: 'J', s: 'juh', w: 'jam',      e: '🍯', t: '입술을 앞으로 살짝 내밀며 "즤".' },
    { L: 'K', s: 'kuh', w: 'kite',     e: '🪁', t: 'C와 똑같은 소리! 손바닥 앞에서 "크".' },
    { L: 'L', s: 'lll', w: 'lion',     e: '🦁', t: '혀끝을 윗니 뒤에 붙이고 "을—".' },
    { L: 'M', s: 'mmm', w: 'moon',     e: '🌙', t: '입을 다물고 "음—". 입술이 간질간질해요.' },
    { L: 'N', s: 'nnn', w: 'nose',     e: '👃', t: '혀끝을 윗니 뒤에 붙이고 코로 "은—".' },
    { L: 'O', s: 'aw',  w: 'octopus',  e: '🐙', t: '입을 동그랗게 크게 벌리고 "오—".' },
    { L: 'P', s: 'puh', w: 'pig',      e: '🐷', t: '두 입술을 바람으로 터뜨려요. 휴지 조각이 날아가요!' },
    { L: 'Q', s: 'kwuh', w: 'queen',   e: '👑', t: '"크"+"우"를 붙여 "쿠웃". 뒤에 u가 꼭 따라와요.' },
    { L: 'R', s: 'rrr', w: 'rabbit',   e: '🐰', t: '혀를 살짝 말아 "르—". 호랑이 소리처럼요.' },
    { L: 'S', s: 'sss', w: 'sun',      e: '☀️', t: '이빨을 붙이고 "스—". 뱀 소리!' },
    { L: 'T', s: 'tuh', w: 'tiger',    e: '🐯', t: '혀끝을 윗잇몸에 톡 치며 "트".' },
    { L: 'U', s: 'uh',  w: 'umbrella', e: '☂️', t: '입을 살짝 벌리고 짧게 "어".' },
    { L: 'V', s: 'vvv', w: 'van',      e: '🚐', t: '윗니를 아랫입술에 대고 떨며 "브—". F와 입모양은 같아요.' },
    { L: 'W', s: 'wuh', w: 'water',    e: '💧', t: '입술을 동그랗게 모아 "우".' },
    { L: 'X', s: 'ks',  w: 'box',      e: '📦', t: '"크"+"스"를 이어 "크스". 대부분 단어 끝에 와요(box).', note: '끝소리' },
    { L: 'Y', s: 'yuh', w: 'yo-yo',    e: '🪀', t: '"이"에서 "우"로 미끄러지듯 "여".' },
    { L: 'Z', s: 'zzz', w: 'zebra',    e: '🦓', t: '벌처럼 "즈—". 혀끝은 윗잇몸 뒤에.' }
  ];

  var CHANNELS = [
    {
      name: 'Alphablocks', emoji: '🅰️', sub: 'CBeebies · 영국',
      tags: ['3세+', '입모양·소리', '단계별'],
      why: '글자 블록이 이름이 아니라 소리("tuh", "puh")로 말해요. Red → Orange 단계 순서가 있어서 헤매지 않아요.',
      tip: '27개월엔 Red(1단계)만. 한 편 3~5분이라 한 번에 한 편이 딱이에요.',
      playlist: { id: 'PLSW2D61TnopSi2X7Fl9QvoYmllUbcEI9Q', title: 'LEVEL 1 (RED) · Phonics First Steps' },
      video: { id: 'lMgOj9qlky8', title: 'Letter Sounds: s a t p' },
      url: 'https://www.youtube.com/@officialalphablocks'
    },
    {
      name: 'Jolly Learning', emoji: '🎵', sub: 'Jolly Phonics 공식',
      tags: ['3세+', '42개 소리', '손동작'],
      why: '영국 학교에서 쓰는 Jolly Phonics 공식 채널. 42개 소리를 손동작과 함께 들려줘요.',
      tip: '아직 42개 전부는 무리예요. 엄마가 먼저 보고 "우리 알파벳 26개" 부분만 같이 봐 주세요.',
      video: { id: 'sz3s5lbuRNw', title: 'Jolly Phonics 42 Letter Sounds' },
      url: 'https://www.youtube.com/@JollyLearning'
    },
    {
      name: 'Jack Hartmann', emoji: '🥁', sub: 'Kids Music Channel',
      tags: ['2세+', '율동', 'A to Z'],
      why: 'a는 /a/ alligator, b는 /b/ baby — 노래 한 곡에 A~Z 첫소리가 다 들어 있어요. 몸으로 따라 하기 좋아요.',
      tip: '노래가 빨라요. "느리게"로 두고 한 번에 세 글자만 손가락으로 짚어 주세요.',
      video: { id: 'vwxNBQnhRrM', title: 'Learning Letter Sounds (Version 2)' },
      url: 'https://www.youtube.com/@JackHartmann'
    },
    {
      name: 'Ms Rachel', emoji: '🧸', sub: 'Toddler Learning',
      tags: ['2세+', '천천히', '입모양'],
      why: '말이 아주 천천히, 입모양이 크게 나와요. "B ball buh"처럼 소리와 단어를 붙여 줘서 27개월에게 가장 편해요.',
      tip: '영상이 길어요(30분+). 3~5분만 보고 끄는 게 좋아요. 엄마가 같이 "buh!" 따라 하면 효과 두 배.',
      video: { id: 'oVtzNpzuvoA', title: 'Learn with Ms Rachel — Phonics Song' },
      url: 'https://www.youtube.com/@msrachel'
    }
  ];

  var STORE = 'ddiane.phonics.v1';
  var ROUND_LEN = 8;
  var PALETTE = ['#FFE1D6', '#DDF0E4', '#FFF0C9', '#E4E8FB', '#FBE0F0', '#DCF1F4'];

  /* ────────────────────────────  상태  ──────────────────────────── */
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { saved = {}; }

  var S = {
    tab: 'sounds',
    accent: saved.accent === 'gb' ? 'gb' : 'us',
    slow: saved.slow === false ? false : true,
    level: saved.level || 1,
    current: saved.current || 'A',
    stars: saved.stars || 0,
    heard: saved.heard || {},
    game: null
  };

  function persist() {
    try {
      localStorage.setItem(STORE, JSON.stringify({
        accent: S.accent, slow: S.slow, level: S.level, current: S.current,
        stars: S.stars, heard: S.heard
      }));
    } catch (e) {}
  }

  /* ────────────────────────────  오디오  ──────────────────────────── */
  var player = new Audio();
  player.preload = 'auto';
  var playToken = 0;

  function byL(L) { for (var i = 0; i < LETTERS.length; i++) if (LETTERS[i].L === L) return LETTERS[i]; return LETTERS[0]; }

  // 파일 이름 규칙: s-B-us.mp3 / s-B-us-slow.mp3 / w-ball-us.mp3 / p-good-us.mp3
  function srcSound(L) { return 'audio/s-' + L + '-' + S.accent + (S.slow ? '-slow' : '') + '.mp3'; }
  function srcWord(w) { return 'audio/w-' + w.replace(/[^a-z-]/g, '') + '-' + S.accent + '.mp3'; }
  function srcPraise(k) { return 'audio/p-' + k + '-' + S.accent + '.mp3'; }

  function speech(text) {
    try {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = S.accent === 'gb' ? 'en-GB' : 'en-US';
      u.rate = S.slow ? 0.6 : 0.85;
      u.pitch = 1.1;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function play(src, fallbackText) {
    var my = ++playToken;
    try { player.pause(); } catch (e) {}
    player.src = src;
    var p = player.play();
    if (p && p.catch) {
      p.catch(function () {
        if (my !== playToken) return;
        if (fallbackText) speech(fallbackText);
      });
    }
  }

  function playLetter(L, opts) {
    opts = opts || {};
    var d = byL(L);
    var src = opts.wordOnly ? srcWord(d.w) : srcSound(d.L);
    var text = opts.wordOnly ? d.w : (d.s + '. ' + d.s + '. ' + d.w + '.');
    play(src, text);
  }

  /* ────────────────────────────  작은 도구들  ──────────────────────────── */
  function shuffle(a) {
    var r = a.slice();
    for (var i = r.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = r[i]; r[i] = r[j]; r[j] = t;
    }
    return r;
  }
  function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }
  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.remove('is-on'); }, 1600);
  }
  function burst(node) {
    var box = document.createElement('div');
    box.className = 'confetti-layer';
    var chars = ['⭐', '✨', '🌟', '💛'];
    for (var i = 0; i < 12; i++) {
      var s = document.createElement('span');
      s.textContent = chars[i % chars.length];
      s.style.left = (12 + Math.random() * 76) + '%';
      s.style.animationDelay = (Math.random() * 0.25) + 's';
      s.style.fontSize = (16 + Math.random() * 18) + 'px';
      box.appendChild(s);
    }
    (node || document.body).appendChild(box);
    setTimeout(function () { box.remove(); }, 1400);
  }

  /* ────────────────────────────  탭 1 · 소리 놀이  ──────────────────────────── */
  function viewSounds() {
    var d = byL(S.current);
    var learned = Object.keys(S.heard).length;
    return '' +
      '<div class="hero-card" style="--tint:' + PALETTE[LETTERS.indexOf(d) % PALETTE.length] + '">' +
        '<div class="hero-top">' +
          '<div class="letter-box"><span class="up">' + d.L + '</span><span class="low">' + d.L.toLowerCase() + '</span></div>' +
          '<div class="word-box"><span class="emoji">' + d.e + '</span><span class="word">' + d.w + '</span>' +
            (d.note ? '<span class="mini-tag">' + d.note + '</span>' : '') + '</div>' +
        '</div>' +
        '<p class="tip">' + d.t + '</p>' +
        '<div class="hero-actions">' +
          '<button class="big-play" data-act="play" data-letter="' + d.L + '"><span aria-hidden="true">🔊</span> 소리 듣기</button>' +
          '<button class="ghost-play" data-act="playWord" data-letter="' + d.L + '">단어만</button>' +
        '</div>' +
      '</div>' +
      '<div class="section-head"><h2>알파벳 26개</h2><span class="counter">' + learned + '/26 들었어요</span></div>' +
      '<div class="abc-grid">' +
        LETTERS.map(function (x) {
          var on = x.L === d.L ? ' is-on' : '';
          var done = S.heard[x.L] ? ' is-done' : '';
          return '<button class="abc' + on + done + '" data-act="pick" data-letter="' + x.L + '" aria-label="' + x.L + ' ' + x.w + '">' +
            '<span class="abc-L">' + x.L + x.L.toLowerCase() + '</span><span class="abc-e">' + x.e + '</span></button>';
        }).join('') +
      '</div>' +
      '<button class="why-card" data-act="guide">' +
        '<span class="why-emoji" aria-hidden="true">💡</span>' +
        '<span class="why-text"><b>"에이"가 아니라 "애"</b><br>이름을 먼저 배우면 읽기가 늦어져요. 왜 그런지 30초로 볼까요?</span>' +
        '<span class="why-go" aria-hidden="true">›</span>' +
      '</button>';
  }

  /* ────────────────────────────  탭 2 · 게임  ──────────────────────────── */
  var LEVEL_INFO = {
    1: { title: '소리 듣고 글자 찾기', desc: '소리를 듣고 맞는 글자를 눌러요' },
    2: { title: '그림 보고 글자 찾기', desc: '그림의 첫소리 글자를 찾아요' },
    3: { title: '단어 듣고 그림 찾기', desc: '들은 단어와 같은 그림을 찾아요' }
  };

  function newGame(level) {
    var pool = LETTERS.filter(function (x) { return x.L !== 'X'; });
    S.game = {
      level: level,
      queue: shuffle(pool).slice(0, ROUND_LEN),
      idx: 0,
      stars: 0,
      tries: 0,
      locked: false,
      q: null,
      done: false
    };
    nextQuestion();
  }

  function nextQuestion() {
    var g = S.game;
    if (!g) return;
    if (g.idx >= g.queue.length) { g.done = true; g.q = null; return; }
    var pool = LETTERS.filter(function (x) { return x.L !== 'X'; });
    var target = g.queue[g.idx];
    var others = shuffle(pool.filter(function (x) { return x.L !== target.L; })).slice(0, 2);
    g.q = { target: target, choices: shuffle([target].concat(others)) };
    g.tries = 0;
    g.locked = false;
  }

  function gamePromptAudio() {
    var g = S.game; if (!g || !g.q) return;
    var t = g.q.target;
    if (g.level === 3) play(srcWord(t.w), t.w + '.');
    else if (g.level === 2) play(srcWord(t.w), t.w + '.');
    else play(srcSound(t.L), t.s + '. ' + t.s + '. ' + t.w + '.');
  }

  function viewGame() {
    var g = S.game;
    if (!g) { newGame(S.level); g = S.game; }

    var head = '<div class="level-row">' +
      [1, 2, 3].map(function (n) {
        return '<button class="level-pill' + (g.level === n ? ' is-on' : '') + '" data-act="level" data-level="' + n + '">' +
          '<span class="lv">' + n + '단계</span><span class="lv-name">' + LEVEL_INFO[n].title + '</span></button>';
      }).join('') + '</div>';

    var stars = '<div class="star-row"><span class="star-count">⭐ ' + g.stars + ' / ' + ROUND_LEN + '</span>' +
      '<span class="dots">' + g.queue.map(function (_, i) {
        return '<i class="' + (i < g.idx ? 'done' : (i === g.idx ? 'now' : '')) + '"></i>';
      }).join('') + '</span></div>';

    if (g.done) {
      var msg = g.stars >= 7 ? '완벽해요! 띠용이 최고 🏆' : (g.stars >= 5 ? '아주 잘했어요! 👏' : '끝까지 해냈어요 🌱');
      var names = g.queue.map(function (x) { return x.L + x.e; }).join(' ');
      return head + '<div class="result-wrap"><div class="result-card">' +
        '<div class="result-emoji">' + (g.stars >= 7 ? '🏆' : '🌟') + '</div>' +
        '<h2>' + msg + '</h2>' +
        '<p class="result-stars">⭐ ' + g.stars + ' / ' + ROUND_LEN + ' · 모은 별 ' + S.stars + '개</p>' +
        '<p class="result-letters">' + names + '</p>' +
        '<p class="result-sub">한 번 더 하면 더 잘할 수 있어요</p>' +
        '<div class="result-actions">' +
          '<button class="big-play" data-act="again">한 번 더</button>' +
          '<button class="ghost-play" data-act="level" data-level="' + ((g.level % 3) + 1) + '">다음 단계</button>' +
        '</div></div></div>';
    }

    var q = g.q;
    var t = q.target;
    var promptCard = '';
    if (g.level === 1) {
      promptCard = '<div class="prompt prompt-listen">' +
        '<div class="prompt-badge">🎧 소리를 들어요</div>' +
        '<button class="listen-orb" data-act="replay" aria-label="다시 듣기"><span aria-hidden="true">🔊</span></button>' +
        '<p class="prompt-q">어떤 글자 소리일까?</p>' +
      '</div>';
    } else if (g.level === 2) {
      promptCard = '<div class="prompt">' +
        '<div class="prompt-badge">👀 그림을 봐요</div>' +
        '<div class="prompt-pic"><span class="pp-emoji">' + t.e + '</span>' +
          '<span class="pp-word">' + t.w + '</span>' +
          '<button class="pp-sound" data-act="replay" aria-label="단어 듣기">🔊</button></div>' +
        '<p class="prompt-q">첫소리는 어떤 글자?</p>' +
      '</div>';
    } else {
      promptCard = '<div class="prompt prompt-listen">' +
        '<div class="prompt-badge">🎧 단어를 들어요</div>' +
        '<button class="listen-orb" data-act="replay" aria-label="다시 듣기"><span aria-hidden="true">🔊</span></button>' +
        '<p class="prompt-q">같은 그림을 찾아봐</p>' +
      '</div>';
    }

    var choices = '';
    if (g.level === 3) {
      choices = '<div class="choices choices-pic">' +
        q.choices.map(function (c) {
          return '<button class="choice choice-pic" data-act="answer" data-letter="' + c.L + '">' +
            '<span class="ch-emoji">' + c.e + '</span>' +
            '<span class="ch-word">' + c.w + '</span></button>';
        }).join('') + '</div>';
    } else {
      choices = '<div class="choices">' +
        q.choices.map(function (c) {
          return '<button class="choice" data-act="answer" data-letter="' + c.L + '">' +
            '<span class="ch-L">' + c.L + '</span><span class="ch-l">' + c.L.toLowerCase() + '</span></button>';
        }).join('') + '</div>';
    }

    var momTips = [
      '정답을 맞히면 엄마도 같이 "맞다!" 하고 손뼉을 쳐 주세요.',
      '틀려도 괜찮아요. 이 앱은 벌점이 없고, 두 번 틀리면 정답을 살짝 보여 줘요.',
      '아이가 소리를 따라 하면 그 순간이 제일 좋은 순간이에요. 많이 칭찬해 주세요.',
      '한 번에 8문제면 충분해요. 다 하면 끄고, 저녁에 한 번만 더.',
      '엄마 입을 크게 움직여 주세요. 아이는 소리보다 입모양을 먼저 봐요.'
    ];
    var momTip = momTips[(new Date().getDate() + g.idx + g.level) % momTips.length];
    return head + stars + promptCard + choices +
      '<p class="game-hint">' + LEVEL_INFO[g.level].desc + '</p>' +
      '<div class="mom-card"><span class="mom-emoji" aria-hidden="true">👩‍👧</span>' +
      '<span class="mom-text"><b>엄마 팁</b> ' + momTip + '</span></div>';
  }

  function answer(L, btn) {
    var g = S.game;
    if (!g || g.locked || !g.q) return;
    var correct = g.q.target.L;
    if (L === correct) {
      g.locked = true;
      g.stars++;
      S.stars++;
      S.heard[correct] = true;
      persist();
      btn.classList.add('is-right');
      burst(btn);
      play(srcPraise(g.tries === 0 ? 'good' : 'good2'), 'Great job!');
      setTimeout(function () {
        g.idx++;
        nextQuestion();
        render();
      }, 1150);
    } else {
      g.tries++;
      btn.classList.add('is-wrong');
      btn.disabled = true;
      play(srcPraise('try'), 'Almost. Try again.');
      if (g.tries >= 2) {
        g.locked = true;
        var right = document.querySelector('.choice[data-letter="' + correct + '"]');
        if (right) right.classList.add('is-show');
        setTimeout(function () {
          g.idx++;
          nextQuestion();
          render();
        }, 1500);
      } else {
        setTimeout(function () { play(srcWord(g.q.target.w), g.q.target.w); }, 900);
      }
    }
  }

  /* ────────────────────────────  탭 3 · 채널  ──────────────────────────── */
  function viewChannels() {
    return '<div class="ch-intro">' +
        '<h2>파닉스 영상은 <b>한 편만</b></h2>' +
        '<p>줄줄이 보면 효과가 없어요. 엄마가 같이 앉아서 3~5분, 한 편. 끄고 나서 오늘 배운 소리를 손으로 짚어 주세요.</p>' +
      '</div>' +
      CHANNELS.map(function (c, i) {
        var vid = c.video.id;
        return '<article class="ch-card">' +
          '<div class="ch-head">' +
            '<span class="ch-emoji" aria-hidden="true">' + c.emoji + '</span>' +
            '<div><h3>' + c.name + '</h3><p class="ch-sub">' + c.sub + '</p></div>' +
            '<span class="ch-no">' + (i + 1) + '</span>' +
          '</div>' +
          '<div class="ch-tags">' + c.tags.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</div>' +
          '<p class="ch-why">' + c.why + '</p>' +
          '<p class="ch-tip"><b>띠용이 팁</b> ' + c.tip + '</p>' +
          '<a class="ch-thumb" href="https://www.youtube.com/watch?v=' + vid + '" target="_blank" rel="noopener">' +
            '<img src="https://i.ytimg.com/vi/' + vid + '/mqdefault.jpg" alt="" loading="lazy" width="320" height="180">' +
            '<span class="ch-play" aria-hidden="true">▶</span>' +
            '<span class="ch-vtitle">' + c.video.title + '</span>' +
          '</a>' +
          '<div class="ch-actions">' +
            '<a class="btn-primary" href="https://www.youtube.com/watch?v=' + vid + '" target="_blank" rel="noopener">영상 보기</a>' +
            (c.playlist
              ? '<a class="btn-ghost" href="https://www.youtube.com/playlist?list=' + c.playlist.id + '" target="_blank" rel="noopener">1단계 모음</a>' : '') +
            '<a class="btn-ghost" href="' + c.url + '" target="_blank" rel="noopener">채널 열기</a>' +
          '</div>' +
          (c.playlist ? '<p class="ch-note">모음: ' + c.playlist.title + '</p>' : '') +
        '</article>';
      }).join('') +
      '<div class="ch-outro">' +
        '<b>영상보다 먼저, 이 앱</b>' +
        '<p>영상은 일주일에 2~3번이면 충분해요. 매일은 🎧 소리 놀이 3분 — 엄마가 같이 "애!", "버!" 따라 해 주는 게 제일 좋아요.</p>' +
      '</div>';
  }

  /* ────────────────────────────  가이드 시트  ──────────────────────────── */
  function openGuide() {
    var b = document.getElementById('sheetBody');
    b.innerHTML = '' +
      '<section class="g-sec"><h3>왜 이름보다 소리 먼저?</h3>' +
      '<p>알파벳 이름을 먼저 외우면 아이는 글자를 <b>"에이"</b>라는 그림으로 기억해요. 그러면 <b>apple</b>을 만났을 때 "에이"가 안 보여서 읽기가 막혀요. 소리(<b>/æ/</b>)를 먼저 알면 <b>a-p-p-l-e</b>가 "애"로 시작한다는 걸 스스로 찾아냅니다. 그래서 이 앱은 이름을 가르치지 않아요.</p></section>' +
      '<section class="g-sec"><h3>이렇게 놀아 주세요</h3><ol>' +
      '<li><b>3분만.</b> 하루 두세 글자면 충분해요. 26개를 다 하지 않아도 돼요.</li>' +
      '<li><b>엄마가 먼저.</b> 앱이 소리를 내면 엄마도 같이 입을 움직여 주세요. 아이는 엄마 입을 봐요.</li>' +
      '<li><b>틀려도 그냥.</b> 이 앱은 벌점이 없어요. 두 번 틀리면 정답을 살짝 보여 주고 넘어가요.</li>' +
      '<li><b>끝나고 한 번 더.</b> 영상·앱을 끈 뒤 주방에서 "이거 뭐야? 애— 사과!"처럼 한 번만 이어 주세요.</li>' +
      '</ol></section>' +
      '<section class="g-sec"><h3>지금 단계 (27개월)</h3>' +
      '<p>아직 글자와 소리를 잇는 중이에요. <b>1단계(소리 듣고 글자 찾기)</b>만 반복해도 충분하고, 2·3단계는 3살 넘어가며 천천히 열어 주세요. 발음이 뭉개져도 괜찮아요 — 지금은 <b>소리에 흥미</b>만 붙이면 됩니다.</p></section>' +
      '<section class="g-sec"><h3>미국식 vs 영국식</h3>' +
      '<p>R 소리와 A 소리가 달라요. 집에서 쓰는 영어 전집(잉글리시에그 등)과 같은 쪽으로 맞춰 주세요. 바꾸는 건 위쪽 <b>US/UK</b> 버튼이에요.</p></section>' +
      '<section class="g-sec"><h3>홈 화면에 추가</h3>' +
      '<p>사파리에서 열고 <b>공유 → 홈 화면에 추가</b>. 인터넷이 느려도 소리는 한 번 들은 뒤 저장돼서 다시 들을 수 있어요.</p></section>';
    document.getElementById('sheetTitle').textContent = '엄마 가이드';
    document.getElementById('sheetWrap').hidden = false;
    document.body.classList.add('sheet-open');
  }
  function closeGuide() {
    document.getElementById('sheetWrap').hidden = true;
    document.body.classList.remove('sheet-open');
  }

  /* ────────────────────────────  렌더  ──────────────────────────── */
  function render(keepScroll) {
    var main = document.getElementById('main');
    var html = '';
    if (S.tab === 'sounds') html = viewSounds();
    else if (S.tab === 'game') html = viewGame();
    else html = viewChannels();
    main.innerHTML = '<div class="view view-' + S.tab + '">' + html + '</div>';

    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) {
      b.classList.toggle('is-on', b.getAttribute('data-tab') === S.tab);
    });
    document.getElementById('accentLabel').textContent = S.accent === 'gb' ? 'UK' : 'US';
    document.getElementById('accentFlag').textContent = S.accent === 'gb' ? '🇬🇧' : '🇺🇸';
    document.getElementById('speedLabel').textContent = S.slow ? '느리게' : '보통';
    document.getElementById('speedBtn').classList.toggle('is-slow', S.slow);
    if (!keepScroll) window.scrollTo(0, 0);
    if (S.tab === 'game' && S.game && S.game.q && !S.game.done) {
      setTimeout(gamePromptAudio, 420);
    }
  }

  /* ────────────────────────────  이벤트  ──────────────────────────── */
  document.getElementById('main').addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-act]');
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'pick') {
      S.current = t.getAttribute('data-letter');
      S.heard[S.current] = true;
      persist();
      render(true);
      playLetter(S.current, { force: true });
    } else if (act === 'play') {
      playLetter(t.getAttribute('data-letter'), { force: true });
    } else if (act === 'playWord') {
      playLetter(t.getAttribute('data-letter'), { wordOnly: true, force: true });
    } else if (act === 'guide') {
      openGuide();
    } else if (act === 'level') {
      S.level = parseInt(t.getAttribute('data-level'), 10) || 1;
      persist();
      newGame(S.level);
      render();
    } else if (act === 'again') {
      newGame(S.game ? S.game.level : S.level);
      render();
    } else if (act === 'replay') {
      gamePromptAudio();
    } else if (act === 'answer') {
      answer(t.getAttribute('data-letter'), t);
    }
  });

  document.querySelector('.tabbar').addEventListener('click', function (ev) {
    var b = ev.target.closest('.tab');
    if (!b) return;
    var tab = b.getAttribute('data-tab');
    if (tab === S.tab) return;
    S.tab = tab;
    if (tab === 'game' && !S.game) newGame(S.level);
    render();
  });

  document.getElementById('accentBtn').addEventListener('click', function () {
    S.accent = S.accent === 'us' ? 'gb' : 'us';
    persist();
    render();
    toast(S.accent === 'gb' ? '영국식 발음' : '미국식 발음');
    if (S.tab === 'sounds') playLetter(S.current, { force: true });
  });

  document.getElementById('speedBtn').addEventListener('click', function () {
    S.slow = !S.slow;
    persist();
    render();
    toast(S.slow ? '느리게' : '보통 속도');
    if (S.tab === 'sounds') playLetter(S.current, { force: true });
  });

  document.getElementById('sheetWrap').addEventListener('click', function (ev) {
    if (ev.target.closest('[data-act="closeSheet"]')) closeGuide();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeGuide(); });

  // iOS: 첫 터치에서 오디오 잠금 해제
  document.addEventListener('touchstart', function unlock() {
    try { player.load(); } catch (e) {}
    document.removeEventListener('touchstart', unlock);
  }, { once: true });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  render();
  window.__phonics = { S: S, LETTERS: LETTERS, play: play, srcSound: srcSound, srcWord: srcWord, player: player };
})();
