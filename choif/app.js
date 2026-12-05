/* 초이프 레시피북 — 데이터 불러오기 · 검색 · 상세 · 인쇄 */
(function () {
  'use strict';

  const CATS = ['전체', '덮밥·비빔밥', '면·파스타·국수', '국·찌개·탕·전골', '김밥·주먹밥·솥밥',
    '반찬·전·계란', '고기·생선 요리', '다이어트·샐러드', '빵·샌드위치·토스트', '밀프랩·도시락'];
  const EMOJI = { '덮밥·비빔밥': '🍚', '면·파스타·국수': '🍜', '국·찌개·탕·전골': '🍲', '김밥·주먹밥·솥밥': '🍙',
    '반찬·전·계란': '🥘', '고기·생선 요리': '🍖', '다이어트·샐러드': '🥗', '빵·샌드위치·토스트': '🥪', '밀밥': '🍱', '밀프랩·도시락': '🍱' };
  const FAV_KEY = 'choif_favs_v1';

  let DATA = [];
  let COMPS = [];
  let cat = '전체';
  let q = '';
  let sort = 'new';          // new | name | views
  let favOnly = false;
  let favs = new Set();
  let view = [];

  const $ = (s) => document.querySelector(s);
  const grid = $('#grid');
  const countEl = $('#count');

  try { favs = new Set(JSON.parse(localStorage.getItem(FAV_KEY) || '[]')); } catch (e) { favs = new Set(); }

  const thumb = (id) => `./assets/img/${id}.jpg`;
  const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function saveFavs() {
    try { localStorage.setItem(FAV_KEY, JSON.stringify([...favs])); } catch (e) {}
  }

  function matches(it) {
    if (cat !== '전체' && it.category !== cat) return false;
    if (favOnly && !favs.has(it.id)) return false;
    if (!q) return true;
    const hay = [it.dish, it.category, (it.ingredients || []).join(' '), (it.steps || []).join(' '), (it.hashtags || []).join(' ')].join(' ').toLowerCase();
    return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
  }

  function sortList(list) {
    const a = list.slice();
    if (sort === 'name') a.sort((x, y) => x.dish.localeCompare(y.dish, 'ko'));
    else if (sort === 'views') a.sort((x, y) => (y.views || 0) - (x.views || 0));
    else a.sort((x, y) => (y.date || '').localeCompare(x.date || ''));
    return a;
  }

  function renderChips() {
    const nav = $('#cats');
    const counts = {};
    DATA.forEach((d) => { counts[d.category] = (counts[d.category] || 0) + 1; });
    nav.innerHTML = CATS.map((c) => {
      const n = c === '전체' ? DATA.length : (counts[c] || 0);
      if (!n) return '';
      return `<button class="chip" data-cat="${esc(c)}" aria-pressed="${c === cat}">${EMOJI[c] || '🍽 '} ${esc(c)} ${n}</button>`;
    }).join('');
  }

  function cardHTML(it) {
    const ing = (it.ingredients || []).slice(0, 6).join(' · ');
    return `<div class="card" data-id="${it.id}" role="button" tabindex="0" aria-label="${esc(it.dish)} 상세 보기">
      <img class="thumb" src="${thumb(it.id)}" alt="${esc(it.dish)}" loading="lazy" decoding="async">
      <button class="star" data-fav="${it.id}" aria-pressed="${favs.has(it.id)}" aria-label="즐겨찾기">★</button>
      <div class="body">
        <span class="no">No.${String(it.no).padStart(3, '0')} · ${EMOJI[it.category] || ''} ${esc(it.category)}</span>
        <h3>${esc(it.dish)}</h3>
        <span class="meta">${esc((it.date || '').replace(/-/g, '.'))}${it.views ? ' · 조회 ' + it.views.toLocaleString() : ''}</span>
        <span class="ing">${esc(ing)}</span>
      </div>
    </div>`;
  }

  function render() {
    view = sortList(DATA.filter(matches));
    countEl.textContent = `${view.length}가지 레시피`;
    $('#prAll').textContent = DATA.length + '개';
    $('#prFav').textContent = favs.size + '개';
    $('#prCat').textContent = (cat === '전체' ? '전체' : cat) + ' ' + view.length + '개';
    $('#prView').textContent = view.length + '개';
    if (!view.length) {
      grid.innerHTML = '<p class="empty">찾는 레시피가 없어요.<br>다른 재료로 검색해 보세요 🥲</p>';
      return;
    }
    grid.innerHTML = view.map(cardHTML).join('');
  }

  function openDetail(id) {
    const it = DATA.find((d) => d.id === id);
    if (!it) return;    const ing = (it.ingredients && it.ingredients.length) ? it.ingredients.join(' · ') : '영상 설명란을 참고해 주세요';
    const steps = (it.steps || []).map((s) => `<li>${esc(s)}</li>`).join('');
    const tags = (it.hashtags || []).filter((t) => !t.startsWith('초이프')).slice(0, 8).map((t) => `<span>#${esc(t)}</span>`).join('');
    $('#sheetBody').innerHTML = `
      <img class="hero" src="${thumb(it.id)}" alt="${esc(it.dish)}">
      <div class="inner">
        <div class="kicker">No.${String(it.no).padStart(3, '0')} · ${EMOJI[it.category] || ''} ${esc(it.category)}</div>
        <h2>${esc(it.dish)}</h2>
        ${it.source === 'creator_file' ? `<div class="badge-src">📄 초이프가 배포한 레시피 파일에서 옮긴 레시피</div>` : ''}
        <div class="date">${esc((it.date || '').replace(/-/g, '.'))}${it.views ? ' · 조회수 ' + it.views.toLocaleString() : ''}</div>
        ${it.intro ? `<p class="intro">${esc(it.intro)}</p>` : ''}
        <h4>🧺 재료</h4>
        <div class="ings">${esc(ing)}</div>
        <h4>👩‍🍳 만드는 법</h4>
        <ol class="steps">${steps}</ol>
        <div class="actions">
          <a class="btn-primary" href="${it.url}" target="_blank" rel="noopener">▶ 영상 보기</a>
          <button class="btn-ghost" id="shareBtn" data-id="${it.id}">🔗 링크 복사</button>
        </div>
        <div class="qrline">
          <img src="./assets/qr/${it.id}.png" alt="원본 영상 QR">
          <p>QR을 찍어도 초이프 원본 쇼츠가 열려요.<br>
          ${it.related_video ? '📺 ' + esc(it.related_video.slice(0, 60)) : '초이프 쇼츠 시리즈'}${tags ? '<br>' + tags : ''}</p>
        </div>
      </div>`;
    $('#modal').hidden = false;
    document.body.style.overflow = 'hidden';
    $('#sheet').scrollTop = 0;
  }

  function closeModals() {
    $('#modal').hidden = true;
    $('#printModal').hidden = true;
    $('#compModal').hidden = true;
    document.body.style.overflow = '';
  }

  /* ---------- 모음집 메뉴 ---------- */
  function openComps() {
    const total = COMPS.reduce((s, c) => s + c.count, 0);
    $('#compBody').innerHTML = `
      <div class="inner">
        <h2>📺 모음집 메뉴</h2>
        <p class="comp-intro">초이프 장문 모음집 ${COMPS.length}편의 설명란 타임라인을 그대로 옮겼어요. 모두 ${total}가지 메뉴이고, 그중 <b>베이지색 ‘레시피 있음’</b> 표시가 붙은 요리는 이 책에 재료·만드는 법까지 실려 있어요. 메뉴를 누르면 그 요리 장면부터 영상이 열립니다.</p>
        <div class="comp-list">
          ${COMPS.map((c) => `<button class="comp-item" data-comp="${esc(c.id)}">
            <span class="n">${c.count}가지 ›</span>
            <span class="t">${esc(c.label)}</span>
            <div class="m">${esc((c.date || '').replace(/-/g, '.'))} · ${c.items.filter((i) => i.in_book).length}가지 수록</div>
          </button>`).join('')}
        </div>
      </div>`;
    $('#compModal').hidden = false;
    document.body.style.overflow = 'hidden';
    $('#compSheet').scrollTop = 0;
  }

  function openComp(id) {
    const c = COMPS.find((x) => x.id === id);
    if (!c) return;
    $('#compBody').innerHTML = `
      <div class="inner">
        <div class="comp-head">
          <div>
            <h2>${esc(c.label)}</h2>
            <div class="d">${esc((c.date || '').replace(/-/g, '.'))} · 메뉴 ${c.count}가지</div>
          </div>
        </div>
        <div class="actions" style="margin-bottom:10px">
          <a class="btn-primary" href="${c.url}" target="_blank" rel="noopener">▶ 모음집 영상 열기</a>
          <button class="btn-ghost" data-back-comp>← 모음집 목록</button>
        </div>
        ${c.items.map((i) => `<a class="menu-row ${i.in_book ? 'book' : ''}" href="https://www.youtube.com/watch?v=${c.id}&t=${i.sec}s" target="_blank" rel="noopener">
          <span class="ts">${esc(i.time)}</span>
          <span class="dish">${esc(i.dish)}</span>
          ${i.in_book ? `<span class="tag">레시피 있음${i.book_no ? ' No.' + i.book_no : ''}</span>` : '<span class="go">영상 ›</span>'}
        </a>`).join('')}
      </div>`;
    $('#compSheet').scrollTop = 0;
  }

  /* ---------- 인쇄 ---------- */
  function buildPrint(list) {
    const html = list.map((it) => {
      const ing = (it.ingredients || []).join(' · ');
      const steps = (it.steps || []).map((s) => `<li>${esc(s)}</li>`).join('');
      return `<div class="pcard">
        <img src="${thumb(it.id)}" alt="">
        <h3>No.${String(it.no).padStart(3, '0')} ${esc(it.dish)}</h3>
        <div class="m">${esc(it.category)} · ${esc((it.date || '').replace(/-/g, '.'))}</div>
        <div class="i"><b>재료</b> ${esc(ing)}</div>
        <ol>${steps}</ol>
        <div class="m">${esc(it.url)}</div>
      </div>`;
    }).join('');
    $('#printArea').innerHTML = html;
    window.print();
  }

  /* ---------- 이벤트 ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('[data-close]')) { closeModals(); return; }
    const comp = t.closest('[data-comp]');
    if (comp) { openComp(comp.dataset.comp); return; }
    if (t.closest('[data-back-comp]')) { openComps(); return; }
    const chip = t.closest('#cats .chip');
    if (chip) {
      cat = chip.dataset.cat;
      renderChips(); render();
      return;
    }
    const fav = t.closest('[data-fav]');
    if (fav) {
      e.stopPropagation();
      const id = fav.dataset.fav;
      if (favs.has(id)) favs.delete(id); else favs.add(id);
      saveFavs();
      render();
      return;
    }
    const card = t.closest('.card');
    if (card) { openDetail(card.dataset.id); return; }
    if (t.id === 'shareBtn') {
      const it = DATA.find((d) => d.id === t.dataset.id);
      const url = location.origin + location.pathname + '#' + it.id;
      if (navigator.share) navigator.share({ title: it.dish, text: '초이프 ' + it.dish, url }).catch(() => {});
      else { navigator.clipboard.writeText(url).then(() => { t.textContent = '✅ 복사됨'; }).catch(() => {}); }
    }
  });

  $('#q').addEventListener('input', (e) => {
    q = e.target.value.trim();
    $('#clearQ').hidden = !q;
    render();
  });
  $('#clearQ').addEventListener('click', () => {
    $('#q').value = ''; q = ''; $('#clearQ').hidden = true; render();
  });
  $('#favBtn').addEventListener('click', (e) => {
    favOnly = !favOnly;
    e.currentTarget.setAttribute('aria-pressed', String(favOnly));
    render();
  });
  $('#sortBtn').addEventListener('click', (e) => {
    sort = sort === 'new' ? 'name' : sort === 'name' ? 'views' : 'new';
    e.currentTarget.textContent = sort === 'new' ? '최신순 ⇅' : sort === 'name' ? '이름순 ⇅' : '인기순 ⇅';
    render();
  });
  $('#printBtn').addEventListener('click', () => { $('#printModal').hidden = false; });
  $('#compBtn').addEventListener('click', () => { if (COMPS.length) openComps(); });
  $('#doPrint').addEventListener('click', () => {
    const mode = document.querySelector('input[name="pr"]:checked').value;
    const list = mode === 'all' ? sortList(DATA)
      : mode === 'fav' ? sortList(DATA.filter((d) => favs.has(d.id)))
      : mode === 'cat' ? view
      : view;
    if (!list.length) { alert('인쇄할 레시피가 없어요.'); return; }
    closeModals();
    buildPrint(list.slice(0, 60));
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModals();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('card')) {
      e.preventDefault();
      openDetail(e.target.dataset.id);
    }
  });

  /* ---------- 시작 ---------- */
  fetch('./data/compilations.json', { cache: 'no-cache' })
    .then((r) => r.json())
    .then((c) => { COMPS = c; })
    .catch(() => { COMPS = []; });

  fetch('./data/recipes.json', { cache: 'no-cache' })
    .then((r) => r.json())
    .then((d) => {
      DATA = d;
      const extra = d.filter((x) => x.source === 'creator_file').length;
      $('#subline').textContent = `쇼츠 423편 + 모음집 14편에서 고른 ${d.length}가지`;
      renderChips();
      render();
      const hash = location.hash.replace('#', '');
      if (hash && d.some((x) => x.id === hash)) openDetail(hash);
    })
    .catch((err) => {
      grid.innerHTML = '<p class="empty">레시피를 불러오지 못했어요. 새로고침해 주세요.</p>';
      console.error(err);
    });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();
