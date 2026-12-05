/* 학습지 카드함 — 무료 프린트 학습지 7곳
   저장은 이 기기의 localStorage 에만 (즐겨찾기 · 오늘 뽑은 표시) */

(function () {
  'use strict';

  /* ---------- 사이트 7곳 (2026-12-06 주소 확인) ---------- */
  var SITES = [
    {
      id: 'miraen',
      no: 1,
      name: '미래엔 맘티처',
      en: 'MOM TEACHER',
      host: 'mom.mirae-n.com',
      url: 'https://mom.mirae-n.com/',
      subjects: ['hangul', 'math', 'english', 'play'],
      ages: ['toddler', 'pre'],
      guest: false,
      paid: false,
      ageText: '만 2세~취학 전',
      desc: '교과서를 만드는 미래엔의 유아 학습지. 한글·수학·영어·한자·창의미술·과학·지능개발을 단계별로 무한 출력해요.',
      tags: ['한글떼기', '초등준비', '단계별 1~4'],
      steps: [
        '회원가입부터 (카카오·페이스북으로도 돼요). 가입만 하면 학습지는 전부 무료예요.',
        '과목 → 연령·단계 → 자료를 고르고 [담기]를 눌러요.',
        '마이페이지 → 내가 담은 학습지에서 한 번에 출력해요 (한 번에 20장까지).'
      ],
      goods: ['한글 1~4단계', '수와 셈', '미로·퍼즐', '창의미술', '초등준비'],
      note: '4세 이후에 진짜 힘이 나는 사이트예요. 지금은 지능개발(미로·찾기)이나 창의미술부터 한 장씩.'
    },
    {
      id: 'funmom',
      no: 2,
      name: '펀맘',
      en: 'FUNMUM',
      host: 'funmom.tistory.com',
      url: 'https://funmom.tistory.com/',
      subjects: ['hangul', 'math', 'english', 'play'],
      ages: ['toddler'],
      guest: true,
      paid: false,
      ageText: '3~6세',
      now: true,
      desc: '회원가입 없이 바로 뽑는 엄마표 홈스쿨 자료 1,100여 개. 선긋기·미로찾기·색칠·한글·숫자까지 다 있어요.',
      tags: ['선긋기 49', '미로찾기', '색칠 236'],
      steps: [
        '위쪽 메뉴에서 색칠공부·미로찾기·한글공부·수학공부 중에 골라요.',
        '글을 열고 학습지 그림을 누르면 원본 이미지가 새 창에 열려요.',
        '새 창 이미지를 길게 눌러 저장하거나, 인쇄 버튼으로 바로 뽑아요.'
      ],
      goods: ['유아용 미로찾기', '선긋기 학습지', '동물 색칠공부', '숫자쓰기', '한글 낱말카드'],
      note: '그림을 그냥 저장하면 흐려요. 꼭 눌러서 원본 새 창에서 저장하세요.'
    },
    {
      id: 'math11',
      no: 3,
      name: '일일수학',
      en: '11MATH',
      host: 'www.11math.com',
      url: 'https://www.11math.com/',
      subjects: ['math'],
      ages: ['pre', 'elem'],
      guest: true,
      paid: false,
      ageText: '예비초등~초6',
      desc: '학년·단원만 고르면 연산 문제지가 바로 만들어져요. 한 장에 40~50문항, 정답지는 QR로 바로.',
      tags: ['정답지 QR', '학년별 단원', '무한 생성'],
      steps: [
        '[연산문제지] → 학년 → 학기 → 단원 순서로 눌러요.',
        '미리보기에서 [출력하기]를 누르면 바로 인쇄돼요.',
        '[다른 문제지]를 누르면 같은 단원의 새 문제가 나와요. 정답은 QR을 찍거나 문제지 번호로 조회해요.'
      ],
      goods: ['1~6학년 연산', '받아올림·받아내림', '구구단', '분수·소수', '정답지'],
      note: '지금(27개월)은 이르고, 숫자를 읽기 시작하면 1학년 1학기부터 한 장씩.'
    },
    {
      id: 'chamjal',
      no: 4,
      name: '참잘했어요',
      en: 'CHAMJAL',
      host: 'www.chamjal.com',
      url: 'https://www.chamjal.com/',
      subjects: ['hangul', 'math', 'english', 'play'],
      ages: ['toddler', 'pre', 'elem'],
      guest: true,
      paid: true,
      ageText: '유아~초등',
      desc: '한글·수리·영어·한자·사회과학·엄마표 양식까지 폭이 넓어요. 무료 자료가 많고, 더 쓰려면 이용권.',
      tags: ['무료 자료 많음', 'AI 색칠공부', '엄마표 양식'],
      steps: [
        '위 메뉴에서 창의공부·한글공부·수리공부 중에 골라요.',
        '목록에서 [무료] 표시가 붙은 자료를 고르고 [상세보기]를 눌러요.',
        '[인쇄하기]로 바로 뽑아요. 자주 쓰는 건 [찜하기]로 모아둬요.'
      ],
      goods: ['선 긋기', '점 잇기', '숫자 쓰기', '가면 만들기', '생활계획표'],
      note: '무료 자료는 가입 없이도 볼 수 있어요. 유료 이용권은 급할 때만.'
    },
    {
      id: 'fiveprint',
      no: 5,
      name: '5분프린트',
      en: '5MIN PRINT',
      host: '5minprint.com',
      url: 'https://5minprint.com/',
      subjects: ['hangul', 'math', 'english', 'play'],
      ages: ['toddler', 'pre', 'elem'],
      guest: true,
      paid: false,
      ageText: '만 3세~초2',
      now: true,
      desc: '로그인 없이 A4로 바로 출력. 만 3세부터 초2까지 연령·학년으로 잘게 나뉘어 있어 고르기 쉬워요.',
      tags: ['가입 없이', 'A4 바로 출력', '만 3세부터'],
      steps: [
        '위쪽 [학습지 갤러리]를 눌러요.',
        '연령·학년(만 3세~초2)과 과목(한글·산수·영어·한자)으로 걸러요.',
        '자료를 열고 [출력하기]를 누르면 바로 인쇄돼요. 회원가입 없이도 돼요.'
      ],
      goods: ['색칠하기', '따라쓰기', '한글 낱말', '수 세기', '빈 학습지'],
      note: '지금은 [색칠하기]와 [따라쓰기]가 딱이에요. 만 3세 자료부터 보세요.'
    },
    {
      id: 'kizphonics',
      no: 6,
      name: 'Kiz Phonics',
      en: 'KIZ PHONICS',
      host: 'www.kizphonics.com',
      url: 'https://www.kizphonics.com/',
      subjects: ['english'],
      ages: ['toddler', 'pre'],
      guest: false,
      paid: true,
      ageText: '4~7세',
      desc: '알파벳 → 단모음 → 블렌드까지 파닉스를 단계별 워크시트·게임으로. 무료 자료와 회원 전용이 섞여 있어요.',
      tags: ['파닉스 단계', '일부 무료', '워크시트+게임'],
      steps: [
        '위 메뉴 [Phonics] 또는 [Worksheets]로 들어가요.',
        '알파벳 → 단모음 → 블렌드 순서로 단계를 골라요.',
        'Free 로 표시된 자료부터 받아 뽑아요. 나머지는 회원 가입이 필요해요.'
      ],
      goods: ['Alphabet', 'Short vowels', 'Blends', 'Sight words', 'Phonics games'],
      note: '한글보다 영어 소리가 먼저일 필요는 없어요. 4세쯤 알파벳부터 천천히.'
    },
    {
      id: 'kizclub',
      no: 7,
      name: 'KIZCLUB',
      en: 'KIZ CLUB',
      host: 'www.kizclub.com',
      url: 'https://www.kizclub.com/',
      subjects: ['english', 'play'],
      ages: ['toddler', 'pre', 'elem'],
      guest: true,
      paid: false,
      ageText: '4~8세',
      now: true,
      desc: 'ABC 카드·파닉스 카드·스토리 활동지·만들기까지 전부 무료. 영어를 처음 시작할 때 제일 편한 곳이에요.',
      tags: ['전부 무료', '플래시카드', '스토리 활동'],
      steps: [
        '위 메뉴에서 [Flashcards]나 [ABC Activities]를 눌러요.',
        '카드 묶음을 골라 PDF로 받아요.',
        'A4에 뽑아 코팅하거나, 두 장 뽑아 앞뒤로 붙이면 카드 완성.'
      ],
      goods: ['ABC Cards', 'Phonics Cards', 'Nursery Rhymes', 'Story Activities', 'Crafts'],
      note: '27개월엔 ABC 카드를 벽에 붙이고 소리만 같이 내는 것부터. 출력은 컬러가 좋아요.'
    }
  ];

  /* 요일별 오늘의 한 장 (0=일) */
  var PICKS = [
    { site: 'kizclub', title: 'KIZCLUB — ABC 카드 한 장', why: '일요일엔 소리 놀이. 알파벳 카드를 벽에 붙이고 같이 읽어요.' },
    { site: 'funmom', title: '펀맘 — 선긋기 한 장', why: '월요일은 손 힘 기르기. 직선·곡선 한 장이면 충분해요.' },
    { site: 'fiveprint', title: '5분프린트 — 만 3세 색칠하기', why: '화요일은 색칠. 큰 그림 한 장에 크레용으로 쓱싹.' },
    { site: 'kizclub', title: 'KIZCLUB — Nursery Rhymes 활동지', why: '수요일은 노래. 아는 동요 그림에 색칠하고 같이 불러요.' },
    { site: 'funmom', title: '펀맘 — 쉬운 미로찾기', why: '목요일은 길 찾기. 손가락으로 먼저, 그다음 크레용으로.' },
    { site: 'chamjal', title: '참잘했어요 — 점 잇기', why: '금요일은 점 잇기. 1·2·3 세면서 선을 이어봐요.' },
    { site: 'funmom', title: '펀맘 — 동물 색칠공부', why: '토요일은 놀이처럼. 좋아하는 동물 한 장 뽑아 같이 앉아요.' }
  ];

  var SUBJECT_COLOR = { hangul: 'var(--hangul)', math: 'var(--math)', english: 'var(--english)', play: 'var(--play)' };
  var SUBJECT_NAME = { hangul: '한글', math: '수학', english: '영어', play: '색칠·놀이' };
  var WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function todayKey() {
    var d = new Date();
    var m = ('0' + (d.getMonth() + 1)).slice(-2);
    var day = ('0' + d.getDate()).slice(-2);
    return d.getFullYear() + '-' + m + '-' + day;
  }
  function store(key, val) { try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, val); } catch (e) {} return null; }

  var state = {
    age: 'all',
    subject: 'all',
    guestOnly: false,
    freeOnly: false,
    favOnly: false,
    favs: {},
    prints: {}
  };

  /* ---------- 저장값 읽기 ---------- */
  SITES.forEach(function (s) { if (store('ws.fav.' + s.id) === '1') state.favs[s.id] = true; });
  try {
    var raw = store('ws.prints.v1');
    if (raw) {
      var obj = JSON.parse(raw);
      if (obj && obj.date === todayKey() && obj.ids) obj.ids.forEach(function (id) { state.prints[id] = true; });
      else if (obj && obj.date !== todayKey()) store('ws.prints.v1', JSON.stringify({ date: todayKey(), ids: [] }));
    }
  } catch (e) { store('ws.prints.v1', JSON.stringify({ date: todayKey(), ids: [] })); }

  function savePrints() { store('ws.prints.v1', JSON.stringify({ date: todayKey(), ids: Object.keys(state.prints) })); }

  /* ---------- 오늘의 한 장 ---------- */
  function renderPick() {
    var d = new Date();
    var rec = PICKS[d.getDay()];
    var site = SITES.filter(function (s) { return s.id === rec.site; })[0];
    $('#pickDay').textContent = WEEKDAY[d.getDay()] + '요일';
    $('#pickTitle').textContent = rec.title;
    $('#pickWhy').textContent = rec.why;
    var a = $('#pickOpen');
    a.href = site.url;
    a.setAttribute('aria-label', site.name + ' 새 창으로 열기');
    $('#pickSite').textContent = site.name + ' · ' + site.host;
  }

  /* ---------- 필터 ---------- */
  function matches(s) {
    if (state.age !== 'all' && s.ages.indexOf(state.age) === -1) return false;
    if (state.subject !== 'all' && s.subjects.indexOf(state.subject) === -1) return false;
    if (state.guestOnly && !s.guest) return false;
    if (state.freeOnly && s.paid) return false;
    if (state.favOnly && !state.favs[s.id]) return false;
    return true;
  }

  function tagHtml(s) {
    var out = [];
    if (s.now) out.push('<span class="tag tag--now">27개월 OK</span>');
    out.push('<span class="tag ' + (s.guest ? 'tag--guest' : '') + '">' + (s.guest ? '가입 없이' : '회원가입 무료') + '</span>');
    if (s.paid) out.push('<span class="tag tag--paid">일부 유료</span>');
    out.push('<span class="tag">' + s.ageText + '</span>');
    return out.join('');
  }

  function cardHtml(s) {
    var cls = 'card' + (state.favs[s.id] ? ' is-fav' : '') + (state.prints[s.id] ? ' stamped' : '');
    return '' +
      '<article class="' + cls + '" data-id="' + s.id + '" style="--tab:' + SUBJECT_COLOR[s.subjects[0]] + '">' +
        '<span class="stamp-mark" aria-hidden="true">뽑음<br>오늘</span>' +
        '<div class="card-top">' +
          '<span class="num" aria-hidden="true">' + s.no + '</span>' +
          '<div class="card-name">' +
            '<h3>' + s.name + '</h3>' +
            '<p class="card-sub">' + s.en + ' · ' + s.host + '</p>' +
          '</div>' +
          '<button class="star" type="button" data-fav="' + s.id + '" aria-pressed="' + (state.favs[s.id] ? 'true' : 'false') + '" aria-label="' + s.name + ' 즐겨찾기">★</button>' +
        '</div>' +
        '<button class="card-detail" type="button" data-detail="' + s.id + '" aria-label="' + s.name + ' 뽑는 법 보기">' +
          '<span class="card-desc">' + s.desc + '</span>' +
          '<span class="tags">' + tagHtml(s) + '</span>' +
          '<span class="more">뽑는 법 보기 <span aria-hidden="true">›</span></span>' +
        '</button>' +
        '<div class="card-foot">' +
          '<a class="btn-open" href="' + s.url + '" target="_blank" rel="noopener noreferrer">바로 열기 <span aria-hidden="true">↗</span></a>' +
          '<button class="btn-stamp" type="button" data-stamp="' + s.id + '" aria-pressed="' + (state.prints[s.id] ? 'true' : 'false') + '">' + (state.prints[s.id] ? '뽑음 ✓' : '오늘 뽑음') + '</button>' +
        '</div>' +
      '</article>';
  }

  function render() {
    var shown = SITES.filter(matches);
    $('#list').innerHTML = shown.map(cardHtml).join('');
    $('#empty').hidden = shown.length > 0;
    var active = state.age !== 'all' || state.subject !== 'all' || state.guestOnly || state.freeOnly || state.favOnly;
    $('#countLine').innerHTML = shown.length + '곳' + (active ? '만 골라서 보는 중' : ' 전부 보기');
    renderToday();
  }

  function renderToday() {
    var n = Object.keys(state.prints).length;
    var txt = n === 0 ? '오늘은 아직 0장' : '오늘 ' + n + '장 뽑음';
    $('#todayText').textContent = txt;
    var dots = '';
    for (var i = 0; i < Math.min(n, 7); i++) dots += '<i></i>';
    $('#todayDots').innerHTML = dots;
  }

  /* ---------- 이벤트 ---------- */
  function bind() {
    $$('.chip[data-age]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.age = b.dataset.age;
        $$('.chip[data-age]').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        render();
      });
    });
    $$('.chip[data-subject]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.subject = b.dataset.subject;
        $$('.chip[data-subject]').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        render();
      });
    });

    var toggles = [
      ['#tGuest', 'guestOnly'],
      ['#tFree', 'freeOnly'],
      ['#tFav', 'favOnly']
    ];
    toggles.forEach(function (pair) {
      var el = $(pair[0]);
      el.addEventListener('click', function () {
        state[pair[1]] = !state[pair[1]];
        el.setAttribute('aria-pressed', state[pair[1]] ? 'true' : 'false');
        render();
      });
    });

    $('#reset').addEventListener('click', function () {
      state.age = 'all'; state.subject = 'all';
      state.guestOnly = false; state.freeOnly = false; state.favOnly = false;
      $$('.chip[data-age]').forEach(function (x) { x.classList.toggle('is-on', x.dataset.age === 'all'); });
      $$('.chip[data-subject]').forEach(function (x) { x.classList.toggle('is-on', x.dataset.subject === 'all'); });
      $('#tGuest').setAttribute('aria-pressed', 'false');
      $('#tFree').setAttribute('aria-pressed', 'false');
      $('#tFav').setAttribute('aria-pressed', 'false');
      render();
    });

    $('#list').addEventListener('click', function (ev) {
      var fav = ev.target.closest('[data-fav]');
      if (fav) {
        var fid = fav.dataset.fav;
        if (state.favs[fid]) { delete state.favs[fid]; store('ws.fav.' + fid, '0'); }
        else { state.favs[fid] = true; store('ws.fav.' + fid, '1'); }
        fav.setAttribute('aria-pressed', state.favs[fid] ? 'true' : 'false');
        var card = fav.closest('.card');
        if (card) card.classList.toggle('is-fav', !!state.favs[fid]);
        if (state.favOnly) render();
        return;
      }
      var st = ev.target.closest('[data-stamp]');
      if (st) { toggleStamp(st.dataset.stamp); return; }
      var det = ev.target.closest('[data-detail]');
      if (det) { openSheet(det.dataset.detail); }
    });

    $('#sheetStamp').addEventListener('click', function () {
      if (!currentId) return;
      toggleStamp(currentId);
      syncSheetStamp();
    });
    $('#sheetClose').addEventListener('click', closeSheet);
    $('#sheetBack').addEventListener('click', closeSheet);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });
  }

  function toggleStamp(id) {
    var on = !state.prints[id];
    if (on) state.prints[id] = true; else delete state.prints[id];
    savePrints();
    var card = $('.card[data-id="' + id + '"]');
    if (card) {
      card.classList.toggle('stamped', on);
      var btn = $('[data-stamp="' + id + '"]', card);
      if (btn) { btn.setAttribute('aria-pressed', on ? 'true' : 'false'); btn.textContent = on ? '뽑음 ✓' : '오늘 뽑음'; }
    }
    syncSheetStamp();
    renderToday();
  }

  /* ---------- 설명 시트 ---------- */
  var currentId = null;
  function openSheet(id) {
    var s = SITES.filter(function (x) { return x.id === id; })[0];
    if (!s) return;
    currentId = id;
    $('#sheetKicker').textContent = s.en + ' · ' + s.ageText;
    $('#sheetTitle').textContent = s.name;
    $('#sheetDesc').textContent = s.desc;
    var tags = document.getElementById('sheetTags');
    if (tags) tags.innerHTML = tagHtml(s);
    var steps = document.getElementById('sheetSteps');
    if (steps) steps.innerHTML = s.steps.map(function (t) { return '<li>' + t + '</li>'; }).join('');
    var goods = document.getElementById('sheetGoods');
    if (goods) goods.innerHTML = s.goods.map(function (t) { return '<span class="tag">' + t + '</span>'; }).join('');
    $('#sheetOpen').href = s.url;
    $('#sheetUrl').textContent = s.url;
    var note = document.getElementById('sheetNote');
    if (note) { note.textContent = s.note || ''; note.hidden = !s.note; }
    syncSheetStamp();
    $('#sheetBack').hidden = false;
    $('#sheet').hidden = false;
    document.body.classList.add('lock');
  }
  function syncSheetStamp() {
    if (!currentId) return;
    var on = !!state.prints[currentId];
    var b = $('#sheetStamp');
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.textContent = on ? '뽑음 ✓' : '오늘 뽑음';
  }
  function closeSheet() {
    $('#sheetBack').hidden = true;
    $('#sheet').hidden = true;
    document.body.classList.remove('lock');
    currentId = null;
  }

  /* ---------- 시작 ---------- */
  renderPick();
  bind();
  render();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
