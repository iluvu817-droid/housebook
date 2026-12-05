/* 언이의 인생 책장 — shelf of years */
(function () {
  'use strict';

  const KEY = 'shelf.v1';
  const DEFAULT_GOAL = 12;
  const PALETTE = [
    '#2f5d50', '#c6413a', '#1f3d5c', '#d9a42b', '#d9782d', '#7a4e8a',
    '#3e7ca6', '#8c9a3b', '#b5456b', '#4a4a8c', '#a8452a', '#5b7f6e',
    '#2b2b2b', '#c9b18a'
  ];
  const $ = (s, r) => (r || document).querySelector(s);
  const params = new URLSearchParams(location.search);
  const EMBED = params.get('embed') === '1';
  const EDITABLE = !EMBED || params.get('edit') === '1';
  const THIS_YEAR = new Date().getFullYear();

  /* ── data ─────────────────────────────── */
  // 실제 기록: 노션 「아똥이랑 경제 책수다」에 12월 3일 첫 책으로 정한 《부자의 그릇》
  const SEED = [{
    id: 'seed-bujaui-geureut',
    title: '부자의 그릇',
    author: '이즈미 마사토',
    year: '2026',
    started: '2026-12-03',
    finished: '',
    rating: 0,
    note: '적은 돈도 소중히 다루는 이야기가 기억에 남아 골랐어요',
    color: '#2f5d50',
    cover: ''
  }];

  let storageOk = true;
  let data = loadData();

  function loadData() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const o = JSON.parse(raw);
        if (o && Array.isArray(o.books)) {
          o.books = o.books.filter(b => b && b.title);
          o.goals = o.goals || {};
          o.v = 1;
          return o;
        }
      }
    } catch (e) {
      storageOk = false;
    }
    return { v: 1, books: SEED.slice(), goals: {} };
  }

  function saveData() {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      storageOk = true;
    } catch (e) {
      storageOk = false;
      if (!EMBED) toast('이 화면에서는 저장이 막혀 있어요 — 사파리에서 열어 주세요');
    }
  }

  const uid = () => 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

  /* ── helpers ──────────────────────────── */
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function autoColor(title) {
    return PALETTE[hash(title || 'book') % PALETTE.length];
  }

  function spineSize(title) {
    const h = hash(title || 'book');
    return {
      w: 18 + (h % 9) + Math.min(9, (title || '').length),
      h: 96 + ((h >> 4) % 5) * 8
    };
  }

  function textColor(hex) {
    const c = (hex || '#333333').replace('#', '');
    const n = parseInt(c.length === 3 ? c.split('').map(x => x + x).join('') : c, 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (r * 299 + g * 587 + b * 114) / 1000 > 158 ? '#241f19' : '#ffffff';
  }

  function yearOf(b) {
    if (b.year) return String(b.year);
    const d = (b.finished || b.started || '').slice(0, 4);
    return d || String(THIS_YEAR);
  }

  function fmtDate(iso) {
    if (!iso) return '';
    const p = iso.split('-');
    if (p.length < 3) return iso;
    return p[0] + '.' + p[1] + '.' + p[2];
  }

  function todayISO() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, ch => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
    ));
  }

  function starHTML(rating) {
    let out = '';
    for (let i = 1; i <= 5; i++) {
      out += i <= rating ? '★' : '<span class="off">★</span>';
    }
    return '<span class="stars-read">' + out + '</span>';
  }

  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2400);
  }

  /* ── render ───────────────────────────── */
  const shelvesEl = $('#shelves');
  const scrollMemory = {};

  function yearList() {
    const set = new Set([THIS_YEAR, THIS_YEAR - 1, THIS_YEAR - 2]);
    data.books.forEach(b => {
      const y = parseInt(yearOf(b), 10);
      if (y) set.add(y);
    });
    return Array.from(set)
      .filter(y => y >= THIS_YEAR - 30 && y <= THIS_YEAR + 1)
      .sort((a, b) => b - a);
  }

  function goalOf(year) {
    const g = data.goals[year];
    return Number(g) > 0 ? Number(g) : DEFAULT_GOAL;
  }

  function render() {
    // remember horizontal scroll per year
    Array.from(shelvesEl.children).forEach(s => {
      const y = s.dataset.year;
      const row = s.querySelector('.books');
      if (y && row) scrollMemory[y] = row.scrollLeft;
    });

    shelvesEl.innerHTML = '';
    yearList().forEach((year, idx) => {
      shelvesEl.appendChild(buildShelf(year, idx));
    });
  }

  function buildShelf(year, idx) {
    const shelf = document.createElement('section');
    shelf.className = 'shelf';
    shelf.dataset.year = String(year);

    const books = data.books.filter(b => yearOf(b) === String(year));
    const reading = books.filter(b => !b.finished);
    const done = books.filter(b => b.finished)
      .sort((a, b) => String(a.finished).localeCompare(String(b.finished)));
    const goal = goalOf(year);
    const pct = Math.min(100, Math.round((done.length / goal) * 100));

    const head = document.createElement('div');
    head.className = 'shelf-head';
    head.innerHTML = '<span class="year">' + year + '</span>';
    if (!books.length) shelf.classList.add('is-empty');
    shelf.appendChild(head);

    if (reading.length) {
      const strip = document.createElement('div');
      strip.className = 'reading-strip';
      strip.innerHTML = '<span>지금 읽는 중</span><span>' + reading.length + '권</span><span class="rule"></span>';
      shelf.appendChild(strip);
    }

    const row = document.createElement('div');
    row.className = 'books';

    let i = 0;
    reading.forEach(b => { row.appendChild(buildSpine(b, i++)); });
    done.forEach(b => { row.appendChild(buildSpine(b, i++)); });

    if (books.length && EDITABLE) {
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'slot slot-mini';
      add.dataset.year = String(year);
      add.setAttribute('aria-label', year + '년에 책 꽂기');
      add.innerHTML = '<span class="plus">＋</span>';
      add.addEventListener('click', () => openForm(null, year));
      row.appendChild(add);
    }

    if (!books.length) {
      if (EDITABLE) {
        const slot = document.createElement('button');
        slot.type = 'button';
        slot.className = 'slot';
        slot.dataset.year = String(year);
        slot.innerHTML = '<span class="plus">＋</span><span>이 해에<br>책 꽂기</span>';
        slot.addEventListener('click', () => openForm(null, year));
        row.appendChild(slot);
      } else {
        const hint = document.createElement('p');
        hint.className = 'hint';
        hint.style.margin = '0 0 6px 2px';
        hint.textContent = '아직 꽂힌 책이 없어요.';
        shelf.appendChild(hint);
      }
    }
    shelf.appendChild(row);

    const line = document.createElement('div');
    line.className = 'shelf-line';
    shelf.appendChild(line);

    const count = document.createElement('div');
    count.className = 'count';
    const showGoal = books.length > 0 || year === THIS_YEAR;
    const goalText = EDITABLE
      ? '<button type="button" class="goal-btn" data-year="' + year + '">목표 ' + goal + '권</button>'
      : '<span>목표 ' + goal + '권</span>';
    count.innerHTML =
      '<b>' + done.length + '권</b>' +
      (showGoal ? '<span>(' + goalText + ' · ' + pct + '%)</span>' : '') +
      (reading.length ? '<span class="dot">·</span><span>읽는 중 ' + reading.length + '권</span>' : '');
    shelf.appendChild(count);

    if (scrollMemory[year]) {
      requestAnimationFrame(() => { row.scrollLeft = scrollMemory[year] || 0; });
    }
    requestAnimationFrame(() => {
      if (row.scrollWidth > row.clientWidth + 4) row.classList.add('scrollable');
    });
    return shelf;
  }

  function buildSpine(book, index) {
    const size = spineSize(book.title);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'spine' + (book.finished ? '' : ' is-reading');
    b.dataset.id = book.id;
    b.style.setProperty('--w', size.w + 'px');
    b.style.setProperty('--h', size.h + 'px');
    b.style.setProperty('--i', index);
    const color = book.color || autoColor(book.title);
    b.style.setProperty('--c', color);
    b.style.setProperty('--tc', textColor(color));
    b.title = book.title + (book.author ? ' · ' + book.author : '');
    b.setAttribute('aria-label',
      book.title + (book.author ? ', ' + book.author : '') +
      (book.finished ? ', ' + fmtDate(book.finished) + ' 완독' : ', 읽는 중'));

    const face = document.createElement('span');
    face.className = 'spine-face';

    const span = document.createElement('span');
    span.className = 'spine-title';
    span.textContent = book.title;
    face.appendChild(span);

    if (!book.finished) {
      const mk = document.createElement('span');
      mk.className = 'bookmark';
      face.appendChild(mk);
    }
    b.appendChild(face);
    b.addEventListener('animationend', () => { b.style.animation = 'none'; }, { once: true });
    return b;
  }

  /* ── card ─────────────────────────────── */
  let openCardEl = null;
  let openSpineEl = null;
  let cardOpenedAt = 0;
  let scrollGuardUntil = 0;

  function closeCard() {
    if (openCardEl) openCardEl.remove();
    if (openSpineEl) openSpineEl.classList.remove('is-open');
    openCardEl = null;
    openSpineEl = null;
  }

  function openCard(book, spineEl) {
    if (openCardEl && openSpineEl === spineEl) { closeCard(); return; }
    closeCard();
    const shelf = spineEl.closest('.shelf');
    const color = book.color || autoColor(book.title);

    const cover = book.cover
      ? '<div class="cover" style="--c:' + color + '"><img src="' + esc(book.cover) + '" alt="" loading="lazy">' +
        '<span class="cover-t" hidden>' + esc(book.title) + '</span><span class="cover-a" hidden>' + esc(book.author || '') + '</span></div>'
      : '<div class="cover invented" style="--c:' + color + '">' +
          '<span class="cover-t">' + esc(book.title) + '</span>' +
          '<span class="cover-a">' + esc(book.author || '') + '</span>' +
        '</div>';

    const meta =
      '<h3 class="card-title">' + esc(book.title) + '</h3>' +
      '<p class="card-author">' + esc(book.author || '지은이 미상') + '</p>' +
      '<div class="card-line">' +
        (book.finished
          ? '<span>' + fmtDate(book.finished) + ' 완독</span>'
          : '<span class="badge">읽는 중' + (book.started ? ' · ' + fmtDate(book.started) + ' 시작' : '') + '</span>') +
        (book.rating ? starHTML(book.rating) : '') +
      '</div>';

    let acts = '';
    if (EDITABLE) {
      acts =
        '<div class="card-acts">' +
          (!book.finished ? '<button type="button" class="act-primary" data-act="finish" data-id="' + book.id + '">완독했어요</button>' : '') +
          '<span class="grow"></span>' +
          '<button type="button" class="act" data-act="edit" data-id="' + book.id + '">고치기</button>' +
          '<button type="button" class="act warn" data-act="remove" data-id="' + book.id + '">빼기</button>' +
        '</div>';
    }

    const card = document.createElement('article');
    card.className = 'card';
    card.style.setProperty('--c', color);
    card.innerHTML =
      '<button type="button" class="card-x" data-act="close" aria-label="닫기">✕</button>' +
      '<div class="card-top">' + cover + '<div class="card-meta">' + meta + '</div></div>' +
      (book.note ? '<p class="card-note">' + esc(book.note) + '</p>' : '') +
      acts;

    // a broken cover image falls back to the drawn cover
    const img = card.querySelector('.cover img');
    if (img) {
      img.addEventListener('error', () => {
        const box = img.parentNode;
        box.classList.add('invented');
        img.remove();
        Array.from(box.querySelectorAll('[hidden]')).forEach(n => { n.hidden = false; });
        box.querySelector('.cover-t').textContent = book.title;
        box.querySelector('.cover-a').textContent = book.author || '';
      });
    }

    shelf.appendChild(card);
    placeCard(card, spineEl, shelf);
    spineEl.classList.add('is-open');
    openCardEl = card;
    openSpineEl = spineEl;
    cardOpenedAt = Date.now();
    scrollGuardUntil = Date.now() + 450;
  }

  function placeCard(card, spineEl, shelf) {
    const shelfRect = shelf.getBoundingClientRect();
    const sRect = spineEl.getBoundingClientRect();
    const cw = card.offsetWidth;
    const ch = card.offsetHeight;
    const vw = document.documentElement.clientWidth;
    const maxLeft = Math.max(2, vw - 8 - shelfRect.left - cw);
    // 책등을 가리지 않도록 오른쪽 → 왼쪽 → 가운데 순서로 놓는다
    let left = sRect.right - shelfRect.left + 10;
    if (left > maxLeft) left = sRect.left - shelfRect.left - cw - 10;
    if (left < 2 || left > maxLeft) left = sRect.left - shelfRect.left + sRect.width / 2 - cw / 2;
    left = Math.max(2, Math.min(left, maxLeft));

    const line = shelf.querySelector('.shelf-line');
    const row = shelf.querySelector('.books');
    const lineTop = line.getBoundingClientRect().top - shelfRect.top;
    const rowH = row ? row.offsetHeight : 0;
    // 책등을 가리지 않도록 선반 위쪽에 띄우고, 자리가 없으면 선반에 겹쳐 놓는다
    const vh = window.innerHeight;
    let top = lineTop - rowH - ch - 6;
    let below = false;
    if (shelfRect.top + top < 8) {
      // 위에 자리가 없으면 권수 줄 아래로 (화면 안에 들어올 때만)
      const countEl = shelf.querySelector('.count');
      const countH = countEl ? countEl.offsetHeight + 22 : 26;
      if (shelfRect.top + lineTop + countH + ch < vh - 12) {
        top = lineTop + countH;
        below = true;
      } else if (shelfRect.top + lineTop + 14 + ch < vh - 12) {
        top = lineTop + 14;
        below = true;
      } else {
        top = lineTop - ch - 12;
      }
    }
    card.classList.toggle('card-below', below);
    card.style.left = left + 'px';
    card.style.top = top + 'px';
  }

  /* ── form ─────────────────────────────── */
  const sheetLayer = $('#sheetLayer');
  const storeLayer = $('#storeLayer');
  const fTitle = $('#f-title');
  const fAuthor = $('#f-author');
  const fDate = $('#f-date');
  const fYear = $('#f-year');
  const fNote = $('#f-note');
  const fCover = $('#f-cover');
  const starRow = $('#starRow');
  const swatchRow = $('#swatches');
  const previewSpine = $('#previewSpine');
  const previewText = $('#previewSpineText');
  const saveBtn = $('#saveBtn');
  const sheetTitle = $('#sheetTitle');

  let editingId = null;
  let formRating = 0;
  let formColor = '';

  function fillYears(selected) {
    const years = [];
    for (let y = THIS_YEAR + 1; y >= THIS_YEAR - 12; y--) years.push(y);
    if (selected && years.indexOf(Number(selected)) === -1) years.push(Number(selected));
    fYear.innerHTML = years.map(y => '<option value="' + y + '">' + y + '</option>').join('');
    fYear.value = String(selected || THIS_YEAR);
  }

  function buildStars() {
    Array.from(starRow.children).forEach(btn => {
      const v = Number(btn.dataset.star);
      btn.classList.toggle('on', v <= formRating);
      btn.setAttribute('aria-checked', v === formRating ? 'true' : 'false');
    });
  }

  function buildSwatches() {
    swatchRow.innerHTML = '';
    const auto = document.createElement('button');
    auto.type = 'button';
    auto.className = 'sw-auto' + (formColor ? '' : ' sel');
    auto.textContent = '자동';
    auto.addEventListener('click', () => { formColor = ''; buildSwatches(); updatePreview(); });
    swatchRow.appendChild(auto);

    PALETTE.forEach(c => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sw' + (formColor === c ? ' sel' : '');
      b.style.background = c;
      b.setAttribute('aria-label', '책등 색 ' + c);
      b.addEventListener('click', () => { formColor = c; buildSwatches(); updatePreview(); });
      swatchRow.appendChild(b);
    });
  }

  function updatePreview() {
    const title = fTitle.value.trim() || '책 제목';
    const color = formColor || autoColor(fTitle.value.trim() || 'book');
    const size = spineSize(title);
    previewSpine.style.setProperty('--c', color);
    previewSpine.style.setProperty('--tc', textColor(color));
    previewSpine.style.width = Math.min(34, Math.max(20, size.w)) + 'px';
    previewSpine.style.height = Math.min(120, size.h) + 'px';
    previewText.textContent = title;
  }

  function openForm(book, presetYear) {
    editingId = book ? book.id : null;
    formRating = book ? Number(book.rating) || 0 : 0;
    formColor = book ? (book.color || '') : '';

    sheetTitle.textContent = book ? '책 고치기' : '책 꽂기';
    saveBtn.textContent = book ? '고쳐 두기' : '책장에 꽂기';

    fTitle.value = book ? book.title : '';
    fAuthor.value = book ? (book.author || '') : '';
    fDate.value = book ? (book.finished || '') : '';
    fNote.value = book ? (book.note || '') : '';
    fCover.value = book ? (book.cover || '') : '';
    fillYears(book ? yearOf(book) : (presetYear || THIS_YEAR));
    fYear.disabled = !!fDate.value;

    buildStars();
    buildSwatches();
    updatePreview();

    sheetLayer.hidden = false;
    document.body.classList.add('no-scroll');
    setTimeout(() => { if (!book) fTitle.focus({ preventScroll: true }); }, 180);
  }

  function closeForm() {
    sheetLayer.hidden = true;
    document.body.classList.remove('no-scroll');
    editingId = null;
  }

  starRow.addEventListener('click', e => {
    const btn = e.target.closest('[data-star]');
    if (!btn) return;
    const v = Number(btn.dataset.star);
    formRating = formRating === v ? 0 : v;
    buildStars();
  });

  fTitle.addEventListener('input', updatePreview);
  fDate.addEventListener('change', () => {
    if (fDate.value) {
      fYear.value = fDate.value.slice(0, 4);
      fYear.disabled = true;
    } else {
      fYear.disabled = false;
    }
  });

  saveBtn.addEventListener('click', () => {
    const title = fTitle.value.trim();
    if (!title) {
      fTitle.classList.remove('shake');
      void fTitle.offsetWidth;
      fTitle.classList.add('shake');
      fTitle.focus();
      return;
    }
    const date = fDate.value || '';
    let book;
    if (editingId) {
      book = data.books.find(b => b.id === editingId);
      if (!book) { closeForm(); return; }
    } else {
      book = { id: uid(), started: date ? '' : todayISO() };
      data.books.push(book);
    }
    book.title = title;
    book.author = fAuthor.value.trim();
    book.finished = date;
    book.year = date ? date.slice(0, 4) : fYear.value;
    book.rating = formRating;
    book.note = fNote.value.trim();
    book.color = formColor;
    book.cover = fCover.value.trim();
    if (!date && !book.started) book.started = todayISO();

    saveData();
    closeForm();
    render();
    const id = book.id;
    const spine = shelvesEl.querySelector('.spine[data-id="' + id + '"]');
    if (spine) {
      spine.scrollIntoView({ block: 'nearest', inline: 'center' });
      setTimeout(() => openCard(book, spine), 60);
    }
    toast('『' + title + '』 책장에 꽂았어요');
  });

  /* ── goal edit ────────────────────────── */
  function editGoal(btn) {
    const year = btn.dataset.year;
    const input = document.createElement('input');
    input.type = 'number';
    input.min = '1';
    input.max = '365';
    input.className = 'goal-input';
    input.value = goalOf(year);
    btn.replaceWith(input);
    input.focus();
    input.select();

    const commit = ok => {
      if (ok) {
        const n = Math.max(1, Math.min(365, parseInt(input.value, 10) || DEFAULT_GOAL));
        data.goals[year] = n;
        saveData();
      }
      render();
    };
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') commit(true);
      if (e.key === 'Escape') commit(false);
    });
    input.addEventListener('blur', () => commit(true));
  }

  /* ── events ───────────────────────────── */
  shelvesEl.addEventListener('click', e => {
    const spine = e.target.closest('.spine');
    if (spine) {
      const book = data.books.find(b => b.id === spine.dataset.id);
      if (book) openCard(book, spine);
      return;
    }
    const goal = e.target.closest('.goal-btn');
    if (goal) { editGoal(goal); return; }
  });

  document.addEventListener('click', e => {
    const act = e.target.closest('[data-act]');
    if (act) {
      const id = act.dataset.id;
      const book = id ? data.books.find(b => b.id === id) : null;
      const action = act.dataset.act;

      if (action === 'close') { closeCard(); return; }

      if (action === 'edit' && book) {
        closeCard();
        openForm(book);
        return;
      }

      if (action === 'remove') {
        if (act.dataset.confirmed === '1') {
          data.books = data.books.filter(b => b.id !== id);
          saveData();
          closeCard();
          render();
          toast('책을 책장에서 뺐어요');
        } else {
          const acts = act.closest('.card-acts');
          acts.innerHTML =
            '<span class="confirm">이 책을 뺄까요?</span>' +
            '<span class="grow"></span>' +
            '<button type="button" class="act" data-act="cancel-remove">그대로</button>' +
            '<button type="button" class="act warn" data-act="remove" data-id="' + id + '" data-confirmed="1">빼기</button>';
        }
        return;
      }

      if (action === 'cancel-remove') {
        render();
        return;
      }

      if (action === 'finish' && book) {
        book.finished = todayISO();
        book.year = book.finished.slice(0, 4);
        if (!book.started) book.started = book.finished;
        saveData();
        closeCard();
        render();
        toast('『' + book.title + '』 완독 축하해요 🎉');
        const spine = shelvesEl.querySelector('.spine[data-id="' + book.id + '"]');
        if (spine) setTimeout(() => openCard(book, spine), 80);
        return;
      }
    }

    // close card on outside tap
    if (Date.now() - cardOpenedAt < 120) return;
    if (openCardEl && !e.target.closest('.card')) closeCard();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!sheetLayer.hidden) closeForm();
      else if (!storeLayer.hidden) closeStore();
      else closeCard();
    }
  });

  window.addEventListener('resize', () => {
    closeCard();
  });
  // 책장 안에서 좌우로 넘길 때만 카드를 닫는다 (페이지 스크롤은 따라온다)
  shelvesEl.addEventListener('scroll', () => {
    if (Date.now() > scrollGuardUntil) closeCard();
  }, true);

  Array.from(document.querySelectorAll('[data-close]')).forEach(el => {
    el.addEventListener('click', () => { closeForm(); closeStore(); });
  });

  const addBtn = $('#addBtn');
  if (EDITABLE) {
    addBtn.addEventListener('click', () => openForm(null, THIS_YEAR));
  } else {
    addBtn.hidden = true;
    $('#moreBtn').hidden = true;
  }

  /* ── 보관함 ───────────────────────────── */
  let pendingImport = null;
  const storeText = $('#storeText');
  const storeMsg = $('#storeMsg');

  function openStore() {
    pendingImport = null;
    storeText.value = JSON.stringify(data, null, 2);
    storeMsg.hidden = true;
    storeLayer.hidden = false;
    document.body.classList.add('no-scroll');
  }
  function closeStore() {
    storeLayer.hidden = true;
    document.body.classList.remove('no-scroll');
  }

  $('#moreBtn').addEventListener('click', openStore);

  $('#copyBtn').addEventListener('click', async () => {
    storeText.select();
    storeText.setSelectionRange(0, storeText.value.length);
    try {
      await navigator.clipboard.writeText(storeText.value);
      storeMsg.hidden = false;
      storeMsg.textContent = '복사했어요. 메모 앱에 붙여 두세요.';
    } catch (e) {
      try { document.execCommand('copy'); storeMsg.hidden = false; storeMsg.textContent = '복사했어요.'; }
      catch (e2) { storeMsg.hidden = false; storeMsg.textContent = '길게 눌러 직접 복사해 주세요.'; }
    }
  });

  $('#importBtn').addEventListener('click', () => {
    let parsed = null;
    try { parsed = JSON.parse(storeText.value); } catch (e) { parsed = null; }
    if (!parsed || !Array.isArray(parsed.books)) {
      storeMsg.hidden = false;
      storeMsg.textContent = '책장 글이 아니에요. 보관함에서 복사한 글을 그대로 붙여 주세요.';
      return;
    }
    if (!pendingImport) {
      pendingImport = parsed;
      storeMsg.hidden = false;
      storeMsg.textContent = parsed.books.length + '권을 찾았어요. 한 번 더 누르면 이 책장이 그 글로 바뀝니다.';
      return;
    }
    data = { v: 1, books: parsed.books.filter(b => b && b.title), goals: parsed.goals || {} };
    saveData();
    pendingImport = null;
    closeStore();
    render();
    toast('책장을 되살렸어요');
  });

  /* ── boot ─────────────────────────────── */
  if (EMBED) document.body.classList.add('embed');
  render();

  (async function hydrate() {
    let hasSaved = false;
    try { hasSaved = !!localStorage.getItem(KEY); } catch (e) { hasSaved = false; }
    if (hasSaved) return;
    try {
      const res = await fetch('data.json', { cache: 'no-store' });
      if (!res.ok) return;
      const remote = await res.json();
      if (remote && Array.isArray(remote.books) && remote.books.length) {
        data = { v: 1, books: remote.books.filter(b => b && b.title), goals: remote.goals || {} };
        render();
      }
    } catch (e) { /* offline: 씨앗 책으로 보여 준다 */ }
  })();

  if (!storageOk && !EMBED) toast('저장이 막힌 화면이에요 — 보기 전용으로 열렸어요');

  if (!EMBED && 'serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
    });
  }
})();
