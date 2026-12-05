/* ORT 풍차돌리기 — 무료 사이트 & 스터디 노트
   - Stage별 대표 책 × 3회독(풍차) 체크를 localStorage에 저장
   - 링크는 2026-12-05 직접 열어 확인한 주소만 수록 */
(function () {
  'use strict';

  var KEY_ROT = 'ort.rot.v1';
  var KEY_CFG = 'ort.cfg.v1';
  var KEY_BOOKS = 'ort.books.v1';

  /* ---------------- data ---------------- */
  var PLAY = function (t, by, id, n) {
    return { k: 'playlist', t: t, by: by, u: 'https://www.youtube.com/playlist?list=' + id, n: n };
  };
  var VID = function (t, by, id) {
    return { k: 'video', t: t, by: by, u: 'https://www.youtube.com/watch?v=' + id };
  };

  var STAGES = [
    {
      k: '1', band: '#C9B6D9', bandKo: '라일락',
      line: '글자 없는 그림책 · 낱말 그림책',
      desc: '그림만 보고 엄마가 이야기를 만들어 주는 단계예요. 키퍼·비프·칩·플로피 얼굴부터 친해지면 좋아요.',
      meta: ['그림책', '1페이지 0~3낱말', '약 24권(구성에 따라 다름)'],
      books: ["At School", "Getting Up", "The Pancake", "Who Is It?", "Six in a Bed", "Floppy Floppy", "The Lost Teddy", "Look Out!"],
      videos: [
        PLAY('Oxford Reading Tree (ORT) - Stage 1', 'Clematis International School', 'PLP79ZgQM6J5c-2RHfYBVhKvd9dqEP7kdZ', '20편'),
        PLAY('Read-Aloud · Level 1', 'Harper Sharing', 'PLNJ-veBNtdjM', '38편'),
        PLAY('OXFORD READING TREE LEVEL 1', '영어책읽기 TV', 'PL8eXVAKIwUYQm4axzHx2Ydn_n78yXsfKS', '19편')
      ]
    },
    {
      k: '1+', band: '#F3B6C8', bandKo: '핑크',
      line: '한 페이지에 한 문장',
      desc: '“Go away, Floppy!” 같은 짧은 문장이 반복돼요. 영상 틀어 두고 같이 따라 말하기 좋은 구간.',
      meta: ['한 문장', '반복 패턴', '약 36권(판본에 따라 60권)'],
      books: ["Hide and Seek", "Reds and Blues", "Big Feet", "Look at Me", "Go Away, Floppy", "Kipper's Diary", "The Ice Cream", "The Headache", "Top Dog", "Shopping"],
      videos: [
        PLAY('ORT Stage 1 · 1+ 모음', 'Library At Home', 'PLs-0Og2IBruXmMf17ga7RRX3_GtLfNH_A', '49편'),
        PLAY('Read-Aloud · Level 1', 'Harper Sharing', 'PLNJ-veBNtdjM', '38편'),
        PLAY('Stories from Read with Oxford', 'Oxford Owl 공식', 'PLB5TN0ac12P8QxBoW8qSfmIpZIzqyBKi0', '공식')
      ]
    },
    {
      k: '2', band: '#E36A5A', bandKo: '레드',
      line: '한두 문장 · 이야기 흐름',
      desc: '새 낱말을 그림으로 유추하기 시작해요. 키퍼 생일·개키우기 같은 생활 이야기가 많아요.',
      meta: ['한두 문장', '그림 유추', '약 36권(판본에 따라 60권)'],
      books: ["A New Dog", "The Go-Kart", "Kipper's Birthday", "The Water Fight", "The Big Egg", "Spots!", "The Baby-sitter", "Kipper's Balloon", "The Chase", "Poor Floppy"],
      videos: [
        PLAY('oxford reading tree stage 2 (Red)', 'MKI Kids vids', 'PLFRNprpZBIf3X3oUqT9sr07rY0g-0WUzl', '전편'),
        PLAY('ORT Stage 2', 'Library At Home', 'PLs-0Og2IBruX5tVFWgjWrlE9OxGvG7ydL', '48편'),
        PLAY('Read-Aloud · Level 2', 'Harper Sharing', 'PLY3EWjZ6h8XI', '36편')
      ]
    },
    {
      k: '3', band: '#F2C14E', bandKo: '옐로',
      line: '문장이 조금 길어짐',
      desc: '인물의 표정·기분을 읽기 시작하는 단계. “이 장면에서 비프 기분은?” 하고 물어봐 주세요.',
      meta: ['두세 문장', '감정 읽기', '약 24~30권'],
      books: ["The Duck Race", "Sniff", "Pond Dipping", "The Ice Rink", "The Steel Band", "Nobody Wanted to Play", "A Cat in the Tree", "The Egg Hunt", "On the Sand", "At the Seaside"],
      videos: [
        PLAY('Oxford Reading tree Stage 3 (Yellow)', 'MKI Kids vids', 'PLFRNprpZBIf0x9A7Sa9uTrtzgg4faLOtn', '6편'),
        PLAY('Read-Aloud · Level 3', 'Harper Sharing', 'PLN6l6nSKVvu4', '23편'),
        PLAY('ORT-3단계', '알중치료중', 'PLRIwrRkr7nT87ZoFn-3TQNTtU3AQVlpP1', '10편')
      ]
    },
    {
      k: '4', band: '#5B8FD6', bandKo: '블루',
      line: '한 페이지 두 문장',
      desc: '사건의 시작·전개·결말이 또렷해져요. 읽고 나서 “무슨 일이 있었어?” 한 번 물어보세요.',
      meta: ['두 문장', '이야기 구조', '약 24권'],
      books: ["House for Sale", "The New House", "Come In!", "The Secret Room", "The Storm", "Nobody Got Wet", "The Flying Elephant", "Wet Paint"],
      videos: [
        PLAY('oxford reading tree stage 4', 'MKI Kids vids', 'PLFRNprpZBIf3BTV1IIn_20mH0cXBN255t', '6편'),
        PLAY('Read-Aloud · Level 4', 'Harper Sharing', 'PLNR9ebPbzujk', '24편'),
        PLAY('Leveled Reading Stage 4', 'Teacher Golf Phonics', 'PLTnpx_JgqrRTpWPwbpDhUM4SqfAF0MVbl', '8편')
      ]
    },
    {
      k: '5', band: '#4E9E6A', bandKo: '그린',
      line: '매직키 첫 등장',
      desc: '여기서부터 마법의 열쇠가 반짝이며 모험 시작. 아이들이 제일 좋아하는 구간이에요.',
      meta: ['네 문장 안팎', '매직키 시작', '약 24권'],
      books: ["The Magic Key", "Pirate Adventure", "The Dragon Tree", "Gran", "Castle Adventure", "Village in the Snow", "Underground Adventure", "A Monster Mistake"],
      videos: [
        PLAY('OXFORD READING TREE STAGE 5 STORIES', 'MKI Kids vids', 'PLFRNprpZBIf1vhmhxtit2JdZXqoZikzzi', '6편'),
        PLAY('Read-Aloud · Level 5', 'Harper Sharing', 'PLXoLUfvy71Jg', '18편'),
        PLAY('oxford reading tree level 5 · 6 stories', 'Arsal Reading Club', 'PLL2o_tuxEUoMkkxa1TdYT2EqVX8jsUU_4', '6편')
      ]
    },
    {
      k: '6', band: '#E98A3C', bandKo: '오렌지',
      line: '매직키 모험 본격',
      desc: '공룡·로빈후드·크리스마스처럼 배경지식이 있는 이야기가 나와요. 영상 1:1 매치가 특히 잘 맞는 단계.',
      meta: ['긴 문장', '배경지식', '약 18~24권'],
      books: ["In the Garden", "Kipper and the Giant", "The Outing", "Land of the Dinosaurs", "Robin Hood", "The Treasure Chest", "Christmas Adventure", "Paris Adventure"],
      videos: [
        PLAY('Oxford Reading Tree Stage 6 Stories', 'MKI Kids vids', 'PLFRNprpZBIf1FlDPNMLqCYDfuusLbkJIu', '6편'),
        PLAY('level 6 · Book Band 5 Green (6권 전편)', 'Arsal Reading Club', 'PLL2o_tuxEUoMMqTvg5U4H8mFBuaz2VpQ5', '6편'),
        PLAY('ORT Level 6 (한국어 요약 포함)', '책벌레, 책볼래?!', 'PLDsNKy9_S29pZzqJeJGjiLARc6XjOPdMm', '19편')
      ]
    },
    {
      k: '7', band: '#3FB3AE', bandKo: '터콰이즈',
      line: '긴 문장 · 32쪽',
      desc: '집중듣기 10분 안팎. 집중해서 들은 책은 다음 단계 올라갈 때 흘려듣기로 다시 돌려 주세요.',
      meta: ['32쪽', '집중듣기 10분', '약 18권'],
      books: ["Lost in the Jungle", "The Lost Key", "Red Planet", "Submarine Adventure", "The Broken Roof", "The Willow Pattern Plot"],
      videos: [
        PLAY('Oxford Reading tree level 7 전체', 'MKI Kids vids', 'PLFRNprpZBIf12HknNLn0an4JZvQypbIjF', '전편'),
        PLAY('Biff, Chip & Kipper Stories (Level 7 포함)', 'Fun Reading', 'PLhXGVxX1KWa6zghRsULK_klRvHluqvG_3', '22편')
      ]
    },
    {
      k: '8', band: '#8A79C4', bandKo: '퍼플',
      line: '챕터에 가까워짐',
      desc: '줄거리를 내 말로 3문장으로 말해 보기 좋은 단계. 그림 없이도 장면을 그려 보게 해 주세요.',
      meta: ['36쪽 안팎', '줄거리 말하기', '약 18권'],
      books: ["The Flying Carpet", "The Rainbow Machine", "The Evil Genie", "Save Floppy!", "Pocket Money", "Viking Adventure"],
      videos: [
        PLAY('Oxford reading tree level 8 stories', 'MKI Kids vids', 'PLFRNprpZBIf01VsCc0xBwT3ju8GhbHa_d', '전편'),
        PLAY('Oxford Reading Tree Read Aloud · All Stages', 'Arsal Reading Club', 'PLL2o_tuxEUoONUNB675nU9brv6Cyg477I', '253편')
      ]
    },
    {
      k: '9', band: '#C9A227', bandKo: '골드',
      line: 'ORT 리딩트리 마지막',
      desc: '여기까지 오면 챕터북으로 넘어갈 준비가 된 것. 9단계는 천천히, 대신 세 바퀴를 꼭.',
      meta: ['챕터북 입문', '3회독 권장', '약 18권'],
      books: ["Green Island", "Storm Castle", "Superdog", "The Litter Queen", "The Quest", "Survival Adventure"],
      videos: [
        PLAY('oxford reading tree level 9 stories', 'MKI Kids vids', 'PLFRNprpZBIf1_EP4Sjr9XmG39wlJfV0vL', '전편'),
        PLAY('Read-Aloud · All Stages', 'Arsal Reading Club', 'PLL2o_tuxEUoONUNB675nU9brv6Cyg477I', '253편')
      ]
    }
  ];

  var SITES = [
    {
      group: '옥스퍼드 공식 · 무료 eBook',
      items: [
        {
          icon: '🦉', name: 'Oxford Owl 무료 eBook 도서관', url: 'https://home.oxfordowl.co.uk/reading/free-ebooks/',
          tag: ['signup', '무료 가입'], tip: 'Biff·Chip·Kipper 포함 옥스퍼드 리딩북 100권+. 오디오로 읽어 줘서 영국 발음 듣기 좋아요. 컴퓨터·태블릿 권장.'
        },
        {
          icon: '🎬', name: 'Oxford Owl 스토리텔러 영상', url: 'https://home.oxfordowl.co.uk/storyteller-videos/',
          tag: ['free', '무료'], tip: '옥스퍼드 전문 스토리텔러가 읽어 주는 영상. Stage 4·5 「The Bigfoot Mystery」·「The Strange Old House」가 있어요.'
        },
        {
          icon: '📚', name: 'Biff, Chip & Kipper 책 가이드', url: 'https://home.oxfordowl.co.uk/bookshop/read-with-oxford/biff-chip-and-kipper/',
          tag: ['free', '무료'], tip: 'Stage별 책 소개와 무료 액티비티·스토리텔러 영상이 한 페이지에. 다음 단계 고를 때 참고.'
        },
        {
          icon: '▶️', name: 'Oxford Owl 공식 유튜브', url: 'https://www.youtube.com/oxfordowlhome',
          tag: ['free', '무료'], tip: '「Stories from Read with Oxford」 재생목록에 비프·칩·키퍼 이야기가 올라와 있어요.'
        }
      ]
    },
    {
      group: '영상으로 1:1 매치',
      items: [
        {
          icon: '📺', name: 'CBeebies · Biff & Chip', url: 'https://www.bbc.co.uk/cbeebies/shows/biff-and-chip',
          tag: ['uk', '영상은 영국만'], tip: 'ORT를 실사 드라마로 만든 BBC 프로그램. 게임·주제가·클립은 무료, 본편은 iPlayer(영국에서만 재생).'
        },
        {
          icon: '🎞️', name: 'iPlayer Biff and Chip 전편', url: 'https://www.bbc.co.uk/iplayer/episodes/m000zp0t',
          tag: ['uk', '영국 전용'], tip: '시리즈 3까지. 한국에서는 재생이 막히니 클립·유튜브로 대신 봐요.'
        },
        {
          icon: '🩺', name: 'CBeebies 유튜브 클립', url: 'https://www.youtube.com/watch?v=_Pr9-UYWwj0',
          tag: ['free', '무료'], tip: '영국 밖에서도 볼 수 있는 짧은 드라마 클립. 책 읽기 전에 흥미 돋우기로 한 편.'
        },
        {
          icon: '🎵', name: 'Super Simple Songs', url: 'https://supersimple.com/super-simple-songs/',
          tag: ['free', '무료'], tip: 'ORT는 이야기책이라 노래가 적어요. 리듬·동요로 귀를 틔우는 용도로 같이 쓰면 좋아요.'
        }
      ]
    },
    {
      group: '무료 프린트 (엄마표)',
      items: [
        {
          icon: '🖨️', name: '5분프린트', url: 'https://5minprint.com/',
          tag: ['free', '가입 없이'], tip: '유아~초2 무료 학습지 1,300장+. 영어 낱말·문장 학습지를 바로 출력할 수 있어요.'
        },
        {
          icon: '🧑‍🏫', name: '미래엔 맘티처', url: 'https://mom.mirae-n.com/',
          tag: ['signup', '무료 가입'], tip: '2세~예비초 한글·수학·영어 프린트 학습지. 20장까지 모아 찍기 가능.'
        },
        {
          icon: '🎨', name: '펀맘', url: 'https://funmom.tistory.com/',
          tag: ['free', '무료'], tip: '색칠·미로·숨은그림·영어 도안 1,000종+. 비상업용 개인 사용만 가능해요.'
        },
        {
          icon: '✂️', name: 'Super Simple 프린트', url: 'https://supersimple.com/content-type/free-printables/',
          tag: ['free', '무료'], tip: '동요 캐릭터 플래시카드·색칠·워크시트. 노래와 같은 그림이라 아이가 반가워해요.'
        }
      ]
    },
    {
      group: '한국어로 보는 풍차돌리기',
      items: [
        {
          icon: '🇰🇷', name: 'ORT 풍차돌리기 실전 가이드', url: 'https://www.youtube.com/watch?v=ZOvPgnFSIW4',
          tag: ['ko', '한국어'], tip: '영어강사 크리쌤의 4년 인기 영상. 윗단계 할 때 아래단계를 함께 돌리는 방법을 자세히 설명해요.'
        }
      ]
    }
  ];

  /* ---------------- state ---------------- */
  var rot = load(KEY_ROT, {});
  var cfg = load(KEY_CFG, { stage: '1', tab: 'home' });
  var extra = load(KEY_BOOKS, {});

  function load(k, d) {
    try {
      var v = JSON.parse(localStorage.getItem(k));
      return v && typeof v === 'object' ? v : d;
    } catch (e) { return d; }
  }
  function save(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }

  function slug(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'book';
  }
  function stageByKey(k) {
    for (var i = 0; i < STAGES.length; i++) if (STAGES[i].k === k) return STAGES[i];
    return STAGES[0];
  }
  function booksOf(st) {
    var list = st.books.slice();
    var add = extra[st.k] || [];
    for (var i = 0; i < add.length; i++) list.push(add[i]);
    return list;
  }
  function rotKey(st, title) { return st.k + '|' + slug(title); }
  function getRot(st, title) {
    var arr = rot[rotKey(st, title)];
    return Array.isArray(arr) && arr.length === 3 ? arr : [false, false, false];
  }
  function setRot(st, title, idx) {
    var arr = getRot(st, title).slice();
    arr[idx] = !arr[idx];
    rot[rotKey(st, title)] = arr;
    save(KEY_ROT, rot);
  }
  function bookChecks(st, title) {
    return getRot(st, title).filter(Boolean).length;
  }
  function stageTotals(st) {
    var books = booksOf(st), total = books.length * 3, done = 0;
    for (var i = 0; i < books.length; i++) done += bookChecks(st, books[i]);
    return { total: total, done: done, pct: total ? Math.round(done / total * 100) : 0 };
  }
  function allTotals() {
    var total = 0, done = 0;
    for (var i = 0; i < STAGES.length; i++) {
      var t = stageTotals(STAGES[i]);
      total += t.total; done += t.done;
    }
    return { total: total, done: done, pct: total ? Math.round(done / total * 100) : 0 };
  }
  function nextBook() {
    var order = STAGES.slice();
    var cur = order.findIndex(function (s) { return s.k === cfg.stage; });
    if (cur < 0) cur = 0;
    for (var pass = 0; pass < order.length; pass++) {
      var st = order[(cur + pass) % order.length];
      var books = booksOf(st);
      for (var i = 0; i < books.length; i++) {
        var c = bookChecks(st, books[i]);
        if (c < 3) return { st: st, title: books[i], round: c + 1 };
      }
    }
    return null;
  }

  /* ---------------- helpers ---------------- */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var esc = function (s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('on'); }, 1900);
  }
  function ringSVG(pct) {
    var r = 40, c = 2 * Math.PI * r, off = c * (1 - pct / 100);
    return '<div class="ring"><svg viewBox="0 0 96 96" aria-hidden="true">' +
      '<circle class="track" cx="48" cy="48" r="' + r + '"></circle>' +
      '<circle class="bar" cx="48" cy="48" r="' + r + '" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"></circle>' +
      '</svg><div class="ring-num">' + pct + '%<small>풍차</small></div></div>';
  }
  var CLASS_KEYS = { free: 1, signup: 1, uk: 1, ko: 1 };
  function tagHTML(tags) {
    var out = '';
    for (var i = 0; i < tags.length; i++) {
      var t = tags[i];
      if (CLASS_KEYS[t]) continue; /* 앞에 붙인 색상 키는 글자로 쓰지 않는다 */
      out += '<span class="tag ' + (t === '무료' || t === '가입 없이' ? 'free' : t === '무료 가입' ? 'signup' : t === '영국만' || t === '영국 전용' ? 'uk' : t === '한국어' ? 'ko' : '') + '">' + esc(t) + '</span>';
    }
    return out;
  }
  function videoHTML(v) {
    var icon = v.k === 'playlist' ? '≡' : v.k === 'video' ? '▶' : '⌕';
    var meta = (v.by || '') + (v.n ? ' · ' + v.n : '');
    return '<a class="link-card v-' + v.k + '" href="' + esc(v.u) + '" target="_blank" rel="noopener noreferrer">' +
      '<span class="badge" aria-hidden="true">' + icon + '</span>' +
      '<span class="lc-body"><span class="lc-t">' + esc(v.t) + '</span><span class="lc-m">' + esc(meta) + '</span></span>' +
      '<span class="arrow" aria-hidden="true">↗</span></a>';
  }

  /* ---------------- views ---------------- */
  function renderHome() {
    var all = allTotals();
    var nb = nextBook();
    var html = '';

    html += '<div class="card navy hero">' + ringSVG(all.pct) +
      '<div class="hero-copy"><h2>풍차 3바퀴 진행률</h2>' +
      '<p>' + all.done + ' / ' + all.total + '칸 체크</p>' +
      '<p class="hero-meta">' + (all.pct === 0 ? '첫 바퀴를 시작해 볼까요?' : all.pct < 34 ? '첫 바퀴 도는 중이에요' : all.pct < 100 ? '잘 돌고 있어요!' : '세 바퀴 완주! 🎉') + '</p></div></div>';

    if (nb) {
      html += '<div class="card today"><div class="today-head">' +
        '<span class="today-eyebrow">오늘의 한 권</span>' +
        '<span class="pill">' + esc(nb.st.k) + '단계 · ' + nb.round + '회독</span></div>' +
        '<p class="today-book">' + esc(nb.title) + '</p>' +
        '<p class="today-sub">' + esc(nb.st.line) + ' · ' + esc(nb.st.bandKo) + ' 북밴드<br>' +
        '영상 한 편 틀고 같이 듣고 → ' + nb.round + '회독 체크!</p>' +
        '<div class="btn-row">' +
        '<button class="btn primary" data-act="openstage" data-stage="' + esc(nb.st.k) + '" data-book="' + esc(nb.title) + '">이 책 체크하러 가기</button>' +
        '<button class="btn" data-act="tab" data-tab="sites">사이트 보기</button>' +
        '</div></div>';
    } else {
      html += '<div class="card today"><div class="today-head"><span class="today-eyebrow">오늘의 한 권</span></div>' +
        '<p class="today-book">전 단계 세 바퀴 완주 🎉</p><p class="today-sub">9단계까지 다 돌았어요. 이제 좋아하는 책으로 흘려듣기!</p></div>';
    }

    html += '<div class="section-title"><h2>단계별 진행</h2><span class="hint">눌러서 이동</span></div>';
    html += '<div class="strip">';
    for (var i = 0; i < STAGES.length; i++) {
      var st = STAGES[i], t = stageTotals(st);
      html += '<button class="mini-stage' + (st.k === cfg.stage ? ' is-on' : '') + '" data-act="openstage" data-stage="' + esc(st.k) + '">' +
        '<span class="ms-k">Stage</span><span class="ms-v">' + esc(st.k) + '</span>' +
        '<span class="ms-bar"><i style="width:' + t.pct + '%"></i></span></button>';
    }
    html += '</div>';

    html += '<div class="section-title"><h2>릴스에서 본 3가지 팁</h2></div>';
    html += '<div class="tips">' +
      '<div class="tip"><span class="ico">🔁</span><div><b>한 권당 2~3회 반복 재생</b><span>책 한 권을 여러 번. 처음엔 그림만, 다음엔 문장, 마지막엔 따라 말하기.</span></div></div>' +
      '<div class="tip"><span class="ico">📺</span><div><b>책과 영상을 1:1 매치</b><span>오늘 읽을 책과 같은 제목의 낭독 영상을 먼저 보여 주세요. 그림이 같아서 귀가 열려요.</span></div></div>' +
      '<div class="tip"><span class="ico">🎡</span><div><b>윗단계 갈 때 아래단계도 함께</b><span>5단계를 읽는 날 4단계를 한 권 더. 이게 ‘풍차돌리기’의 핵심이에요.</span></div></div>' +
      '</div>';

    html += '<p class="foot-note">팁 출처: 인스타그램 <a class="inline" href="https://www.instagram.com/share/BAXTPlND6F" target="_blank" rel="noopener noreferrer">@hattsay_mom.__ 릴스</a> · 링크는 2026-12-05에 직접 확인</p>';
    $('#view-home').innerHTML = html;
  }

  function renderStage() {
    var st = stageByKey(cfg.stage);
    var books = booksOf(st);
    var t = stageTotals(st);

    var html = '<div class="chips">';
    for (var i = 0; i < STAGES.length; i++) {
      var s = STAGES[i];
      html += '<button class="chip' + (s.k === st.k ? ' is-on' : '') + '" data-act="stage" data-stage="' + esc(s.k) + '">' + esc(s.k) + '</button>';
    }
    html += '</div>';

    html += '<div class="card stage-head">' +
      '<span class="band" style="background:' + st.band + '"></span>' +
      '<h2><span class="band-dot" style="background:' + st.band + '"></span>Stage ' + esc(st.k) + '</h2>' +
      '<p class="line">' + esc(st.line) + ' · ' + esc(st.bandKo) + ' 밴드</p>' +
      '<p class="desc">' + esc(st.desc) + '</p>' +
      '<div class="meta-row">' + st.meta.map(function (m) { return '<span class="pill">' + esc(m) + '</span>'; }).join('') + '</div>' +
      '<div class="prog"><span class="bar"><i style="width:' + t.pct + '%"></i></span><span class="num">' + t.pct + '%</span></div>' +
      '<p class="tiny muted" style="margin:6px 0 0">' + books.length + '권 × 3회독 = ' + t.total + '칸 중 ' + t.done + '칸 체크</p>' +
      '</div>';

    html += '<div class="card"><div class="section-title" style="margin:0 0 4px"><h2>풍차 체크리스트</h2><span class="hint">①②③ 눌러 체크</span></div>' +
      '<ul class="booklist">';
    for (var b = 0; b < books.length; b++) {
      var title = books[b], r = getRot(st, title), c = bookChecks(st, title);
      var custom = (extra[st.k] || []).indexOf(title) >= 0;
      html += '<li class="book' + (c === 3 ? ' is-done' : '') + '" data-book-row="' + esc(title) + '">' +
        '<span class="bt">' + esc(title) + (c === 3 ? ' 🌟' : '') + '</span>' +
        '<span class="ticks">';
      for (var k = 0; k < 3; k++) {
        html += '<button class="tick" data-act="tick" data-stage="' + esc(st.k) + '" data-book="' + esc(title) + '" data-idx="' + k + '"' +
          ' aria-pressed="' + (r[k] ? 'true' : 'false') + '" aria-label="' + esc(title) + ' ' + (k + 1) + '회독">' + (k + 1) + '</button>';
      }
      html += '</span>';
      if (custom) html += '<button class="del" data-act="delbook" data-stage="' + esc(st.k) + '" data-book="' + esc(title) + '" aria-label="' + esc(title) + ' 삭제">×</button>';
      html += '</li>';
    }
    html += '</ul>';
    html += '<div class="book-add"><input type="text" id="newBook" placeholder="우리 집 책 제목 추가 (예: The Snowman)" maxlength="60" aria-label="책 제목"><button class="btn sm yellow" data-act="addbook" data-stage="' + esc(st.k) + '">추가</button></div>' +
      '</div>';

    html += '<div class="section-title"><h2>Stage ' + esc(st.k) + ' 영상</h2><span class="hint">책과 1:1 매치</span></div>';
    for (var v = 0; v < st.videos.length; v++) html += videoHTML(st.videos[v]);
    html += '<a class="link-card v-search" href="https://www.youtube.com/results?search_query=' + encodeURIComponent('Oxford Reading Tree Stage ' + st.k + " read aloud") + '" target="_blank" rel="noopener noreferrer">' +
      '<span class="badge" aria-hidden="true">⌕</span><span class="lc-body"><span class="lc-t">유튜브에서 Stage ' + esc(st.k) + ' 더 찾기</span>' +
      '<span class="lc-m">낭독 영상 검색 결과로 이동</span></span><span class="arrow" aria-hidden="true">↗</span></a>';

    $('#view-stage').innerHTML = html;
  }

  function renderSites() {
    var html = '<div class="card tight" style="background:var(--yellow-soft);border-color:#EBD08A">' +
      '<p class="small" style="margin:0;color:#5C4708"><b>ORT는 원래 유료 교재예요.</b> 아래는 옥스퍼드가 무료로 열어 둔 eBook·영상·프린트만 모았어요. 링크는 2026-12-05에 하나씩 열어 확인했습니다.</p></div>';

    for (var g = 0; g < SITES.length; g++) {
      var grp = SITES[g];
      html += '<div class="section-title"><h2>' + esc(grp.group) + '</h2></div>';
      for (var i = 0; i < grp.items.length; i++) {
        var it = grp.items[i];
        html += '<a class="site" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer">' +
          '<span class="s-ico" aria-hidden="true">' + it.icon + '</span>' +
          '<span class="s-body"><span class="s-top"><h3>' + esc(it.name) + '</h3>' + tagHTML(it.tag) + '</span>' +
          '<span class="s-tip">' + esc(it.tip) + '</span>' +
          '<span class="s-url">' + esc(it.url.replace(/^https?:\/\//, '').replace(/\/$/, '')) + '</span></span></a>';
      }
    }
    html += '<p class="foot-note">영국 BBC iPlayer 영상은 영국 안에서만 재생돼요. 나머지는 한국에서 바로 열려요.</p>';
    $('#view-sites').innerHTML = html;
  }

  function renderGuide() {
    var html = '';
    html += '<div class="card">' +
      '<h2 style="font-family:\'Gowun Batang\',Georgia,serif;font-size:17px;margin:0 0 4px;color:var(--navy)">풍차돌리기란?</h2>' +
      '<p class="small muted" style="margin:0 0 14px">한 단계를 끝내고 다음으로 넘어가는 대신, 윗단계를 읽으면서 아래단계를 계속 함께 돌리는 방식이에요. 완벽하게 한 번 읽는 것보다 여러 번 도는 게 남는다는 생각.</p>' +
      '<div class="step"><span class="n">1</span><div><h3>책 한 권 = 영상 한 편</h3><p>오늘 읽을 책과 같은 제목의 낭독 영상을 먼저 봐요. 그림이 같아서 아이가 “이 책!” 하고 알아봐요.</p></div></div>' +
      '<div class="step"><span class="n">2</span><div><h3>같은 책 2~3회 반복</h3><p>1회독은 그림·이야기, 2회독은 문장 따라 말하기, 3회독은 아이가 먼저 말해 보기. 체크리스트 ①②③이 그래서 있어요.</p></div></div>' +
      '<div class="step"><span class="n">3</span><div><h3>새 단계로 갈 때 ‘한 칸 아래’를 한 권 더</h3><p>5단계 하는 날 4단계 한 권, 6단계 하는 날 5단계 한 권. 이미 아는 책이라 부담 없이 술술 읽혀요.</p></div></div>' +
      '<div class="step"><span class="n">4</span><div><h3>쉬어도 괜찮아요</h3><p>아이가 싫어하면 단계를 낮추거나 영상만 보여 주세요. 3회독은 목표지 숙제가 아니에요.</p></div></div>' +
      '</div>';

    html += '<div class="card"><div class="section-title" style="margin:0 0 8px"><h2>한 주 예시 (하루 10분)</h2></div>' +
      '<table class="week"><thead><tr><th>요일</th><th>오늘 할 것</th></tr></thead><tbody>' +
      '<tr><td>월</td><td>새 책 1권 + 영상 1편 (1회독)</td></tr>' +
      '<tr><td>화</td><td>같은 책 2회독 (따라 말하기)</td></tr>' +
      '<tr><td>수</td><td>같은 책 3회독 + 한 단계 아래 책 1권</td></tr>' +
      '<tr><td>목</td><td>새 책 1권 (1회독) + 월요일 책 흘려듣기</td></tr>' +
      '<tr><td>금</td><td>2회독 · 3회독 + 좋아하는 책 자유 선택</td></tr>' +
      '<tr><td>주말</td><td>쉬기 · 영상만 · Oxford Owl eBook 한 권</td></tr>' +
      '</tbody></table>' +
      '<p class="quote">“한 책을 여러 번 도는 게 낫지, 한 번에 완벽하게 하려다 지치는 게 제일 아까워요.” — 한국어 풍차돌리기 가이드에서</p>' +
      '</div>';

    html += '<div class="card"><div class="section-title" style="margin:0 0 6px"><h2>Oxford Owl 쓰는 법</h2></div>' +
      '<p class="small muted" style="margin:0 0 8px">① oxfordowl.co.uk 접속 → ② 오른쪽 위 <b>Join us</b> → ③ Parent로 가입(이름·이메일·비밀번호만) → ④ 메일 확인 링크 클릭 → ⑤ Free eBooks에서 <b>Oxford Reading Tree</b> 고르기.</p>' +
      '<p class="small muted" style="margin:0">eBook은 휴대폰보다 컴퓨터·태블릿이 보기 편해요. 책 아래 <b>오디오 버튼</b>을 누르면 영국 발음으로 읽어 줘요.</p>' +
      '</div>';

    html += '<div class="card"><div class="section-title" style="margin:0 0 8px"><h2>내 기록</h2></div>' +
      '<p class="small muted" style="margin:0 0 12px">체크는 이 아이폰 안에만 저장돼요(서버 전송 없음). 기기를 바꾸면 사라져요.</p>' +
      '<button class="danger-btn" data-act="reset">체크 기록 모두 지우기</button>' +
      '<p class="foot-note" style="padding-bottom:0">맨 위 ? 를 눌러도 이 화면이 열려요 · 만든 날 2026-12-05</p>' +
      '</div>';

    $('#view-guide').innerHTML = html;
  }

  /* ---------------- render ---------------- */
  function setTab(tab) {
    cfg.tab = tab; save(KEY_CFG, cfg);
    var views = ['home', 'stage', 'sites', 'guide'];
    for (var i = 0; i < views.length; i++) {
      $('#view-' + views[i]).classList.toggle('on', views[i] === tab);
    }
    var btns = document.querySelectorAll('.tabbar button');
    for (var j = 0; j < btns.length; j++) {
      btns[j].classList.toggle('is-on', btns[j].getAttribute('data-tab') === tab);
    }
    if (tab === 'stage') renderStage();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function renderAll() {
    renderHome();
    renderStage();
    renderSites();
    renderGuide();
    setTab(cfg.tab || 'home');
  }

  /* ---------------- sheet ---------------- */
  function openSheet(title, bodyHTML) {
    $('#sheetTitle').textContent = title;
    $('#sheetBody').innerHTML = bodyHTML;
    $('#sheetWrap').hidden = false;
  }
  function closeSheet() { $('#sheetWrap').hidden = true; }

  /* ---------------- events ---------------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act');

    if (act === 'tab') {
      setTab(el.getAttribute('data-tab'));
      return;
    }
    if (act === 'stage') {
      cfg.stage = el.getAttribute('data-stage'); save(KEY_CFG, cfg);
      renderStage(); renderHome(); setTab('stage');
      return;
    }
    if (act === 'openstage') {
      cfg.stage = el.getAttribute('data-stage'); save(KEY_CFG, cfg);
      renderStage(); renderHome(); setTab('stage');
      var bk = el.getAttribute('data-book');
      if (bk) {
        setTimeout(function () {
          var row = document.querySelector('[data-book-row="' + bk.replace(/"/g, '\\"') + '"]');
          if (row) {
            row.scrollIntoView({ block: 'center', behavior: 'smooth' });
            row.style.transition = 'background .4s';
            row.style.background = 'var(--yellow-soft)';
            setTimeout(function () { row.style.background = ''; }, 1400);
          }
        }, 80);
      }
      return;
    }
    if (act === 'tick') {
      var stk = el.getAttribute('data-stage');
      var title = el.getAttribute('data-book');
      var idx = parseInt(el.getAttribute('data-idx'), 10);
      var st = stageByKey(stk);
      setRot(st, title, idx);
      var c = bookChecks(st, title);
      el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
      var row = el.closest('.book');
      if (row) {
        row.classList.toggle('is-done', c === 3);
        var bt = row.querySelector('.bt');
        if (bt) bt.innerHTML = esc(title) + (c === 3 ? ' 🌟' : '');
      }
      var t2 = stageTotals(st);
      var prog = document.querySelector('#view-stage .stage-head .prog');
      if (prog) {
        prog.querySelector('.bar i').style.width = t2.pct + '%';
        prog.querySelector('.num').textContent = t2.pct + '%';
      }
      var cnt = document.querySelector('#view-stage .stage-head .tiny');
      if (cnt) cnt.textContent = booksOf(st).length + '권 × 3회독 = ' + t2.total + '칸 중 ' + t2.done + '칸 체크';
      if (c === 3) toast('🎉 ' + title + ' 세 바퀴 완주!');
      renderHome();
      return;
    }
    if (act === 'addbook') {
      var inp = $('#newBook');
      var val = inp ? inp.value.trim() : '';
      var sk = el.getAttribute('data-stage');
      if (!val) { if (inp) inp.focus(); return; }
      var stg = stageByKey(sk);
      var exists = booksOf(stg).some(function (b) { return b.toLowerCase() === val.toLowerCase(); });
      if (exists) { toast('이미 목록에 있어요'); return; }
      extra[sk] = extra[sk] || [];
      extra[sk].push(val);
      save(KEY_BOOKS, extra);
      renderStage(); renderHome();
      toast('“' + val + '” 추가했어요');
      return;
    }
    if (act === 'delbook') {
      var sk2 = el.getAttribute('data-stage');
      var tt = el.getAttribute('data-book');
      openSheet('책 삭제', '<p class="small muted" style="margin:0 0 14px">“' + esc(tt) + '”을(를) 목록에서 지울까요? 체크한 기록도 함께 사라져요.</p>' +
        '<div class="btn-row"><button class="btn primary" data-act="delbook-confirm" data-stage="' + esc(sk2) + '" data-book="' + esc(tt) + '">삭제</button>' +
        '<button class="btn" data-act="closesheet">그만두기</button></div>');
      return;
    }
    if (act === 'delbook-confirm') {
      var sk3 = el.getAttribute('data-stage');
      var tb = el.getAttribute('data-book');
      extra[sk3] = (extra[sk3] || []).filter(function (b) { return b !== tb; });
      save(KEY_BOOKS, extra);
      delete rot[rotKey(stageByKey(sk3), tb)];
      save(KEY_ROT, rot);
      closeSheet(); renderStage(); renderHome();
      return;
    }
    if (act === 'closesheet') { closeSheet(); return; }
    if (act === 'reset') {
      openSheet('체크 기록 지우기', '<p class="small muted" style="margin:0 0 14px">Stage별 3회독 체크를 모두 지워요. 추가한 책 목록은 그대로 남아요.</p>' +
        '<div class="btn-row"><button class="btn primary" data-act="reset-confirm">모두 지우기</button>' +
        '<button class="btn" data-act="closesheet">그만두기</button></div>');
      return;
    }
    if (act === 'reset-confirm') {
      rot = {}; save(KEY_ROT, rot);
      closeSheet(); renderAll(); toast('체크를 모두 지웠어요');
      return;
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target && e.target.id === 'newBook') {
      var btn = document.querySelector('[data-act="addbook"]');
      if (btn) btn.click();
    }
    if (e.key === 'Escape') closeSheet();
  });

  /* ---------------- pwa ---------------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  renderAll();
})();
